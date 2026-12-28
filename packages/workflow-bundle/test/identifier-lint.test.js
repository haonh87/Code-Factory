"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const pkg = process.env.WFC_TEST_BUNDLE || path.resolve(__dirname, "..");
const cli = path.join(pkg, "bin/wfc.js");

function project(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "wfc lint ")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(root, "empty.gitconfig"), GIT_CONFIG_NOSYSTEM: "1" };
  const run = (cmd, args, cwd = root) => spawnSync(cmd, args, { cwd, env, encoding: "utf8", timeout: 25000 });
  function git(...args) {
    const r = run("git", args);
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  }
  git("init", "-q", "--template=");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("config", "core.autocrlf", "false");
  const write = (name, text) => fs.writeFileSync(path.join(root, name), text);
  const call = (...args) => run(process.execPath, [cli, "lint", ...args]);
  function lint(status, ...args) {
    const r = call(...args, "--json");
    assert.equal(r.status, status, (r.stderr + r.stdout).slice(0, 350));
    return JSON.parse(r.stdout);
  }
  return { root, env, run, git, write, call, lint };
}

test("lint detects declarations and mixed names, not comments, messages or external keys", t => {
  const f = project(t);
  f.write("orders.ts", [
    'import { donHang as order } from "./external";',
    'const { maKhachHang: customerId } = order;',
    'const label = "soLuong"; // maDonHang',
    'class XuLyThanhToanService { getDonHangById(maKhachHang: string) { return customerId; } }',
    'const tongSoTien = 1, timeout = process.env.THOI_GIAN_CHO_MS;',
    'const data = { tenKhachHang: "private text" };',
    'interface KhachHang { soDienThoai: string }',
  ].join("\n"));
  const result = f.lint(1);
  const names = result.findings.map(x => x.identifier);
  assert.deepEqual(names, ["XuLyThanhToanService", "getDonHangById", "maKhachHang",
    "tongSoTien", "THOI_GIAN_CHO_MS", "tenKhachHang", "KhachHang", "soDienThoai"]);
  assert.equal(result.findings[1].suggestion, "getOrderById");
  assert.equal(result.findings[2].suggestion, "customerId");
  assert.equal(result.findings[2].line, 4);
  assert.equal(result.findings[4].suggestion, "TIMEOUT_MS");
  assert.ok(!JSON.stringify(result).includes("private text"));
  assert.equal(fs.readFileSync(path.join(f.root, "orders.ts"), "utf8").includes("tongSoTien"), true);
});

test("lint checks env, config and DDL names without exposing values", t => {
  const f = project(t);
  f.write(".env.example", "export MA_KHACH_HANG=PRIVATE_VALUE\nORDER_URL=maDonHang\n");
  f.write("service.yml", "service:\n  so_luong: PRIVATE_VALUE\n  label: maKhachHang\n");
  f.write("config.json", '{"donHang":{"timeout":"maKhachHang"}}');
  f.write("server.toml", 'ma_don_hang = "PRIVATE_VALUE"');
  f.write("orders.sql", "-- maDonHang\nCREATE TABLE public.don_hang (id INT, ma_khach_hang text DEFAULT 'so_luong');\n");
  const result = f.lint(1, "--all");
  assert.deepEqual(result.findings.map(x => x.identifier).sort(),
    ["MA_KHACH_HANG","so_luong","donHang","ma_don_hang","don_hang","ma_khach_hang"].sort());
  assert.ok(!JSON.stringify(result).includes("PRIVATE_VALUE"));
  assert.doesNotMatch(f.call("--changed").stdout, /PRIVATE_VALUE/);
});

test("staged mode reads index bytes and staged exceptions, including the first commit", t => {
  const f = project(t);
  f.write("space name.js", "const maKhachHang = 1;");
  f.git("add", ".");
  f.write("space name.js", "const customerId = 1;");
  assert.equal(f.lint(1, "--staged").findings[0].file, "space name.js");
  f.lint(0, "--changed");
  f.write(".wfc-lint.json", JSON.stringify({allow:[{file:"space name.js",identifier:"maKhachHang",reason:"Wire contract"}]}));
  f.lint(1, "--staged");
  f.git("add", ".wfc-lint.json");
  f.lint(0, "--staged");
  f.write(".wfc-lint.json", '{"allow":[{"file":"*","identifier":"*"}]}');
  f.lint(2);
  f.lint(0, "--staged");
  assert.equal(f.call("--all","--changed").status, 2);
});

