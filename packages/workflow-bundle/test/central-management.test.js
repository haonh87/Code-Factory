"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const pkg = process.env.WFC_TEST_BUNDLE || path.resolve(__dirname, "..");
const cli = path.join(pkg, "bin/wfc.js");
const version = require(path.join(pkg, "package.json")).version;
const load = f => JSON.parse(fs.readFileSync(f));
const write = (f, value) => fs.writeFileSync(f, JSON.stringify(value));
function setup(t, modes = ["claude"]) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(process.env.WSL_DISTRO_NAME ? process.cwd() : os.tmpdir(), "wfc fleet ")));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const roots = ["alpha", "béta space"].map(x => path.join(base, x));
  roots.forEach(r => fs.mkdirSync(r));
  const home = path.join(base, ".claude");
  const backups = path.join(base, ".workflow-bundle", "backups");
  const env = { ...process.env, HOME: base, USERPROFILE: base, CLAUDE_HOME: home,
    CLAUDE_CONFIG_DIR: home, CODEX_HOME: path.join(base, ".codex") };
  const call = (...args) => spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8", cwd: base, env, timeout: 30000,
  });
  for (const mode of modes) {
    const init = call("install", "--mode", mode, "--scope", "both", "--repo-root", pkg,
      "--runtime-home", path.join(base, "." + mode), "--skill", "codex-workflow-chain",
      ...roots.flatMap(r => ["--project-root", r]));
    assert.equal(init.status, 0, init.stderr);
  }
  function invoke(status, ...args) {
    const r = call(...args, "--json");
    assert.equal(r.status, status, r.stderr + r.stdout.slice(0, 400));
    assert.equal(r.stderr, "");
    return JSON.parse(r.stdout);
  }
  const helper = n => path.join(roots[n], ".claude/code-factory/context.cjs");
  const manifest = n => path.join(roots[n], ".claude/code-factory/install.json");
  const registry = path.join(home, ".claude-workflow-bundle.install-state.json");
  const snapshot = id => path.join(backups, id, "snapshot.json");
  return { base, roots, home, registry, backups, invoke, helper, manifest, snapshot };
}

test("all reports include both modes, deduplicate and keep failures visible", t => {
  const f = setup(t, ["codex", "claude"]);
  const state = load(f.registry);
  state.project_targets.push(state.project_targets[0]);
  write(f.registry, state);
  assert.equal(f.invoke(0, "status", "--all").reports.length, 4);
  assert.equal(f.invoke(0, "doctor", "--all", "--mode", "claude").reports.length, 2);
  fs.renameSync(f.roots[1], f.roots[1] + ".moved");
  const info = f.invoke(1, "doctor", "--all");
  assert.equal(info.reports.length, 4);
  assert.equal(info.failed, 2);
  f.invoke(1, "update", "--all");
  assert.ok(!fs.existsSync(f.roots[1]));
  assert.ok(!fs.existsSync(f.backups));
});

test("repair preview has no side effects, recovery is reversible and idempotent", t => {
  const f = setup(t);
  const bytes = fs.readFileSync(f.helper(0));
  fs.unlinkSync(f.helper(0));
  const preview = f.invoke(0, "repair", "--all", "--dry-run");
  assert.equal(preview.changes.length, 1);
  assert.ok(!fs.existsSync(f.backups));
  assert.ok(!fs.existsSync(f.helper(0)));
  const result = f.invoke(0, "repair", "--all");
  assert.deepEqual(fs.readFileSync(f.helper(0)), bytes);
  assert.equal(f.invoke(0, "repair", "--all").changes.length, 0);
  f.invoke(0, "rollback", "--id", result.backup_id, "--dry-run");
  assert.ok(fs.existsSync(f.helper(0)));
  f.invoke(0, "rollback", "--id", result.backup_id);
  assert.ok(!fs.existsSync(f.helper(0)));
  assert.ok(fs.existsSync(f.helper(1)));
  assert.equal(f.invoke(0, "rollback", "--id", result.backup_id).changes.length, 0);
});

test("all roots preflight before writes, refuse drift and invalid combinations", t => {
  const f = setup(t);
  fs.unlinkSync(f.helper(0));
  fs.appendFileSync(f.helper(1), "// user change");
  for (const op of ["update", "repair"]) {
    f.invoke(1, op, "--all");
    f.invoke(2, op, "--all", "--project-root", f.roots[0]);
    f.invoke(2, op, "--all", "--scope", "global");
    f.invoke(2, op, "--all", "--mode", "claude", "--mode", "codex");
  }
  f.invoke(2, "update", "--dry-run");
  f.invoke(2, "rollback", "--id", "../outside");
  f.invoke(2, "status", "--all", "--runtime-home", f.home);
  assert.ok(!fs.existsSync(f.helper(0)));
  assert.ok(!fs.existsSync(f.backups));
});

test("manual backup excludes session data, restores missing files and rejects corruption", t => {
  const f = setup(t);
  fs.writeFileSync(path.join(path.dirname(f.helper(1)), "session-private.json"), "never-include-session-data");
  f.invoke(0, "backup", "--dry-run");
  assert.ok(!fs.existsSync(f.backups));
  const saved = f.invoke(0, "backup");
  const file = f.snapshot(saved.backup_id);
  assert.ok(!fs.readFileSync(file, "utf8").includes(Buffer.from("never-include-session-data").toString("base64")));
  const bytes = fs.readFileSync(f.helper(0));
  fs.unlinkSync(f.helper(0));
  f.invoke(0, "rollback", "--id", saved.backup_id);
  assert.deepEqual(fs.readFileSync(f.helper(0)), bytes);
  fs.appendFileSync(file, " ");
  f.invoke(1, "rollback", "--id", saved.backup_id);
});

