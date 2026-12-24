"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const bundle = process.env.WFC_TEST_BUNDLE || path.resolve(__dirname, "..");
const { install } = require(path.join(bundle, "scripts/workflow-project-context"));
const cli = path.join(bundle, "bin/wfc.js");

function fixture(t, mode = "claude") {
  const parent = process.env.WSL_DISTRO_NAME ? process.cwd() : os.tmpdir();
  const root = fs.mkdtempSync(path.join(parent, "wfc exit "));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const child = path.join(root, "child");
  fs.mkdirSync(child);
  const entry = mode === "claude" ? "CLAUDE.md" : "AGENTS.md";
  const dir = path.join(root, "." + mode, "code-factory");
  const apply = () => install({ root, mode, entry, policy: Buffer.from("test") });
  apply();
  const settings = path.join(root, ".claude/settings.json");
  const helper = path.join(dir, "context.cjs");
  const manifest = path.join(dir, "install.json");
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: child, encoding: "utf8" });
  const repair = (...args) => run("repair", "--mode", mode, "--project-root", root, ...args);
  const invoke = (event, source, cwd = child) => {
    const group = JSON.parse(fs.readFileSync(settings)).hooks[event];
    assert.equal(group.length, 1);
    return spawnSync(group[0].hooks[0].command, {
      shell: true, cwd: child, timeout: 10000, encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: root },
      input: JSON.stringify({ cwd, hook_event_name: event, session_id: "exit", source }),
    });
  };
  return { apply, root, dir, helper, settings, manifest, repair, run, invoke };
}

test("configured hooks guard missing helpers and recover all lifecycle events", (t) => {
  const f = fixture(t);
  const baseline = fs.readFileSync(f.helper);
  const settings = fs.readFileSync(f.settings);
  const manifest = fs.readFileSync(f.manifest);
  fs.unlinkSync(f.helper);
  for (const event of ["SessionStart", "PreCompact", "SessionEnd"]) {
    const result = f.invoke(event, "compact");
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /WFC_HELPER_MISSING.*wfc repair/);
    assert.doesNotMatch(result.stderr, /MODULE_NOT_FOUND/);
    assert.ok(!fs.existsSync(f.helper));
  }
  assert.equal(f.repair("--dry-run").status, 0);
  assert.ok(!fs.existsSync(f.helper));
  const fixed = f.repair();
  assert.equal(fixed.status, 0, fixed.stderr);
  assert.deepEqual(fs.readFileSync(f.helper), baseline);
  assert.deepEqual(fs.readFileSync(f.settings), settings);
  assert.deepEqual(fs.readFileSync(f.manifest), manifest);
  assert.equal(f.repair().status, 0);
  for (const source of ["startup", "resume", "compact", "clear"]) {
    if (source === "compact") {
      const before = f.invoke("PreCompact");
      assert.equal(before.status, 0, before.stderr);
      assert.equal(before.stdout + before.stderr, "");
    }
    const start = f.invoke("SessionStart", source);
    assert.equal(start.status, 0, start.stderr);
    const info = JSON.parse(JSON.parse(start.stdout).hookSpecificOutput.additionalContext);
    assert.equal(info.project_root, fs.realpathSync(f.root));
    if (source === "compact") assert.equal(info.cache.status, "fresh");
  }
  const exit = f.invoke("SessionEnd");
  assert.equal(exit.status, 0, exit.stderr);
  assert.equal(exit.stderr + exit.stdout, "");
  const rejected = f.invoke("SessionEnd", undefined, path.dirname(f.root));
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /Hook project mismatch/);
});

test("nested Git directories skip compact and exit without context or checkpoint writes", (t) => {
  const f = fixture(t);
  const repo = path.join(f.root, "nested repo");
  const deep = path.join(repo, "src");
  fs.mkdirSync(path.join(repo, ".git"), { recursive: true });
  fs.mkdirSync(deep);
  const cacheNames = () => fs.readdirSync(f.dir).filter(n => /^session.*\.json$/.test(n));
  const skip = (event, source, cwd) => {
    const result = f.invoke(event, source, cwd);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "");
  };

  skip("PreCompact", undefined, deep);
  assert.deepEqual(cacheNames(), []);
  assert.equal(f.invoke("PreCompact").status, 0);
  assert.equal(cacheNames().length, 1);
  const checkpoint = path.join(f.dir, cacheNames()[0]);
  const before = fs.readFileSync(checkpoint);
  for (const cwd of [repo, deep]) {
    for (const [event, source] of [["PreCompact"], ["SessionStart", "compact"], ["SessionEnd"]]) {
      skip(event, source, cwd);
      assert.deepEqual(fs.readFileSync(checkpoint), before);
    }
    for (const source of ["startup", "resume", "clear", undefined]) {
      const denied = f.invoke("SessionStart", source, cwd);
      assert.equal(denied.status, 1);
      assert.match(denied.stderr, /WFC_CWD_REPOSITORY/);
      assert.equal(denied.stdout, "");
    }
  }
  assert.deepEqual(fs.readdirSync(repo).sort(), [".git", "src"]);
  assert.deepEqual(fs.readdirSync(deep), []);
  const back = f.invoke("SessionStart", "compact");
  assert.equal(back.status, 0, back.stderr);
  const context = JSON.parse(JSON.parse(back.stdout).hookSpecificOutput.additionalContext);
  assert.equal(context.project_root, fs.realpathSync(f.root));
  assert.equal(context.cache.status, "fresh");
});