test("legacy findings are nonblocking on value edits, moves and all mode, new occurrences block", t => {
  const f = project(t);
  f.write("old.js", "const donHang = 1;\n");
  f.git("add",".");
  f.git("commit","-qm","base");
  const base = f.git("rev-parse", "HEAD");
  assert.equal(f.lint(0,"--all").findings[0].severity, "legacy");
  f.git("mv","old.js","new.js");
  f.lint(0,"--staged");
  f.git("commit","-qm","rename");
  f.write("new.js", "const donHang = 2;\n");
  assert.equal(f.lint(0).findings.length, 0);
  f.write("new.js", "const donHang = 2;\nfunction read() { const donHang = 3; }");
  f.git("add",".");
  assert.equal(f.lint(1,"--staged").findings[0].line, 2);
  f.git("commit","-qm","new");
  f.lint(0);
  f.lint(1,"--base",base);
  f.lint(2,"--base","--help");
});

test("ambiguous English tokens, ignored files, symlinks and unrelated data stay out of the report", t => {
  const f = project(t);
  f.write("valid.tsx", 'const isAdmin = true, hangTime = 1, userId = 1, email = 1; const view = <div>donHang</div>;');
  f.write(".gitignore", "ignored.js\n");
  f.write("ignored.js", "const donHang = 1;");
  f.write("file.md", "const donHang = 1;");
  if (process.platform !== "win32") fs.symlinkSync("ignored.js", path.join(f.root, "link.js"));
  assert.equal(f.lint(0,"--all").findings.length, 0);
  f.write("bad.ts", "const PRIVATE_VALUE = ");
  const bad = f.lint(2);
  assert.ok(!JSON.stringify(bad).includes("PRIVATE_VALUE"));
});

test("hook management is explicit, idempotent, reversible and preserves existing hooks", t => {
  const f = project(t);
  const hook = path.join(f.root, ".git/hooks/pre-commit");
  fs.mkdirSync(path.dirname(hook), {recursive:true});
  fs.writeFileSync(hook, "#!/bin/sh\nexit 13\n");
  for (const verb of ["install","remove"]) assert.equal(f.call("hook",verb).status,2);
  assert.equal(fs.readFileSync(hook,"utf8"),"#!/bin/sh\nexit 13\n");
  fs.unlinkSync(hook);
  for (const verb of ["install","install","status"]) assert.equal(f.call("hook",verb).status,0);
  assert.match(fs.readFileSync(hook,"utf8"),/wfc lint --staged/);
  if (process.platform !== "win32") {
    const bin = path.join(f.root,"bin");
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, "wfc"), '#!/bin/sh\nexec node "' + cli + '" "$@"\n', {mode:0o755});
    f.write("test.js","const maDonHang = 1;");
    f.git("add","test.js");
    const commit = () => spawnSync("git", ["commit","-qm","test"], {cwd:f.root,encoding:"utf8",
      env:{...f.env,PATH:bin+path.delimiter+process.env.PATH}});
    assert.match(commit().stderr,/maDonHang/);
    f.write("test.js","const orderId = 1;");
    f.git("add","test.js");
    assert.equal(commit().status,0);
  }
  assert.equal(f.call("hook","remove").status,0);
  assert.ok(!fs.existsSync(hook));
  f.git("config","core.hooksPath",".custom-hooks");
  assert.equal(f.call("hook","install").status,2);
  assert.ok(!fs.existsSync(path.join(f.root,".custom-hooks/pre-commit")));
});

test("attributes, aliases, quoted keys, Python definitions and SQL changes are scoped", t => {
  const f = project(t);
  f.write("orders.py", 'class DonHang:\n    def xu_ly_thanh_toan(self, ma_khach_hang):\n        return "maDonHang"');
  f.write("update.sql", 'ALTER TABLE don_hang ADD COLUMN "tong_tien" decimal(10,2);');
  f.write("client.ts", "const read = (input: Partner) => input.ma_khach_hang; const key = 'ma_khach_hang';");
  f.write("app.yaml", "notes: |\n  maDonHang: translated label\n");
  f.write("names.json", '{"maKhachHang": "private"}');
  f.write(".wfc-lint.json", JSON.stringify({ allow: [
    {file:"names.json", identifier:"maKhachHang", reason:"Partner schema"}
  ] }));
  const r = f.lint(1);
  assert.equal(r.excluded, 1);
  assert.deepEqual(r.findings.map(x => x.identifier), ["DonHang","xu_ly_thanh_toan","ma_khach_hang","tong_tien"]);
  f.write("second.json", '{"maKhachHang":"private"}');
  assert.equal(f.lint(1).findings.length,5);
});

