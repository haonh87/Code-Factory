"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { read, safe, transact } = require("./workflow-project-context");

const digest = bytes => bytes === null ? null : createHash("sha256").update(bytes).digest("hex");
const storage = ".workflow-bundle/backups/";
const key = (mode, root) => JSON.stringify([mode, root]);
const permissions = (root, rel) => fs.statSync(safe(root, rel)).mode & 0o777;

function location(id) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error("Invalid backup ID");
  return safe(fs.realpathSync(os.homedir()), storage + id);
}

function journal(id, event, group) {
  const file = safe(location(id), "journal.jsonl");
  fs.appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), event,
    mode: group?.mode, root: group?.root }) + "\n", { mode: 0o600 });
}

function capture(action, groups, dry) {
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
        after: digest(change ? change.value : old), changed: !!change });
    }
    return { mode, root, files };
  });
  if (dry) return null;
  const bytes = Buffer.from(JSON.stringify({ schema: 1, action, created: new Date().toISOString(), targets }));
  const id = digest(bytes);
  const dir = location(id);
  fs.mkdirSync(path.dirname(dir), { recursive: true, mode: 0o700 });
  fs.mkdirSync(dir, { mode: 0o700 });
  const file = path.join(dir, "snapshot.json");
  const fd = fs.openSync(file, "wx", 0o600);
  try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); }
  finally { fs.closeSync(fd); }
  if (digest(fs.readFileSync(file)) !== id) throw new Error("Backup verification failed");
  journal(id, "prepared");
  return id;
}

function recovery(groups, id) {
  const payload = fs.readFileSync(safe(location(id), "snapshot.json"));
  if (digest(payload) !== id) throw new Error("Backup checksum mismatch");
  const data = JSON.parse(payload);
  if (data.schema !== 1 || !["update", "repair", "backup", "rollback"].includes(data.action))
    throw new Error("Unsupported backup format");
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
      if (!changed && data.action !== "backup") continue;
      const value = before === null ? null : Buffer.from(before, "base64");
      const old = read(group.root, rel);
      if (digest(old) === digest(value)) continue; // Already rolled back, or never applied.
      // Manual snapshots have no known after-image. Only recover missing files.
      if (data.action === "backup" ? old !== null : digest(old) !== after)
        throw new Error("Preserving a subsequent edit: " + path.join(group.root, rel));
      group.changes.push({ rel, old, value, mode: file.permissions ?? 0o644 });
    }
    result.push(group);
  }
  return result.reverse();
}

function run(action, groups, dry, id) {
  if (action === "rollback") groups = recovery(groups, id);
  const changes = groups.flatMap(g => g.changes.map(c => ({
    mode: g.mode, root: g.root, file: c.rel,
    operation: c.value === null ? "remove" : c.old === null ? "create" : "replace",
  })));
  const result = { targets: groups.length, dry_run: dry, changes, failed: 0 };
  if (!changes.length && action !== "backup") return result;
  if (action !== "rollback") id = capture(action, groups, dry);
  if (dry) return result;
  result.backup_id = id;
  try {
    if (action === "rollback") result.undo_id = capture(action, groups, false);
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
    return result;
  } catch (error) {
    error.backupId = id;
    error.undoId = result.undo_id;
    error.message += ". Review the journal and run wfc rollback --id " + id + " --dry-run";
    throw error;
  }
}

module.exports = { digest, run };
