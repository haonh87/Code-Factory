"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomUUID } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const isObject = value => value && typeof value === "object" && !Array.isArray(value);
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });

function definitions(mode) {
  const script = path.join(__dirname, "identifier-agent.js").split(path.sep).join("/");
  if (/["$\x60\\%\r\n!]/.test(script)) throw new Error("Unsupported hook installation path");
  const command = 'node "' + script + '" ' + mode;
  const matcher = mode === "codex" ? "^(apply_patch|Bash|Edit|Write)$" : "^(Edit|Write|MultiEdit|NotebookEdit|Bash|PowerShell)$";
  const hooks = [{ type: "command", command, timeout: 15 }];
  return { PreToolUse:{matcher,hooks}, PostToolUse:{matcher,hooks}, Stop:{hooks} };
}

function nativeHome(mode) {
  const home = mode === "codex" ? process.env.CODEX_HOME : process.env.CLAUDE_CONFIG_DIR;
  return home || path.join(os.homedir(), "." + mode);
}

function readRegular(file, prior = stat(file)) {
  if (!prior) return null;
  if (!prior.isFile() || prior.nlink !== 1 || prior.size > 4 * 1024 * 1024)
    throw new Error("Unsafe hook configuration path or file size");
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const current = fs.fstatSync(fd);
    if (current.dev !== prior.dev || current.ino !== prior.ino || current.size !== prior.size ||
        current.nlink !== 1 || !current.isFile()) throw new Error("Hook settings changed during update");
    const bytes = Buffer.alloc(prior.size + 1);
    const size = fs.readSync(fd, bytes, 0, bytes.length, 0);
    if (size !== prior.size) throw new Error("Hook settings changed during update");
    return new TextDecoder("utf-8", {fatal:true, ignoreBOM:true}).decode(bytes.subarray(0,size));
  } finally { fs.closeSync(fd); }
}

// JSON.parse drops duplicate keys. Count the original member tokens and
// compare with the parsed objects before reserializing any user settings.
function parseSettings(text) {
  let members = 0;
  const config = JSON.parse(text, (key,value) => {
    if (isObject(value)) members += Object.keys(value).length;
    if (typeof value === "number" && (!Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value)))) throw new Error("Unsafe number");
    return value;
  });
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"(?:\s*:)?/g))
    if (token.endsWith(":")) members--;
  if (members) throw new Error("Duplicate settings key");
  return config;
}

function checkDirectory(dir) {
  if (!path.isAbsolute(dir)) throw new Error("Unsafe hook configuration path");
  for (let current = path.resolve(dir); current !== path.dirname(current); current = path.dirname(current)) {
    const info = stat(current);
    if (!info || info.isDirectory()) continue;
    // macOS exposes its system temp roots through these fixed aliases.
    if (process.platform === "darwin" && ["/var","/tmp"].includes(current) &&
        fs.realpathSync(current) === "/private" + current) continue;
    throw new Error("Unsafe hook configuration path");
  }
}