test("commits and nested invocation honor the Git root, with no implicit hook installation", t => {
  const f = project(t);
  fs.mkdirSync(path.join(f.root,"sub"));
  f.write("sub/admin.ts", "const maDonHang = 1;");
  const result = f.run(process.execPath, [cli,"lint","--json"], path.join(f.root,"sub"));
  assert.equal(result.status,1);
  assert.equal(JSON.parse(result.stdout).findings[0].file,"sub/admin.ts");
  assert.equal(f.lint(0, "hook", "status").hook, "absent");
  f.git("add",".");
  f.write("sub/admin.ts", "const orderId = 1;");
  assert.equal(f.lint(1,"--staged").findings[0].identifier,"maDonHang");
  assert.equal(f.lint(0,"--changed").scanned,1);
});

function agentFixture(t, mode) {
  const f = project(t);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "wfc agent "));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  Object.assign(f.env, { HOME: home, USERPROFILE: home, CODEX_HOME: path.join(home, ".codex"),
    CLAUDE_CONFIG_DIR: path.join(home, ".claude") });
  const config = path.join(home, mode === "codex" ? ".codex/hooks.json" : ".claude/settings.json");
  fs.mkdirSync(path.dirname(config));
  const manage = (action, code = 0) => f.lint(code, "agent", action, "--mode", mode);
  const read = () => JSON.parse(fs.readFileSync(config, "utf8"));
  function fire(event, extra = {}) {
    const group = read().hooks[event].find(g => g.hooks.some(h => h.command.includes("identifier-agent.js")));
    const payload = { session_id: "session-1", cwd: f.root, hook_event_name: event,
      tool_name: mode === "codex" ? "apply_patch" : "Write", ...extra };
    const result = spawnSync(group.hooks[0].command, { cwd:f.root, shell:true, env:f.env,
      input:JSON.stringify(payload), encoding:"utf8", timeout:15000 });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  }
  return { ...f, config, manage, read, fire, home };
}

for (const mode of ["codex", "claude"]) {
  test(mode + " live review catches only new names and rechecks before handoff", t => {
    const f = agentFixture(t, mode);
    f.write("old.js", "const donHang = 1;");
    f.git("add", ".");
    f.git("commit", "-qm", "base");
    f.write("dirty.ts", "let maDonHang = 1;");
    f.manage("install");
    assert.deepEqual(f.fire("PreToolUse"), {});
    f.write("orders.ts", "const maKhachHang = 'PRIVATE_VALUE';");
    const feedback = f.fire("PostToolUse");
    assert.equal(feedback.hookSpecificOutput.hookEventName,"PostToolUse");
    assert.equal(feedback.decision, undefined);
    assert.match(feedback.hookSpecificOutput.additionalContext, /orders\.ts:1.*maKhachHang.*customerId/);
    assert.doesNotMatch(JSON.stringify(feedback), /PRIVATE_VALUE|maDonHang|donHang/);
    assert.deepEqual(f.fire("Stop",{session_id:"different"}),{});
    f.fire("PreToolUse");
    f.git("add","orders.ts");
    f.git("commit","-qm","during the turn");
    const stop = f.fire("Stop");
    assert.equal(stop.decision, "block");
    assert.match(stop.reason, /customerId/);
    f.write("orders.ts","const customerId = 'PRIVATE_VALUE';");
    assert.deepEqual(f.fire("PostToolUse"),{});
    assert.deepEqual(f.fire("Stop",{stop_hook_active:true}),{});
    assert.deepEqual(f.fire("Stop"),{});
  });

  test(mode + " agent configuration preserves unrelated hooks and rejects drift", t => {
    const f = agentFixture(t, mode);
    const existing = { other: true, hooks:{Stop:[{hooks:[{type:"command",command:"echo existing"}]}]} };
    fs.writeFileSync(f.config, JSON.stringify(existing));
    assert.equal(f.manage("status").agent,"absent");
    f.manage("install");
    f.manage("install");
    const installed = f.read();
    assert.equal(installed.hooks.Stop.length,2);
    for (const event of ["PreToolUse","PostToolUse"]) {
      const groups = installed.hooks[event];
      assert.equal(groups.length,1);
      assert.match(mode === "codex" ? "apply_patch" : "Edit",new RegExp(groups[0].matcher));
      assert.match("Bash",new RegExp(groups[0].matcher));
      assert.doesNotMatch("Read",new RegExp(groups[0].matcher));
    }
    assert.equal(f.manage("status").agent,"configured");
    f.manage("remove");
    assert.deepEqual(f.read(),existing);
    installed.hooks.Stop[1].hooks[0].timeout = 90;
    fs.writeFileSync(f.config,JSON.stringify(installed));
    f.manage("remove",2);
    f.manage("install",2);
    assert.deepEqual(f.read(),installed);
  });
}

