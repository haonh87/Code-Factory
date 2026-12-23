"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const owner = { pid: process.pid, host: os.hostname() };
const { version } = require("../package.json");
const { digest, location, load, decoded } = require("./workflow-backup-store");
const { read, safe, transact } = require("./workflow-project-context");

const key = (mode, root) => JSON.stringify([mode, root]);
const permissions = (root, rel) => fs.statSync(safe(root, rel)).mode & 0o777;

function journal(id, event, group) {
  const file = safe(location(id), "journal.jsonl");
  fs.appendFileSync(file, JSON.stringify({ ...owner, at: new Date().toISOString(), event,
    mode: group?.mode, root: group?.root }) + "\n", { mode: 0o600 });
}

function capture(action, groups, dry, parent) {
  const targets = groups.map(({ mode, root, allowed, changes }) => {
    const files = [];
    const proposed = new Map(changes.map(c => [c.rel, c]));
    for (const rel of action === "rollback" ? proposed.keys() : allowed) {
      const old = read(root, rel);
      const change = proposed.get(rel);
      if (change && digest(old) !== digest(change.old))
        throw new Error("File changed after preflight: " + path.join(root, rel));
      if (old === null && !change) continue;
      const modeBits = old === null ? null : permissions(root, rel);
      if (change && modeBits !== null) change.mode = modeBits;
      files.push({ rel, before: old?.toString("base64") ?? null, permissions: modeBits,
        after: digest(change ? change.value : old), changed: !!change,
        nextMode: change?.mode, next: change ? change.value?.toString("base64") ?? null : undefined });
    }
    return { mode, root, files };
  });
  if (dry) return null;
  const bytes = Buffer.from(JSON.stringify({ schema: 2, version, parent, action, created: new Date().toISOString(), targets }));
  const id = digest(bytes);
  const dir = location(id);
  fs.mkdirSync(path.dirname(dir), { recursive: true, mode: 0o700 });
  // Publish a verified snapshot only after the journal is ready. A failed
  // write cannot leave a valid-looking ID that blocks subsequent recovery.
  const pending = fs.mkdtempSync(path.join(path.dirname(dir), ".preparing-"));
  try {
    const file = path.join(pending, "snapshot.json");
    const fd = fs.openSync(file, "wx", 0o600);
    try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    if (digest(fs.readFileSync(file)) !== id) throw new Error("Backup verification failed");
    fs.writeFileSync(path.join(pending, "journal.jsonl"),
      JSON.stringify({ ...owner, at: new Date().toISOString(), event: "prepared" }) + "\n", { flag: "wx", mode: 0o600 });
    fs.renameSync(pending, dir);
  } catch (error) {
    for (const name of ["snapshot.json", "journal.jsonl"]) {
      const file = safe(pending, name);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(pending);
    throw error;
  }
  return id;
}

function recovery(groups, data, forward = false) {
  const active = new Map(groups.map(g => [key(g.mode, g.root), g]));
  const result = [];
  // Only current registered roots and independently enumerated paths are writable.
  for (const target of data.targets) {
    const k = key(target.mode, target.root);
    const group = active.get(k);
    if (!group) throw new Error("Backup target missing or out of scope");
    active.delete(k);
    for (const file of target.files) {
      const { rel, before, after, changed } = file;
      if (!group.allowed.has(rel)) throw new Error("Unexpected backup path");
      group.allowed.delete(rel);
      if (!forward && !changed && data.action !== "backup") continue;
      const old = read(group.root, rel);
      if (forward) {
        if (digest(old) === after) continue;
        if (!changed || digest(old) !== digest(decoded(before)))
          throw new Error("Drift since interrupted operation: " + path.join(group.root, rel));
        group.changes.push({ rel, old, value: decoded(file.next), mode: file.nextMode ?? file.permissions ?? 0o644 });
        continue;
      }
      const value = decoded(before);
      if (digest(old) === digest(value)) continue; // Already rolled back, or never applied.
      // Manual snapshots have no known after-image. Only recover missing files.
      if (data.action === "backup" ? old !== null : digest(old) !== after)
        throw new Error("Preserving a subsequent edit: " + path.join(group.root, rel));
      group.changes.push({ rel, old, value, mode: file.permissions ?? 0o644 });
    }
    result.push(group);
  }
  return forward ? result : result.reverse();
}

function run(action, groups, dry, id) {
  const resume = action === "resume";
  let parent, pendingRollback;
  if (resume || action === "rollback") {
    const { data, info } = load(id);
    if (info.active) throw new Error("Operation owner is still running");
    if (resume && !info.resumable) throw new Error("Operation is not resumable");
    pendingRollback = !resume && info.state === "pending";
    groups = recovery(groups, data, resume);
    if (resume) {
      action = data.action;
      parent = data.parent;
      if (parent) load(parent);
    }
  }
  const changes = groups.flatMap(g => g.changes.map(c => ({
    mode: g.mode, root: g.root, file: c.rel,
    operation: c.value === null ? "remove" : c.old === null ? "create" : "replace",
  })));
  const result = { targets: groups.length, dry_run: dry, changes, failed: 0 };
  if (id) result.backup_id = id;
  if (!resume && !changes.length && action !== "backup") {
    if (pendingRollback && !dry) journal(id, "rollback-complete");
    return result;
  }
  if (!resume && action !== "rollback") id = capture(action, groups, dry);
  if (dry) return result;
  result.backup_id = id;
  try {
    if (!resume && action === "rollback") result.undo_id = capture(action, groups, false, id);
    for (const g of groups) {
      if (!g.changes.length) continue;
      if (fs.realpathSync(g.root) !== g.root) throw new Error("Root changed after review");
      journal(id, action + "-started", g);
      if (result.undo_id) journal(result.undo_id, "rollback-started", g);
      transact(g.root, g.changes, g.lock);
      for (const c of g.changes) {
        if (digest(read(g.root, c.rel)) !== digest(c.value))
          throw new Error("Write verification failed: " + c.rel);
      }
      journal(id, action + "-verified", g);
    }
    journal(id, action + "-complete");
    if (result.undo_id) journal(result.undo_id, "rollback-complete");
    if (parent) journal(parent, "rollback-complete");
    return result;
  } catch (error) {
    error.backupId = id;
    error.undoId = result.undo_id;
    error.message += ". Inspect wfc recovery status before retrying or rolling back " + id;
    throw error;
  }
}

module.exports = { digest, run };