// Only an exact group is ours. Treat a related command in an edited group as
// a conflict, but leave display messages and unrelated commands alone.
function inspectSettings(mode, dir) {
  checkDirectory(dir);
  const file = path.join(dir, mode === "codex" ? "hooks.json" : "settings.json");
  const prior = stat(file);
  const original = readRegular(file, prior);
  let config;
  try { config = original === null ? {} : parseSettings(original); }
  catch { throw new Error("Invalid hook settings JSON"); }
  if (!isObject(config) || ("hooks" in config && !isObject(config.hooks)) ||
      ("disableAllHooks" in config && typeof config.disableAllHooks !== "boolean"))
    throw new Error("Invalid hooks configuration");
  const groups = config.hooks || {};
  const expected = definitions(mode);
  const indexes = {};
  const missing = [];
  for (const [event, group] of Object.entries(expected)) {
    const entries = Object.hasOwn(groups,event) ? groups[event] : [];
    if (!Array.isArray(entries) || entries.some(entry => !Array.isArray(entry?.hooks) ||
        entry.hooks.some(h => !isObject(h) || typeof h.type !== "string" || (h.type === "command" && typeof h.command !== "string"))))
      throw new Error("Invalid hook list for " + event);
    const matches = entries.filter(entry => entry.hooks.some(h =>
      typeof h.command === "string" && /(?:^|[\\/"'\s])identifier-agent\.js(?:$|["'\s;&|])/.test(h.command)));
    if (matches.length > 1 || (matches.length && !isDeepStrictEqual(matches[0],group)))
      return {conflict:event};
    if (matches.length) indexes[event] = entries.indexOf(matches[0]);
    else missing.push(event);
  }
  const agent = !missing.length ? "configured" : missing.length === 3 ? "absent" : "partial";
  return {file, prior, original, config, groups, expected, indexes, missing, agent};
}

function manage(mode, action) {
  if (!["codex","claude"].includes(mode) || !["status","install","remove"].includes(action))
    throw new Error("Use lint agent install|status|remove --mode codex|claude");
  const dir = nativeHome(mode);
  const state = inspectSettings(mode,dir);
  if (state.conflict)
    throw new Error("Conflicting identifier hook in " + state.conflict + ". Review the existing entry first.");
  const {file, prior, original, config, groups, expected, indexes, agent} = state;
  if (action === "install" && config.disableAllHooks === true)
    throw new Error("Hooks are disabled in user settings. Review them before installing.");
  if (action === "status" || (action === "install" ? agent === "configured" : agent === "absent"))
    return {mode, file, agent};
  for (const [event,group] of Object.entries(expected)) {
    if (action === "install" && !(event in indexes)) groups[event] = (groups[event] || []).concat(group);
    if (action === "remove" && event in indexes) {
      groups[event].splice(indexes[event],1);
      if (!groups[event].length) delete groups[event];
    }
  }
  if (Object.keys(groups).length) config.hooks = groups;
  else delete config.hooks;
  const output = JSON.stringify(config, null, 2) + "\n";
  if (Buffer.byteLength(output) > 4 * 1024 * 1024) throw new Error("Hook settings too large");
  fs.mkdirSync(dir, {recursive:true, mode:0o700});
  checkDirectory(dir);
  const temp = file + "." + randomUUID() + ".tmp";
  fs.writeFileSync(temp, output, {mode:0o600,flag:"wx"});
  try {
    if (prior) {
      if (readRegular(file, prior) !== original) throw new Error("Hook settings changed during update");
      fs.chmodSync(temp, prior.mode & 0o777);
      fs.renameSync(temp, file);
    } else fs.linkSync(temp, file);
  } finally {
    if (stat(temp)) fs.unlinkSync(temp);
  }
  return {mode, file, agent:action === "install" ? "configured" : "absent"};
}

// Read only Codex's single-line, quoted [hooks.state."..."] records. Unsupported
// layouts, ambiguous sections and multiline strings cannot establish trust.
function codexStates(dir) {
  const states = new Map();
  const text = readRegular(path.join(dir,"config.toml"));
  if (!text || text.includes('"""') || text.includes("'''")) return states;
  let current;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed.startsWith("[")) {
      current = undefined;
      const header = /^\[hooks\.state\.("(?:[^"\\]|\\.)*")\]\s*(?:#.*)?$/.exec(trimmed);
      if (!header) {
        if (/^\[\s*hooks\s*\.\s*state/.test(trimmed)) return new Map();
        continue;
      }
      const key = JSON.parse(header[1]);
      if (states.has(key)) return new Map();
      current = {};
      states.set(key,current);
    } else if (current) {
      const field = /^(enabled|trusted_hash)\s*=\s*(true|false|"sha256:[0-9a-f]{64}")\s*(?:#.*)?$/.exec(trimmed);
      if (!field || Object.hasOwn(current,field[1])) return new Map();
      const value = JSON.parse(field[2]);
      if ((field[1] === "enabled") !== (typeof value === "boolean")) return new Map();
      current[field[1]] = value;
    }
  }
  return states;
}

// Codex hooks/src/engine/discovery.rs and config/src/fingerprint.rs normalize
// these exact synchronous command groups into recursively sorted JSON.
function codexEvidence(state) {
  let states;
  try { states = codexStates(path.dirname(state.file)); }
  catch { states = new Map(); }
  const disabled = [], untrusted = [];
  let incomplete = false;
  for (const [event,index] of Object.entries(state.indexes)) {
    const label = event.replace(/([a-z])([A-Z])/g,"$1_$2").toLowerCase();
    const entry = states.get(state.file + ":" + label + ":" + index + ":0");
    if (!entry) { incomplete = true; continue; }
    const {matcher,hooks:[{command,timeout,type}]} = state.expected[event];
    const identity = {event_name:label,hooks:[{async:false,command,timeout,type}],matcher};
    const digest = require("node:crypto").createHash("sha256").update(JSON.stringify(identity)).digest("hex");
    if (entry.enabled === false) disabled.push(event);
    if (entry.trusted_hash !== "sha256:" + digest) untrusted.push(event);
  }
  const actions = [];
  if (disabled.length) actions.push("Review disabled " + disabled.join(", ") + " in /hooks.");
  if (untrusted.length) actions.push("Review trust for " + untrusted.join(", ") + " in /hooks.");
  if (incomplete) actions.push("Check unverified commands and trust in /hooks.");
  return {
    enabled:disabled.length ? "disabled" : incomplete ? "unknown" : "enabled",
    trust:untrusted.length ? "untrusted" : incomplete ? "unknown" : "trusted",
    actions,
  };
}

function diagnose(mode, dir, version) {
  const result = {configuration:"invalid",enabled:"unknown",
    trust:mode === "claude" ? "not_applicable" : "unknown",version:"unknown",action:null};
  let state;
  try { state = inspectSettings(mode,dir); }
  catch {
    result.action = "Check user hook settings, file type, permissions and JSON.";
    return result;
  }
  if (state.conflict) {
    result.configuration = "conflict";
    result.action = "Review " + state.conflict + " and remove old entries using their original CLI.";
    return result;
  }
  result.configuration = state.agent;
  if (state.agent === "absent") {
    return {...result,enabled:"not_applicable",trust:"not_applicable",version:"not_applicable"};
  }
  const actions = [];
  if (state.missing.length)
    actions.push("Restore " + state.missing.join(", ") + " with wfc lint agent install --mode " + mode + ".");
  try {
    if (!readRegular(path.join(__dirname,"identifier-agent.js"))) throw new Error("Missing script");
  } catch {
    result.configuration = "invalid";
    actions.push("Restore the missing or unsafe identifier-agent.js from the verified package.");
  }
  try {
    const metadata = JSON.parse(readRegular(path.join(__dirname,"../package.json")));
    const manifest = JSON.parse(readRegular(path.join(__dirname,"../workflow-bundle.manifest.json")));
    if (metadata?.name === "workflow-bundle" && typeof metadata.version === "string" &&
        typeof manifest?.bundleVersion === "string")
      result.version = metadata.version === version && manifest.bundleVersion === version ? "match" : "mismatch";
  } catch { /* Missing or unreadable metadata cannot prove package identity. */ }
  if (result.version !== "match") actions.push("Verify the hook package against wfc version.");
  if (mode === "codex") {
    const evidence = codexEvidence(state);
    result.enabled = evidence.enabled;
    result.trust = evidence.trust;
    actions.push(...evidence.actions);
  } else {
    result.enabled = state.config.disableAllHooks ? "disabled" : "enabled";
    if (result.enabled === "disabled") actions.push("Review disableAllHooks in Claude user settings.");
  }
  result.action = actions.join(" ") || null;
  return result;
}

module.exports = { manage, diagnose, nativeHome };