test("live review handles first commit, exceptions, parse errors and stop loop protection", t => {
  const f = agentFixture(t,"claude");
  f.manage("install");
  f.fire("PreToolUse",{tool_name:"Bash"});
  f.write(".env.example","MA_KHACH_HANG=PRIVATE_VALUE");
  f.write("external.json",'{"donHang":1}');
  f.write(".wfc-lint.json",JSON.stringify({allow:[{file:"external.json",identifier:"donHang",reason:"Partner"}]}));
  f.write("bad.ts","const PRIVATE_VALUE = ");
  const post = f.fire("PostToolUse",{tool_name:"Bash"}).hookSpecificOutput.additionalContext;
  assert.match(post,/CUSTOMER_ID/);
  assert.match(post,/bad\.ts/);
  assert.doesNotMatch(post,/PRIVATE_VALUE|donHang/);
  assert.equal(f.fire("Stop").decision,"block");
  const second = f.fire("Stop",{stop_hook_active:true});
  assert.equal(second.decision,undefined);
  assert.match(second.systemMessage,/CUSTOMER_ID/);
  assert.deepEqual(f.fire("Stop"),{});
  assert.deepEqual(f.fire("PreToolUse",{cwd:f.home}),{});
  assert.deepEqual(f.fire("PostToolUse",{cwd:f.home}),{});
});

test("invalid agent settings and mixed CLI modes leave settings untouched", t => {
  const f = agentFixture(t, "claude");
  for (const value of ["{", '{"hooks":[]}', '{"hooks":{"Stop":false}}','{"disableAllHooks":true}']) {
    fs.writeFileSync(f.config,value);
    f.manage("install",2);
    assert.equal(fs.readFileSync(f.config,"utf8"),value);
  }
  f.lint(2,"agent","install","--mode","claude","--staged");
  f.lint(2,"agent","install","--mode","unknown");
  f.lint(2,"--mode","codex");
});

test("session data stays outside source and excludes code, keys and tool responses", t => {
  const f = agentFixture(t, "codex");
  f.manage("install");
  f.write(".env.example","MA_KHACH_HANG=PRIVATE_VALUE");
  f.fire("PreToolUse",{tool_input:{command:"PRIVATE_COMMAND"}});
  const directory = path.join(f.home,".workflow-bundle","lint-sessions");
  const [file] = fs.readdirSync(directory);
  assert.match(file,/^[a-f0-9]{64}\.json$/);
  assert.doesNotMatch(fs.readFileSync(path.join(directory,file),"utf8"),/MA_KHACH_HANG|PRIVATE|\.env/);
  f.write("new.ts","const getDonHangById = () => 0;");
  f.fire("PostToolUse",{tool_response:"PRIVATE_RESPONSE"});
  assert.equal(f.fire("Stop").decision,"block");
  assert.equal(f.fire("Stop").decision,undefined);
  assert.deepEqual(fs.readdirSync(directory),[]);
});

