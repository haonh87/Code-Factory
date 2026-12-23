"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { safe } = require("./workflow-project-context");
const { version } = require("../package.json");

const digest = bytes => bytes === null ? null : createHash("sha256").update(bytes).digest("hex");
const validId = id => typeof id === "string" && /^[a-f0-9]{64}$/.test(id);
const base = () => safe(fs.realpathSync(os.homedir()), ".workflow-bundle/backups");
function location(id) {
  if (!validId(id)) throw new Error("Invalid backup ID");
  return safe(base(), id);
}
function check(condition) {
  if (!condition) throw new Error("Invalid backup metadata or journal");
}
function decoded(value) {
  if (value === null) return null;
  check(typeof value === "string");
  const bytes = Buffer.from(value, "base64");
  check(bytes.toString("base64") === value);
  return bytes;
}

function active(entry) {
  if (entry.host !== os.hostname() || !Number.isSafeInteger(entry.pid) || entry.pid <= 0) return false;
  try { process.kill(entry.pid, 0); return true; }
  catch (error) { return error.code !== "ESRCH"; }
}

function load(id) {
  const dir = location(id);
  const payload = fs.readFileSync(safe(dir, "snapshot.json"));
  if (digest(payload) !== id) throw new Error("Backup checksum mismatch");
  const data = JSON.parse(payload);
  check([1, 2].includes(data.schema) && ["backup", "update", "repair", "rollback"].includes(data.action));
  check(Number.isFinite(Date.parse(data.created)) && Array.isArray(data.targets) && data.targets.length);
  if (data.schema === 2) check(typeof data.version === "string");
  const roots = new Set();
  for (const t of data.targets) {
    const key = JSON.stringify([t.mode, t.root]);
    check(["codex", "claude"].includes(t.mode) && typeof t.root === "string" && path.isAbsolute(t.root));
    check(!roots.has(key) && Array.isArray(t.files));
    roots.add(key);
    const files = new Set();
    for (const f of t.files) {
      check(typeof f.rel === "string" && !path.isAbsolute(f.rel) &&
        !f.rel.split(/[\\/]/).some(part => !part || part === ".." || part === "."));
      check(!files.has(f.rel) && typeof f.changed === "boolean");
      files.add(f.rel);
      const before = decoded(f.before);
      check(before === null ? f.permissions === null :
        Number.isInteger(f.permissions) && f.permissions >= 0 && f.permissions <= 0o777);
      check(f.after === null || validId(f.after));
      if (!f.changed) check(digest(before) === f.after);
      else if (data.schema === 2) {
        check(digest(decoded(f.next)) === f.after);
        check(Number.isInteger(f.nextMode) && f.nextMode >= 0 && f.nextMode <= 0o777);
      }
    }
  }
  const log = fs.readFileSync(safe(dir, "journal.jsonl"));
  const entries = log.toString().trimEnd().split("\n").map(line => JSON.parse(line));
  check(entries[0]?.event === "prepared");
  for (const item of entries) {
    check(Number.isFinite(Date.parse(item.at)));
    if (item.event === "prepared") { check(item === entries[0]); continue; }
    const match = /^(backup|repair|update|rollback)-(started|verified|complete)$/.exec(item.event);
    check(match && [data.action, "rollback"].includes(match[1]));
    if (match[2] !== "complete") check(roots.has(JSON.stringify([item.mode, item.root])));
  }
  const last = entries[entries.length - 1];
  const reversing = last.event.startsWith("rollback-") && data.action !== "rollback";
  const state = last.event.endsWith("-complete") ? (reversing ? "rolled-back" : "complete") : "pending";
  const running = state === "pending" && active(last);
  const info = { active: running, last_event: last.event, id, action: data.action, created: data.created, schema: data.schema, state,
    resumable: !running && state === "pending" && data.schema === 2 && data.version === version &&
      !reversing && data.action !== "backup",
    modes: [...new Set(data.targets.map(t => t.mode))], targets: roots.size, bytes: payload.length + log.length };
  return { data, info };
}

function inventory(id) {
  const root = base();
  const ids = id ? [id] : fs.existsSync(root) ? fs.readdirSync(root).filter(validId) : [];
  const backups = ids.map(key => {
    try { return load(key).info; }
    catch { return { id: key, state: "invalid" }; }
  }).sort((a, b) => (b.created || "").localeCompare(a.created || ""));
  return { backups, failed: backups.filter(b => b.state === "invalid").length,
    total_bytes: backups.reduce((n, b) => n + (b.bytes || 0), 0) };
}

function select(action, args) {
  const { backups, failed } = inventory(args.id);
  if (failed) throw new Error("Invalid backup. Inspect wfc backup verify before selection.");
  const eligible = backups.filter(b => !args.mode || b.modes.includes(args.mode));
  if (action === "resume") {
    const pending = eligible.filter(b => b.state === "pending" && b.resumable);
    if (pending.length !== 1) throw new Error("Select exactly one resumable ID from wfc recovery status");
    return pending[0].id;
  }
  const writes = eligible.filter(b => ["repair", "update"].includes(b.action));
  if (!writes.length || writes[0].state !== "complete" || writes[0].created === writes[1]?.created ||
      eligible.some(b => b.state === "pending"))
    throw new Error("No unambiguous latest completed write. Inspect wfc recovery status and select an explicit ID.");
  return writes[0].id;
}

// Only automatically created, settled older writes are eligible. Preserve manual
// copies, undo history, unfinished operations and the newest write of each mode.
function prune(args, result) {
  const { backups, total_bytes } = result;
  if (result.failed) throw new Error("Verify damaged backups before pruning");
  const seen = new Set(), candidates = [];
  let remaining = total_bytes;
  const writes = backups.filter(b => ["update", "repair"].includes(b.action));
  const protectedIds = new Set(writes.slice(0, Number(args.keep)).map(b => b.id));
  for (const entry of writes) {
    if (entry.modes.some(m => !seen.has(m))) protectedIds.add(entry.id);
    entry.modes.forEach(m => seen.add(m));
  }
  for (const entry of writes.reverse()) {
    if (protectedIds.has(entry.id) || entry.state === "pending") continue;
    if (args.days && Date.now() - Date.parse(entry.created) < Number(args.days) * 86400000) continue;
    if (args["max-mb"] && remaining <= Number(args["max-mb"]) * 1048576) break;
    const dir = location(entry.id);
    if (fs.readdirSync(dir).sort().join(",") !== "journal.jsonl,snapshot.json") continue;
    candidates.push(entry.id);
    remaining -= entry.bytes;
  }
  if (args.apply) {
    for (const id of candidates) {
      const { info } = load(id);
      check(["complete", "rolled-back"].includes(info.state));
      const dir = location(id);
      check(fs.readdirSync(dir).sort().join(",") === "journal.jsonl,snapshot.json");
      for (const name of ["journal.jsonl", "snapshot.json"]) fs.unlinkSync(safe(dir, name));
      fs.rmdirSync(dir);
    }
  }
  return { candidates, dry_run: !args.apply, total_bytes, remaining_bytes: remaining, failed: 0 };
}

function query(action, args) {
  const result = inventory(args.id);
  if (action === "prune") return prune(args, result);
  if (action === "recovery-status") result.pending = result.backups.filter(b => b.state === "pending");
  return result;
}

module.exports = { digest, location, load, decoded, query, select, validId };
