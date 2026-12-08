const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { buildCandidate, updateConfig } = require('../lib/config-toml.cjs');
const template = '[mcp_servers.{{SERVER_NAME}}]\ncommand = "node"\nargs = ["{{ENTRY_POINT}}"]\ncwd = "{{MCP_ROOT}}"\nenv = { TEST = "{{ALLOWED_ROOT}}" }\n';
const values = { SERVER_NAME: 'gitlab', ENTRY_POINT: '/repo/index.js', MCP_ROOT: '/repo', ALLOWED_ROOT: '/data' };
function fixture(t, original) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sec004 config '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'config.toml');
  if (original !== undefined) fs.writeFileSync(file, original, { mode: 0o640 });
  return { root, file };
}
function oracle(text) {
  const r = spawnSync('python3', ['-c', 'import json,sys,tomllib; print(json.dumps(tomllib.loads(sys.stdin.read()), default=str))'], { input: text, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
test('round-trip hostile strings with independent TOML parser', () => {
  for (const value of ['" }\n[injected]\nflag="yes"\n#', 'C:\\new\\root', '{{MCP_ROOT}}', 'Tiếng Việt 🚀\t\r\n\b\f\u0000\u001f\u007f']) {
    const candidate = buildCandidate('', template, { ...values, ALLOWED_ROOT: value });
    const parsed = oracle(candidate);
    assert.deepEqual(Object.keys(parsed), ['mcp_servers']);
    assert.equal(parsed.mcp_servers.gitlab.env.TEST, value);
  }
});
test('preserve precise values, quoted tables and fake headers in multiline strings', () => {
  const prefix = '\ufeff# keep\r\ninteger = 9223372036854775807\r\nfloat = -0.0\r\ntime = 1979-05-27T07:32:00.123456789Z\r\ntext = """\r\n[mcp_servers.gitlab]\r\n[other]\r\n"""\r\n';
  const other = '[mcp_servers.gitlab-extra]\ncommand = "sibling"\n["mcp_servers"."other"] # comment\ncommand = "other"\n';
  const original = prefix + '["mcp_servers"."gitlab"] # target\ncommand = "old"\n' + other + '[mcp_servers.gitlab.env]\nOLD = "gone"\n';
  const candidate = buildCandidate(original, template, values);
  assert.ok(candidate.startsWith(prefix + other));
  assert.equal(buildCandidate(candidate, template, values), candidate);
  const parsed = oracle(candidate.replace(/^\ufeff/, ''));
  assert.equal(parsed.mcp_servers['gitlab-extra'].command, 'sibling');
  assert.equal(parsed.mcp_servers.other.command, 'other');
  assert.equal(parsed.mcp_servers.gitlab.env.OLD, undefined);
});
test('unrelated prototype-like keys remain data, without prototype pollution', () => {
  const prefix = '[__proto__]\nconstructor = "keep"\n';
  const candidate = buildCandidate(prefix, template, values);
  assert.ok(candidate.startsWith(prefix));
  assert.equal(oracle(candidate).__proto__.constructor, 'keep');
  assert.equal({}.keep, undefined);
});
test('reject inline/dotted target conflicts and invalid templates', () => {
  for (const source of ['mcp_servers = { gitlab = { command = "old" } }\n', 'mcp_servers.gitlab.command = "old"\n', 'broken = [\n']) {
    assert.throws(() => buildCandidate(source, template, values));
  }
  assert.throws(() => buildCandidate('', template + '[unexpected]\nflag = true\n', values));
  assert.throws(() => buildCandidate('', template + 'invalid = "{{MISSING}}"\n', values));
  assert.throws(() => buildCandidate('', template, { ...values, SERVER_NAME: 'gitlab.x' }));
  assert.throws(() => buildCandidate('', template, { ...values, ALLOWED_ROOT: '\ud800' }));
});
test('resource bounds fail closed', () => {
  assert.throws(() => buildCandidate('#' + 'a'.repeat(256 * 1024), template, values));
  assert.throws(() => buildCandidate(Array.from({ length: 129 }, (_, i) => `[a${i}]\nx=1\n`).join(''), template, values));
  assert.throws(() => buildCandidate('a=' + '['.repeat(110) + '1' + ']'.repeat(110), template, values));
});
test('malformed array comment at EOF exits promptly', () => {
  const file = path.resolve(__dirname, '../lib/config-toml.cjs');
  const r = spawnSync(process.execPath, ['-e', 'const m=require(process.argv[1]);try{m.buildCandidate("a=[1 #",process.argv[2],JSON.parse(process.argv[3]));process.exit(9)}catch{process.exit(0)}', file, template, JSON.stringify(values)], { timeout: 2000 });
  assert.equal(r.status, 0, r.error?.message);
});
test('invalid original bytes stay intact; absent config stays absent on failure', t => {
  const f = fixture(t, Buffer.from([0xff, 0xfe, 0x61]));
  const before = fs.readFileSync(f.file);
  assert.throws(() => updateConfig(f.file, template, values));
  assert.deepEqual(fs.readFileSync(f.file), before);
  const absent = path.join(f.root, 'absent.toml');
  assert.throws(() => updateConfig(absent, 'invalid=[', values));
  assert.equal(fs.existsSync(absent), false);
  assert.deepEqual(fs.readdirSync(f.root), ['config.toml']);
});
test('atomic success preserves mode, default new mode is private, second run does not replace', t => {
  const f = fixture(t, 'model="keep"\n');
  updateConfig(f.file, template, values);
  const stat = fs.statSync(f.file), before = fs.readFileSync(f.file);
  updateConfig(f.file, template, values);
  assert.deepEqual(fs.readFileSync(f.file), before);
  assert.equal(fs.statSync(f.file).ino, stat.ino);
  if (process.platform !== 'win32') assert.equal(stat.mode & 0o777, 0o640);
  const next = path.join(f.root, 'new.toml');
  updateConfig(next, template, values);
  if (process.platform !== 'win32') assert.equal(fs.statSync(next).mode & 0o777, 0o600);
});
for (const operation of ['writeFileSync', 'fsyncSync', 'renameSync']) test(`${operation} failure preserves original and cleans staging`, t => {
  const f = fixture(t, 'model="keep"\n'), before = fs.readFileSync(f.file);
  const io = Object.create(fs);
  io[operation] = () => { throw Object.assign(new Error('private failure detail'), { code: 'EIO' }); };
  assert.throws(() => updateConfig(f.file, template, values, io));
  assert.deepEqual(fs.readFileSync(f.file), before);
  assert.deepEqual(fs.readdirSync(f.root), ['config.toml']);
});
test('observed concurrent edit is never overwritten', t => {
  const f = fixture(t, 'model="keep"\n'), io = Object.create(fs);
  io.fsyncSync = fd => { fs.fsyncSync(fd); fs.writeFileSync(f.file, 'model="concurrent"\n'); };
  assert.throws(() => updateConfig(f.file, template, values, io));
  assert.equal(fs.readFileSync(f.file, 'utf8'), 'model="concurrent"\n');
  assert.deepEqual(fs.readdirSync(f.root), ['config.toml']);
});
test('symlink and non-regular config are refused', { skip: process.platform === 'win32' ? 'symlink privilege not assumed on Windows' : false }, t => {
  const f = fixture(t, 'model="keep"\n'), link = path.join(f.root, 'link.toml');
  fs.symlinkSync(f.file, link);
  assert.throws(() => updateConfig(link, template, values));
  assert.throws(() => updateConfig(f.root, template, values));
  assert.equal(fs.readFileSync(f.file, 'utf8'), 'model="keep"\n');
});
test('vendor bytes match reviewed upstream package', () => {
  const manifest = fs.readFileSync(path.join(__dirname, '../lib/vendor/README.md'), 'utf8');
  for (const name of ['smol-toml.cjs', 'smol-toml.LICENSE']) {
    const digest = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, '../lib/vendor', name))).digest('hex');
    assert.ok(manifest.includes(digest));
  }
});
