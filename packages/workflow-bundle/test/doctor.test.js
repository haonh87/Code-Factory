const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const pkg = process.env.WFC_TEST_BUNDLE || path.resolve(__dirname,"..");
const { install } = require(path.join(pkg,"scripts/workflow-project-context"));
const version = require(path.join(pkg,"package.json")).version;
const cli = path.join(pkg,"bin/wfc.js");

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

function optIn(f, mode) {
  const result = spawnSync(process.execPath,[cli,"lint","agent","install","--mode",mode],{
    env:{...process.env, CODEX_HOME:f.home, CLAUDE_CONFIG_DIR:f.home}, encoding:"utf8"
  });
  assert.equal(result.status,0,result.stderr);
  return path.join(f.home,mode === "codex" ? "hooks.json" : "settings.json");
}

test("identifier doctor distinguishes absent, partial, conflicting, invalid and disabled settings", t => {
  const f = fixture(t);
  assert.deepEqual(f.run().identifier_hooks,{configuration:"absent",enabled:"not_applicable",
    trust:"not_applicable",version:"not_applicable",action:null});
  const file = optIn(f,"claude");
  const marker = path.join(f.home,"private-marker");
  edit(file,s => s.hooks.Stop.unshift({hooks:[{type:"command",command:'touch "' + marker + '"'}]}));
  const bytes = fs.readFileSync(file,"utf8");
  const ok = f.run(0,{CLAUDE_CONFIG_DIR:f.cwd}).identifier_hooks;
  assert.deepEqual(ok,{configuration:"configured",enabled:"enabled",trust:"not_applicable",version:"match",action:null});
  assert.equal(fs.readFileSync(file,"utf8"),bytes);
  edit(file,s => {s.disableAllHooks=true;});
  const disabled = f.run(1).identifier_hooks;
  assert.equal(disabled.enabled,"disabled");
  const text = f.exec(["--mode","claude"]);
  assert.equal(text.status,1);
  assert.ok(text.stdout.includes(disabled.action));
  assert.doesNotMatch(text.stdout,/private-marker/);
  edit(file,s => {delete s.hooks.PreToolUse;});
  const partial = f.run(1).identifier_hooks;
  assert.equal(partial.configuration,"partial");
  assert.match(partial.action,/PreToolUse/);
  edit(file,s => {s.hooks.Stop[1].hooks[0].command='node "/private-marker/identifier-agent.js" claude';});
  const conflict = f.run(1).identifier_hooks;
  assert.equal(conflict.configuration,"conflict");
  assert.match(conflict.action,/Stop/);
  assert.doesNotMatch(JSON.stringify(conflict),/private-marker/);
  fs.writeFileSync(file,"private-marker");
  const bad = f.run(1,{PATH:""});
  has(bad,"WFC_NODE_PATH");
  assert.equal(bad.identifier_hooks.configuration,"invalid");
  assert.doesNotMatch(JSON.stringify(bad),/private-marker/);
  assert.equal(fs.existsSync(marker),false);
});

test("Codex evidence requires the selected home, event index and current definition", t => {
  const f = fixture(t,"codex");
  const file = optIn(f,"codex");
  const config = path.join(f.home,"config.toml");
  const unknown = f.run().identifier_hooks;
  assert.equal(unknown.trust,"unknown");
  assert.equal(unknown.enabled,"unknown");
  assert.match(unknown.action,/\/hooks/);
  const section = key => "[hooks.state." + JSON.stringify(key) + "]\n";
  fs.writeFileSync(config,section(file + ":stop:1:0") + "enabled = false\n");
  assert.equal(f.run().identifier_hooks.enabled,"unknown");
  const stop = section(file + ":stop:0:0");
  fs.writeFileSync(config,stop + "enabled = false\n");
  const disabled = f.run(1).identifier_hooks;
  assert.equal(disabled.enabled,"disabled");
  assert.match(disabled.action,/Stop/);
  fs.writeFileSync(config,stop + "enabled = true\n");
  assert.equal(f.run(1).identifier_hooks.trust,"untrusted");
  const groups = JSON.parse(fs.readFileSync(file)).hooks;
  const state = Object.entries(groups).map(([event,[group]]) => {
    const label = event.replace(/([a-z])([A-Z])/g,"$1_$2").toLowerCase();
    const identity = {event_name:label,hooks:[{async:false,command:group.hooks[0].command,timeout:15,type:"command"}],matcher:group.matcher};
    const hash = require("node:crypto").createHash("sha256").update(JSON.stringify(identity)).digest("hex");
    return section(file + ":" + label + ":0:0") + 'trusted_hash = "sha256:' + hash + '"\n';
  }).join("\n");
  fs.writeFileSync(config,state);
  assert.deepEqual(f.run().identifier_hooks,{configuration:"configured",enabled:"enabled",trust:"trusted",version:"match",action:null});
  fs.writeFileSync(config,state.replace(/sha256:\w+/, "sha256:" + "0".repeat(64)));
  assert.equal(f.run(1).identifier_hooks.trust,"untrusted");
  fs.writeFileSync(config,'note = """\n' + state + '"""\n');
  assert.equal(f.run().identifier_hooks.trust,"unknown");
  fs.writeFileSync(config,state.split(file).join(file + ".other"));
  assert.equal(f.run().identifier_hooks.trust,"unknown");
});

test("doctor checks only its own hook script and package metadata", t => {
  const f = fixture(t,"codex");
  optIn(f,"codex");
  const { diagnose } = require(path.join(pkg,"scripts/identifier-agent-config"));
  const mismatch = diagnose("codex",f.home,"0.0.0");
  assert.equal(mismatch.version,"mismatch");
  assert.match(mismatch.action,/wfc version/);
  const copy = path.join(f.cwd,"scripts");
  fs.mkdirSync(copy);
  const moduleFile = path.join(copy,"identifier-agent-config.js");
  fs.copyFileSync(path.join(pkg,"scripts/identifier-agent-config.js"),moduleFile);
  const local = require(moduleFile);
  const previous = process.env.CODEX_HOME;
  try {
    process.env.CODEX_HOME = f.cwd;
    local.manage("codex","install");
    assert.equal(local.diagnose("codex",f.cwd,version).configuration,"invalid");
    fs.writeFileSync(path.join(copy,"identifier-agent.js"),"throw Error('private-marker')");
    assert.equal(local.diagnose("codex",f.cwd,version).version,"unknown");
  } finally {
    if (previous === undefined) delete process.env.CODEX_HOME;
    else process.env.CODEX_HOME = previous;
  }
});