test("upgrade and rollback preserve custom hooks, protect edits and recover partially applied writes", t => {
  const f = setup(t);
  const paths = [f.registry, f.manifest(0), f.manifest(1), path.join(f.home, "code-factory/install.json")];
  const files = paths.map((file, index) => {
    const data = load(file);
    data[index ? "bundle_version" : "installed_bundle_version"] = "2.11.4";
    write(file, data);
    return fs.readFileSync(file);
  });
  const settings = path.join(f.roots[0], ".claude/settings.json");
  const config = load(settings);
  config.hooks.SessionEnd.push({ hooks: [{ type: "command", command: "echo mine" }] });
  write(settings, config);
  const preview = f.invoke(0, "update", "--all", "--dry-run");
  assert.ok(preview.changes.length >= 4);
  paths.forEach((p,i) => assert.deepEqual(fs.readFileSync(p), files[i]));
  assert.ok(!fs.existsSync(f.backups));
  const result = f.invoke(0, "update", "--all");
  assert.equal(load(f.registry).installed_bundle_version, version);
  assert.deepEqual(load(settings), config);
  assert.equal(f.invoke(0, "doctor", "--all").failed, 0);
  const after = fs.readFileSync(f.manifest(1));
  fs.appendFileSync(f.manifest(1), " ");
  f.invoke(1, "rollback", "--id", result.backup_id);
  assert.equal(load(f.registry).installed_bundle_version, version);
  fs.writeFileSync(f.manifest(1), after);
  fs.writeFileSync(f.manifest(0), files[1]);
  f.invoke(0, "rollback", "--id", result.backup_id);
  paths.forEach((p,i) => assert.deepEqual(fs.readFileSync(p), files[i]));
  assert.ok(fs.existsSync(path.join(f.backups, result.backup_id, "journal.jsonl")));
});

test("reject newer versions, locked updates and corrupt registries", t => {
  const f = setup(t);
  const p = f.manifest(1);
  const orig = fs.readFileSync(p);
  write(p, { ...load(p), bundle_version: "99.0.0" });
  f.invoke(1, "update", "--all");
  fs.writeFileSync(p, orig);
  const lock = path.join(path.dirname(p), "install.lock");
  fs.writeFileSync(lock, "busy");
  f.invoke(1, "update", "--all");
  assert.equal(fs.readFileSync(lock, "utf8"), "busy");
  fs.unlinkSync(lock);
  fs.writeFileSync(f.registry, "private-corrupt-data");
  const r = f.invoke(1, "doctor", "--all");
  assert.ok(!JSON.stringify(r).includes("private-corrupt-data"));
  f.invoke(1, "update", "--all");
  assert.ok(!fs.existsSync(f.backups));
});

test("interruption between roots leaves a discoverable ID and supports a safe retry", t => {
  const f = setup(t);
  const index = f.manifest(0);
  const orig = fs.readFileSync(index);
  const rel = ".claude/code-factory/install.json";
  const script = `
    const backup = require(process.argv[1]);
    const fs = require("node:fs");
    const plans = process.argv.slice(2).map((root, i) => {
      const rel = "${rel}";
      return { root, mode: "claude", lock: ".claude/code-factory/install.lock",
        allowed: new Set([rel]), changes: [{rel, old:fs.readFileSync(root+"/"+rel), value: Buffer.from("{}"), mode:0o600}] };
    });
    const append = fs.appendFileSync;
    fs.appendFileSync = (...args) => {
      const result = append(...args);
      if (String(args[1]).includes("update-verified")) process.exit(73);
      return result;
    };
    backup.run("update", plans, false);
  `;
  const r = spawnSync(process.execPath, ["-e", script, path.join(pkg, "scripts/workflow-backup"), ...f.roots],
    { encoding: "utf8", env: { ...process.env, HOME:f.base, USERPROFILE:f.base } });
  assert.equal(r.status, 73, r.stderr);
  assert.equal(fs.readFileSync(index, "utf8"), "{}");
  const [id] = fs.readdirSync(f.backups);
  const result = f.invoke(0, "rollback", "--id", id);
  assert.deepEqual(fs.readFileSync(index), orig);
  assert.ok(fs.existsSync(f.snapshot(result.undo_id)));
});

test("one conflict in another mode prevents the entire update", t => {
  const f = setup(t, ["codex", "claude"]);
  const helper = path.join(f.roots[0], ".codex/code-factory/context.cjs");
  fs.unlinkSync(helper);
  const settings = path.join(f.roots[1], ".claude/settings.json");
  const data = load(settings);
  data.hooks.SessionEnd.push(data.hooks.SessionEnd[0]);
  write(settings, data);
  f.invoke(1, "update", "--all");
  assert.ok(!fs.existsSync(f.backups));
  assert.ok(!fs.existsSync(helper));
  f.invoke(0, "repair", "--all", "--mode", "codex");
  assert.ok(fs.existsSync(helper));
  assert.deepEqual(load(settings), data);
});

test("a linked project or an unregistered backup target cannot redirect writes", t => {
  const f = setup(t);
  const link = path.join(f.base, "alias");
  fs.symlinkSync(f.roots[1], link, "junction");
  const s = load(f.registry);
  const manual = f.invoke(0, "backup");
  s.project_targets[1].project_root = link;
  write(f.registry, s);
  f.invoke(1, "update", "--all");
  s.project_targets.pop();
  write(f.registry, s);
  f.invoke(1, "rollback", "--id", manual.backup_id);
  assert.ok(fs.existsSync(f.helper(1)));
});