test("compact and exit keep refusing worktrees, separate installations and outside directories", (t) => {
  const f = fixture(t);
  const other = path.join(f.root, "other");
  fs.mkdirSync(other);
  fs.writeFileSync(path.join(other, ".git"), "gitdir: ../.git/worktrees/other\n");
  const separate = path.join(f.root, "separate");
  fs.mkdirSync(path.join(separate, ".codex/code-factory"), { recursive: true });
  fs.writeFileSync(path.join(separate, ".codex/code-factory/install.json"), "{}");
  for (const [cwd, code] of [[other, "WFC_CWD_WORKTREE"], [separate, "WFC_CWD_INSTALLATION"],
    [path.dirname(f.root), "WFC_CWD_OUTSIDE"]]) {
    for (const [event, source] of [["PreCompact"], ["SessionStart", "compact"], ["SessionEnd"]]) {
      const denied = f.invoke(event, source, cwd);
      assert.equal(denied.status, 1);
      assert.ok(denied.stderr.includes(code), denied.stderr);
      assert.equal(denied.stdout, "");
    }
  }
  assert.ok(!fs.readdirSync(f.dir).some(n => n.startsWith("session-")));
});

test("repair refuses drift, mismatched digests, locks and missing manifests", (t) => {
  const f = fixture(t, "codex");
  fs.writeFileSync(f.helper, "local changes");
  assert.notEqual(f.repair().status, 0);
  assert.equal(fs.readFileSync(f.helper, "utf8"), "local changes");
  fs.unlinkSync(f.helper);
  const lock = path.join(f.dir, "install.lock");
  fs.writeFileSync(lock, "owner");
  assert.notEqual(f.repair().status, 0);
  assert.equal(fs.readFileSync(lock, "utf8"), "owner");
  fs.unlinkSync(lock);
  const data = JSON.parse(fs.readFileSync(f.manifest));
  for (const patch of [{ mode: "claude" }, { bundle_version: "1.0.0" }, { files: {} }]) {
    fs.writeFileSync(f.manifest, JSON.stringify({ ...data, ...patch }));
    assert.notEqual(f.repair().status, 0);
    assert.ok(!fs.existsSync(f.helper));
  }
  fs.writeFileSync(f.manifest, JSON.stringify(data));
  assert.equal(f.run("repair", "--mode", "codex").status, 2);
  assert.equal(f.repair("--project-root", f.root).status, 2);
  assert.equal(f.repair("--all").status, 2);
  assert.equal(f.repair().status, 0);
  fs.unlinkSync(f.helper);
  fs.unlinkSync(f.manifest);
  assert.notEqual(f.repair().status, 0);
  assert.ok(!fs.existsSync(f.helper));
});

test("doctor finds orphaned settings, duplicate commands and missing helper without a manifest", (t) => {
  const f = fixture(t);
  const settings = JSON.parse(fs.readFileSync(f.settings));
  const hooks = settings.hooks.SessionEnd[0].hooks;
  hooks.push(hooks[0]);
  fs.writeFileSync(f.settings, JSON.stringify(settings));
  fs.unlinkSync(f.manifest);
  fs.unlinkSync(f.helper);
  const result = f.run("doctor", "--json", "--runtime-home", path.join(f.root, "unused"));
  const report = JSON.parse(result.stdout);
  assert.equal(report.mode, "claude");
  const codes = report.checks.map(c => c.code);
  for (const code of ["WFC_PROJECT_MISSING", "WFC_HELPER_MISSING", "WFC_HOOK_DUPLICATE"])
    assert.ok(codes.includes(code), code);
  assert.ok(!codes.includes("WFC_HOOKS_OK"));
  assert.ok(!fs.existsSync(f.manifest));
  assert.ok(!fs.existsSync(f.helper));
});

test("copied legacy hook groups migrate once without a manifest", (t) => {
  const f = fixture(t);
  const settings = JSON.parse(fs.readFileSync(f.settings));
  for (const [name, groups] of Object.entries(settings.hooks)) {
    groups[0].hooks[0].command = 'node "${CLAUDE_PROJECT_DIR}/.claude/code-factory/context.cjs" --project-root "${CLAUDE_PROJECT_DIR}" --hook --event ' +
      (name === "SessionStart" ? "start" : "checkpoint");
  }
  fs.writeFileSync(f.settings, JSON.stringify(settings));
  fs.rmSync(f.dir, { recursive: true });
  fs.unlinkSync(path.join(f.root, "CLAUDE.md"));
  f.apply();
  f.apply();
  assert.equal(f.invoke("SessionEnd").status, 0);
  fs.unlinkSync(f.helper);
  assert.match(f.invoke("SessionEnd").stderr, /WFC_HELPER_MISSING/);
});
