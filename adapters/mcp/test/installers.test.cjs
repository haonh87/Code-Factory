const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repo = path.resolve(__dirname, '../../..');
const servers = ['github-push', 'gitlab', 'notebooklm', 'session-search'];
const envKey = { 'github-push': 'GITHUB_PUSH_ALLOWED_ROOT', gitlab: 'GITLAB_ALLOWED_ROOT', notebooklm: 'NOTEBOOKLM_MCP_UVX_BIN', 'session-search': 'SESSION_SEARCH_ALLOWED_ROOT' };
const hasPwsh = !spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).error;
function fixture(t, name = 'repo') {
  // Windows TEMP can use an 8.3 alias; PowerShell resolves existing paths to
  // their long spelling. Build all literal expectations from the same root.
  const root = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'sec004 có ')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = path.join(root, name), home = path.join(root, 'config'), bin = path.join(root, 'bin');
  for (const p of [source, home, bin]) fs.mkdirSync(p);
  for (const server of servers) {
    const target = path.join(source, 'mcp', server);
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, 'package.json'), '{}');
    fs.copyFileSync(path.join(repo, 'mcp', server, 'codex-config.toml.template'), path.join(target, 'codex-config.toml.template'));
  }
  for (const command of ['npm', 'cass', 'uvx']) {
    fs.writeFileSync(path.join(bin, command), '#!/bin/sh\nexit 0\n', { mode: 0o700 });
    fs.writeFileSync(path.join(bin, command + '.cmd'), '@exit /b 0\r\n');
  }
  return { root, source, home, bin, config: path.join(home, 'config.toml') };
}
function install(f, server, value, shell = 'bash', host, sessionsRoot) {
  const ps = shell === 'pwsh';
  const file = path.join(repo, 'adapters/mcp', `install-${server}.${ps ? 'ps1' : 'sh'}`);
  const args = ps ? ['-NoProfile', '-File', file, '-RepoRoot', f.source, '-CodexHome', f.home] : [file, '--repo-root', f.source, '--codex-home', f.home];
  args.push(server === 'notebooklm' ? (ps ? '-UvxBin' : '--uvx-bin') : (ps ? '-AllowedRoot' : '--allowed-root'), value);
  if (host !== undefined) args.push(ps ? '-GitLabHost' : '--gitlab-host', host);
  return spawnSync(shell, args, { encoding: 'utf8', timeout: 15000, env: { ...process.env, SESSION_SEARCH_SESSIONS_ROOT: sessionsRoot, PATH: f.bin + path.delimiter + process.env.PATH } });
}
function parsed(f) {
  const r = spawnSync('python3', ['-c', 'import json,sys,tomllib; print(json.dumps(tomllib.load(open(sys.argv[1],"rb"))))', f.config], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
for (const shell of ['bash', 'pwsh']) for (const server of servers) {
  const skip = shell === 'pwsh' && !hasPwsh ? 'pwsh absent; native Windows evidence is not claimed' : false;
  test(`${shell}/${server}: literal data, unrelated bytes and idempotence`, { skip }, t => {
    const f = fixture(t);
    // POSIX permits every adversarial character here. Windows fixtures use a legal filename
    // and exercise the richer string cases directly through the shared updater suite.
    const value = path.join(f.root, process.platform === 'win32' ? 'dữ liệu space' : 'dữ liệu " C:\\new\\root\n[unexpected]\nflag = "yes"\t');
    if (server === 'notebooklm') fs.writeFileSync(value, '#!/bin/sh\nexit 0\n', { mode: 0o700 });
    else fs.mkdirSync(value);
    const before = '# preserve comment\nmodel = "keep"\n[mcp_servers.other]\ncommand = "untouched"\n';
    fs.writeFileSync(f.config, before + `[mcp_servers.${server}]\ncommand = "old"\n`);
    const r = install(f, server, value, shell);
    assert.equal(r.status, 0, r.stderr);
    const data = parsed(f);
    assert.equal(data.mcp_servers[server].env[envKey[server]], value);
    if (server === 'session-search') assert.equal(data.mcp_servers[server].env.SESSION_SEARCH_SESSIONS_ROOT, path.join(f.home, 'sessions'));
    assert.deepEqual(Object.keys(data).sort(), ['mcp_servers', 'model']);
    assert.equal(data.mcp_servers.other.command, 'untouched');
    const once = fs.readFileSync(f.config);
    assert.ok(once.toString().startsWith(before));
    assert.equal(install(f, server, value, shell).status, 0);
    assert.deepEqual(fs.readFileSync(f.config), once);
  });
  test(`${shell}/${server}: invalid original remains byte-identical`, { skip }, t => {
    const f = fixture(t), value = server === 'notebooklm' ? path.join(f.bin, 'uvx') : f.root;
    const before = Buffer.from('model = "private fixture"\nbroken = [\n');
    fs.writeFileSync(f.config, before);
    const r = install(f, server, value, shell);
    assert.notEqual(r.status, 0);
    assert.deepEqual(fs.readFileSync(f.config), before);
    assert.doesNotMatch(r.stderr, /private fixture/);
    assert.deepEqual(fs.readdirSync(f.home), ['config.toml']);
  });
}
for (const shell of ['bash', 'pwsh']) test(`${shell}/session-search: explicit transcript root remains separate literal data`, { skip: shell === 'pwsh' && !hasPwsh }, t => {
  const f = fixture(t);
  const sessions = path.join(f.root, process.platform === 'win32' ? 'sessions có spaces' : 'sessions " C:\\new\n[injected]\nx="yes"');
  const result = install(f, 'session-search', f.source, shell, undefined, sessions);
  assert.equal(result.status, 0, result.stderr);
  const data = parsed(f);
  assert.equal(data.mcp_servers['session-search'].env.SESSION_SEARCH_SESSIONS_ROOT, sessions);
  assert.equal(data.mcp_servers['session-search'].env.SESSION_SEARCH_ALLOWED_ROOT, f.source);
  assert.deepEqual(Object.keys(data), ['mcp_servers']);
});
for (const shell of ['bash', 'pwsh']) for (const server of servers) test(`${shell}/${server}: repository path`, { skip: shell === 'pwsh' && !hasPwsh }, t => {
  const f = fixture(t, process.platform === 'win32' ? 'repo có spaces' : 'repo " quote');
  const r = install(f, server, server === 'notebooklm' ? path.join(f.bin, 'uvx') : f.root, shell);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(parsed(f).mcp_servers[server].cwd, path.join(f.source, 'mcp', server));
});
for (const shell of ['bash', 'pwsh']) test(`${shell}/gitlab: arbitrary host string stays literal`, { skip: shell === 'pwsh' && !hasPwsh }, t => {
  const f = fixture(t), host = 'host" }\n[injected]\nx="yes"\n# C:\\new\tTiếng Việt';
  const r = install(f, 'gitlab', f.root, shell, host);
  assert.equal(r.status, 0, r.stderr);
  const data = parsed(f);
  assert.equal(data.mcp_servers.gitlab.env.GITLAB_HOST, host);
  assert.deepEqual(Object.keys(data), ['mcp_servers']);
});
test('PowerShell restores caller environment on success and failure', { skip: !hasPwsh }, t => {
  const f = fixture(t);
  const command = `
    $env:CF_MCP_INSTALL_SERVER_NAME = 'caller-value'
    [Environment]::SetEnvironmentVariable('CF_MCP_INSTALL_CONFIG_PATH', $null, 'Process')
    try { & $env:SEC004_SCRIPT -RepoRoot $env:SEC004_REPO -CodexHome $env:SEC004_CONFIG -AllowedRoot $env:SEC004_ROOT } catch { }
    if ($env:CF_MCP_INSTALL_SERVER_NAME -ne 'caller-value') { exit 81 }
    if ([Environment]::GetEnvironmentVariable('CF_MCP_INSTALL_CONFIG_PATH', 'Process')) { exit 82 }
    exit 0
  `;
  for (const input of ['model="keep"\n', 'broken=[\n']) {
    fs.writeFileSync(f.config, input);
    const result = spawnSync('pwsh', ['-NoProfile', '-Command', command], { encoding: 'utf8', timeout: 15000, env: {
      ...process.env, PATH: f.bin + path.delimiter + process.env.PATH,
      SEC004_SCRIPT: path.join(repo, 'adapters/mcp/install-gitlab.ps1'), SEC004_REPO: f.source,
      SEC004_CONFIG: f.home, SEC004_ROOT: f.root,
    } });
    assert.equal(result.status, 0, result.stderr);
  }
});
