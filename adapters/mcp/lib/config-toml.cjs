// Shared local installer boundary. Never emit parser errors containing config data.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { parse } = require('./vendor/smol-toml.cjs');

const MAX_BYTES = 256 * 1024;
const MAX_HEADERS = 128;
const SERVERS = new Set(['github-push', 'gitlab', 'notebooklm', 'session-search']);
const OPTIONS = { integersAsBigInt: true, maxDepth: 100 };
const decode = bytes => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
function fail(message) { throw new Error(message); }
function bounded(text) {
  if (typeof text !== 'string' || Buffer.byteLength(text, 'utf8') > MAX_BYTES) fail('TOML exceeds the 256 KiB limit.');
  if (Buffer.from(text, 'utf8').toString('utf8') !== text) fail('Invalid Unicode input.');
  return text;
}
function parseDocument(text) { return parse(bounded(text), OPTIONS); }
function table(value) { return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date); }
function encodeString(value) {
  if (typeof value !== 'string') fail('Missing installer string value.');
  bounded(value);
  return JSON.stringify(value).slice(1, -1).replaceAll('\u007f', '\\u007f');
}
function render(template, values) {
  if (!SERVERS.has(values.SERVER_NAME)) fail('Unsupported MCP server.');
  // Replace only original template tokens in one pass. A value containing another
  // token is literal data, never another substitution to evaluate.
  const result = bounded(template).replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) fail('Unknown template placeholder.');
    return key === 'SERVER_NAME' ? values.SERVER_NAME : encodeString(values[key]);
  });
  const parsed = parseDocument(result);
  if (Object.keys(parsed).length !== 1 || !table(parsed.mcp_servers) ||
      Object.keys(parsed.mcp_servers).length !== 1 || !table(parsed.mcp_servers[values.SERVER_NAME])) {
    fail('Template must define exactly the selected MCP server.');
  }
  return { text: result.endsWith('\n') ? result : result + '\n', value: parsed.mcp_servers[values.SERVER_NAME] };
}
function headerPath(line) {
  let node = parseDocument(line), keys = [];
  while (table(node) && Object.keys(node).length === 1) {
    const key = Object.keys(node)[0];
    keys.push(key);
    node = node[key];
    if (Array.isArray(node)) node = node[0];
  }
  return keys;
}
function findHeaders(original) {
  const headers = [];
  let offset = 0, candidates = 0;
  for (const part of original.split('\n')) {
    if (/^(?:\ufeff)?[ \t]*\[/.test(part)) {
      if (++candidates > MAX_HEADERS) fail('TOML exceeds the 128 header-candidate limit.');
      try {
        // A fake header inside a string or array has an incomplete prefix.
        // The complete document has already been validated before this scan.
        parseDocument(original.slice(0, offset));
        const keys = headerPath(part + '\n');
        if (keys.length) headers.push({ offset, keys });
      } catch { /* Not a standalone table boundary. */ }
    }
    offset += part.length + 1;
  }
  return headers;
}
function buildCandidate(original, template, values) {
  const before = parseDocument(original);
  const block = render(template, values), server = values.SERVER_NAME;
  if (Object.hasOwn(before, 'mcp_servers') && !table(before.mcp_servers)) fail('mcp_servers must be a table.');
  const headers = findHeaders(original);
  let retained = '', cursor = 0;
  for (let i = 0; i < headers.length; i++) {
    const { offset, keys } = headers[i];
    if (keys[0] !== 'mcp_servers' || keys[1] !== server) continue;
    retained += original.slice(cursor, offset);
    cursor = headers[i + 1]?.offset ?? original.length;
  }
  retained += original.slice(cursor);
  const candidate = retained + (retained && !retained.endsWith('\n') ? '\n' : '') + block.text;
  const expected = Object.assign(Object.create(null), before);
  expected.mcp_servers = Object.assign(Object.create(null), before.mcp_servers);
  expected.mcp_servers[server] = block.value;
  let after;
  try { after = parseDocument(candidate); }
  catch { fail('Cannot safely update this layout; use explicit [mcp_servers.<server>] tables. Original preserved.'); }
  if (!isDeepStrictEqual(after, expected)) fail('Update would change unrelated settings. Original preserved.');
  // Apply the same bounds to output so a successful update is repeatable.
  findHeaders(candidate);
  return candidate;
}
function readSnapshot(file, io) {
  let stat;
  try { stat = io.lstatSync(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  if (!stat.isFile() || stat.isSymbolicLink()) fail('Config must be a regular non-symlink file.');
  if (stat.size > MAX_BYTES) fail('TOML exceeds the 256 KiB limit.');
  const bytes = io.readFileSync(file);
  if (bytes.length > MAX_BYTES) fail('TOML exceeds the 256 KiB limit.');
  return { bytes, mode: stat.mode & 0o777, ino: stat.ino, dev: stat.dev };
}
function sameSnapshot(a, b) {
  return a === null || b === null ? a === b : a.mode === b.mode && a.ino === b.ino && a.dev === b.dev && a.bytes.equals(b.bytes);
}
function updateConfig(file, template, values, io = fs) {
  const before = readSnapshot(file, io);
  const candidate = Buffer.from(buildCandidate(before ? decode(before.bytes) : '', template, values), 'utf8');
  if (before?.bytes.equals(candidate)) return;
  const directory = path.dirname(file);
  io.mkdirSync(directory, { recursive: true });
  const temporary = path.join(directory, `.config.toml.${randomUUID()}.tmp`);
  let fd, created = false;
  try {
    fd = io.openSync(temporary, 'wx', before?.mode ?? 0o600);
    created = true;
    io.fchmodSync(fd, before?.mode ?? 0o600);
    io.writeFileSync(fd, candidate);
    io.fsyncSync(fd);
    io.closeSync(fd);
    fd = undefined;
    if (!sameSnapshot(before, readSnapshot(file, io))) fail('Config changed during installation; retry after other writers finish.');
    io.renameSync(temporary, file);
    created = false;
  } finally {
    if (fd !== undefined) io.closeSync(fd);
    if (created) io.unlinkSync(temporary);
  }
}
function main() {
  const env = process.env, prefix = 'CF_MCP_INSTALL_';
  const config = env[prefix + 'CONFIG_PATH'], templatePath = env[prefix + 'TEMPLATE_PATH'];
  if (!config || !templatePath) fail('Missing installer config/template path.');
  const stat = fs.statSync(templatePath);
  if (!stat.isFile() || stat.size > MAX_BYTES) fail('Invalid or oversized template.');
  const values = Object.create(null);
  for (const key of ['SERVER_NAME', 'ENTRY_POINT', 'MCP_ROOT', 'ALLOWED_ROOT', 'SESSIONS_ROOT', 'GITLAB_HOST', 'UVX_BIN']) {
    if (env[prefix + key] !== undefined) values[key] = env[prefix + key];
  }
  updateConfig(config, decode(fs.readFileSync(templatePath)), values);
}
module.exports = { buildCandidate, updateConfig };
if (require.main === module) {
  try { main(); }
  catch {
    // Parser exceptions embed source lines and must never reach operator output.
    console.error('MCP config update refused. Check valid UTF-8 TOML, explicit server tables, resource limits and file permissions; existing config was not intentionally replaced.');
    process.exitCode = 1;
  }
}