test("custom home ignores unrelated metadata and refuses malformed, moved or duplicate commands", t => {
  const f = agentFixture(t, "codex");
  const home = f.env.CODEX_HOME = path.join(f.home, "custom");
  fs.mkdirSync(home);
  const file = path.join(home, "hooks.json");
  const other = { hooks: { Stop: [{hooks:[{type:"command",command:"echo ok",statusMessage:"identifier-agent.js"}]}] } };
  fs.writeFileSync(file, JSON.stringify(other));
  assert.equal(f.manage("install").file, file);
  const bytes = fs.readFileSync(file, "utf8");
  const original = fs.statSync(file);
  f.manage("status");
  assert.equal(fs.statSync(file).ino, original.ino);
  assert.equal(fs.readFileSync(file, "utf8"), bytes);
  const group = JSON.parse(bytes).hooks.Stop[1];
  f.manage("remove");
  f.manage("remove");
  assert.deepEqual(JSON.parse(fs.readFileSync(file)), other);
  for (const entries of [[null], [{hooks:42}], [group,group],
    [{hooks:[{type:"command",command:'node "/pilot/identifier-agent.js" codex'}]}]]) {
    const value = JSON.stringify({hooks:{Stop:entries}});
    fs.writeFileSync(file,value);
    for (const action of ["install","remove","status"]) f.manage(action,2);
    assert.equal(fs.readFileSync(file,"utf8"),value);
  }
  assert.equal(fs.existsSync(f.config),false);
  fs.unlinkSync(file);
  fs.symlinkSync(f.config, file);
  f.manage("install",2);
  assert.equal(fs.existsSync(f.config),false);
  f.lint(2,"agent","install","--mode","claude","--mode","codex");
});

test("refuse a concurrent settings edit before replacing the file", t => {
  const f = agentFixture(t,"claude");
  fs.writeFileSync(f.config,"{}");
  const script = `
    const fs = require("node:fs");
    const write = fs.writeFileSync;
    fs.writeFileSync = (file,...args) => {
      write(file,...args);
      if (file.endsWith(".tmp")) write(process.argv[1], '{"edited":true}');
    };
    require(process.argv[2]).manage("claude","install");`;
  const result = f.run(process.execPath,["-e",script,f.config,path.join(pkg,"scripts/identifier-agent-config.js")]);
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/changed during update/);
  assert.deepEqual(f.read(),{edited:true});
  assert.deepEqual(fs.readdirSync(path.dirname(f.config)),["settings.json"]);
});

test("preexisting parse errors remain visible without blocking and failed Stop clears the baseline", t => {
  const f = agentFixture(t,"codex");
  f.manage("install");
  f.write("broken.ts","const PRIVATE_VALUE = ");
  f.fire("PreToolUse");
  const post = JSON.stringify(f.fire("PostToolUse"));
  assert.match(post,/broken\.ts/);
  assert.doesNotMatch(post,/PRIVATE_VALUE/);
  assert.match(f.fire("Stop").systemMessage,/broken\.ts/);
  f.fire("PreToolUse");
  f.write(".wfc-lint.json","{");
  assert.match(f.fire("Stop").systemMessage,/wfc lint/);
  assert.deepEqual(fs.readdirSync(path.join(f.home,".workflow-bundle","lint-sessions")),[]);
});

test("refuse duplicate JSON keys, unsafe parent links and non-roundtripping settings", t => {
  const f = agentFixture(t,"claude");
  for (const text of ['{"hooks":{"Stop":[],"\\u0053top":[]}}','{"id":9007199254740993}', '{"hooks":{"Stop":[{"hooks":[{}]}]}}']) {
    fs.writeFileSync(f.config,text);
    f.manage("install",2);
    assert.equal(fs.readFileSync(f.config,"utf8"),text);
  }
  const alias = path.join(f.home,"alias");
  fs.symlinkSync(path.dirname(f.config),alias,"dir");
  f.env.CLAUDE_CONFIG_DIR = path.join(alias,"nested");
  f.manage("install",2);
  assert.equal(fs.existsSync(f.env.CLAUDE_CONFIG_DIR),false);
});

test("stale sessions expire and an initial empty repository stays pinned after commit", t => {
  const f = agentFixture(t,"codex");
  f.manage("install");
  f.fire("PreToolUse");
  const dir = path.join(f.home,".workflow-bundle","lint-sessions");
  const file = path.join(dir,fs.readdirSync(dir)[0]);
  fs.utimesSync(file,0,0);
  assert.match(f.fire("PostToolUse").systemMessage,/wfc lint/);
  assert.equal(fs.existsSync(file),false);
  f.fire("PreToolUse");
  f.write("order.ts","const orderId = 0;");
  f.git("add","order.ts");
  f.git("commit","-qm","first");
  assert.equal(JSON.parse(fs.readFileSync(file)).base,null);
  f.write("broken.ts","const =");
  assert.match(f.fire("Stop").systemMessage,/broken\.ts/);
  assert.equal(fs.existsSync(file),false);
});
