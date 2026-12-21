const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { install } = require("../scripts/workflow-project-context");
const version = require("../package.json").version;
const cli = path.resolve(__dirname, "../bin/wfc.js");

function fixture(t, mode = "claude") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wfc doctor "));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, "project");
  const home = path.join(dir, "home");
  const cwd = path.join(root, "child");
  fs.mkdirSync(cwd, { recursive: true });
  const entry = mode === "claude" ? "CLAUDE.md" : "AGENTS.md";
  const policy = Buffer.from("# Test policy");
  install({ root: home, global: true, mode, entry, policy });
  install({ root, mode, entry, policy });
  const local = path.join(root, "." + mode, "code-factory");
  const exec = (args, env = {}) => spawnSync(process.execPath,
    [cli, "doctor", "--runtime-home", home, ...args], {
      cwd, env: { ...process.env, ...env }, encoding: "utf8",
    });
  const run = (status = 0, env = {}) => {
    const r = exec(["--mode", mode, "--json"], env);
    assert.equal(r.status, status, r.stderr + r.stdout);
    assert.equal(r.stderr, "");
    return JSON.parse(r.stdout);
  };
  return { root, local, home, cwd, exec, run };
}
function edit(file, update) {
  const data = JSON.parse(fs.readFileSync(file));
  update(data);
  fs.writeFileSync(file, JSON.stringify(data));
}
function has(report, code) {
  assert.ok(report.checks.some((c) => c.code === code && c.action), JSON.stringify(report));
}
for (const mode of ["claude", "codex"]) {
  test("doctor inspects only the selected " + mode + " project without writing", (t) => {
    const { root, run, exec, local } = fixture(t, mode);
    const before = fs.readdirSync(local);
    const r = run();
    assert.equal(r.status, "ok");
    assert.equal(r.project_root, fs.realpathSync(root));
    assert.deepEqual(r.versions, { cli: version, global: version, project: version });
    assert.equal(r.mode, mode);
    assert.equal(r.node.version, process.version);
    assert.deepEqual(fs.readdirSync(local), before);
    assert.equal(r.checks.some((c) => c.code === "WFC_HOOKS_OK"), mode === "claude");
    const text = exec([]);
    assert.equal(text.status, 0, text.stderr + text.stdout);
    assert.match(text.stdout, /Node/);
    assert.ok(text.stdout.includes(version));
  });
}
test("doctor reports drift and helper tampering without executing helper or hook", (t) => {
  const { home, local, root, run } = fixture(t);
  edit(path.join(home, "code-factory/install.json"), (x) => { x.bundle_version = "2.8.0"; });
  edit(path.join(local, "install.json"), (x) => { x.bundle_version = "2.9.0"; });
  fs.writeFileSync(path.join(local, "context.cjs"), 'throw Error("private-marker")');
  edit(path.join(root, ".claude/settings.json"), (x) => {
    x.hooks.SessionStart[0].hooks[0].command = "private-marker";
    x.hooks.SessionEnd.push(x.hooks.SessionEnd[0]);
  });
  const r = run(1);
  for (const code of ["WFC_GLOBAL_VERSION", "WFC_PROJECT_VERSION", "WFC_HELPER_MODIFIED", "WFC_HOOK_CONFLICT"]) has(r, code);
  assert.ok(!JSON.stringify(r).includes("private-marker"));
});
test("doctor distinguishes a missing Node on PATH, broken settings and missing helper", (t) => {
  const { root, local, run } = fixture(t);
  fs.unlinkSync(path.join(local, "context.cjs"));
  fs.writeFileSync(path.join(root, ".claude/settings.json"), "private-invalid-json");
  const r = run(1, { PATH: "" });
  for (const code of ["WFC_NODE_PATH", "WFC_SETTINGS_INVALID", "WFC_HELPER_MISSING"]) has(r, code);
  assert.ok(!JSON.stringify(r).includes("private-invalid-json"));
});
test("doctor stops discovery at a nested worktree and respects explicit project selection", (t) => {
  const { cwd, root, run, exec } = fixture(t);
  fs.writeFileSync(path.join(cwd, ".git"), "gitdir: ../.git/worktrees/other");
  const r = run(1);
  has(r, "WFC_PROJECT_MISSING");
  assert.equal(r.project_root, fs.realpathSync(cwd));
  const explicit = exec(["--project-root", root, "--mode", "claude", "--json"]);
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(JSON.parse(explicit.stdout).project_root, fs.realpathSync(root));
});
test("doctor does not follow a linked manifest or expose malformed metadata", (t) => {
  const { local, home, run } = fixture(t);
  const file = path.join(local, "install.json");
  fs.unlinkSync(file);
  fs.symlinkSync(path.join(home, "code-factory/install.json"), file);
  has(run(1), "WFC_PROJECT_INVALID");
});

test("doctor detects registry drift, disabled hooks and changed instructions without printing file contents", (t) => {
  const { home, root, run } = fixture(t);
  fs.writeFileSync(path.join(home, ".claude-workflow-bundle.install-state.json"),
    JSON.stringify({ installed_bundle_version: "2.9.0", project_targets: [{ project_root: "private-project" }] }));
  fs.writeFileSync(path.join(root, "CLAUDE.md"), "private-instructions");
  edit(path.join(root, ".claude/settings.json"), (x) => { x.disableAllHooks = true; });
  const report = run(1);
  for (const code of ["WFC_REGISTRY_VERSION", "WFC_HOOKS_DISABLED", "WFC_PROJECT_INSTRUCTIONS"]) has(report, code);
  assert.doesNotMatch(JSON.stringify(report), /private-/);
});

test("doctor argument errors have a machine-readable result and exit 2", (t) => {
  const { exec } = fixture(t);
  for (const args of [["--mode", "unknown"], ["--project-root"], ["--mode", "claude", "--mode", "codex"]]) {
    const result = exec(["--json", ...args]);
    assert.equal(result.status, 2);
    assert.equal(JSON.parse(result.stdout).code, "WFC_DOCTOR_INPUT");
    assert.equal(result.stderr, "");
  }
});
