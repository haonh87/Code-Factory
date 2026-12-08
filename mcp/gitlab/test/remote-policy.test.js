import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import cp from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { inspectRepository, parseGitLabRemote, pullCurrentBranch, pushCurrentBranch } from "../src/core.js";

const HOST = "allowed.invalid";
const GOOD = `https://${HOST}/team/repo.git`;
const BAD = "https://denied.invalid/team/repo.git";
const SSH = `git@${HOST}:team/repo.git`;
const realSpawn = cp.spawn;
function reply(stdout = "", code = 0, stderr = "") {
  const child = new EventEmitter();
  child.stdout = new PassThrough(); child.stderr = new PassThrough();
  process.nextTick(() => { child.stdout.end(stdout); child.stderr.end(stderr); child.emit("close", code); });
  return child;
}
function fixture(t, options = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sec005 git có ")));
  const oldRoot = process.env.GITLAB_ALLOWED_ROOT, oldHost = process.env.GITLAB_HOST;
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: root,
    GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull,
    GIT_ALLOW_PROTOCOL: "file", GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_COUNT: "2", GIT_CONFIG_KEY_0: "core.hooksPath", GIT_CONFIG_VALUE_0: os.devNull,
    GIT_CONFIG_KEY_1: "credential.helper", GIT_CONFIG_VALUE_1: "",
  };
  const git = (...args) => {
    const result = cp.spawnSync("git", ["-C", root, ...args], { env, encoding: "utf8", timeout: 10000 });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  t.after(() => {
    cp.spawn = realSpawn; syncBuiltinESMExports();
    if (oldRoot === undefined) delete process.env.GITLAB_ALLOWED_ROOT; else process.env.GITLAB_ALLOWED_ROOT = oldRoot;
    if (oldHost === undefined) delete process.env.GITLAB_HOST; else process.env.GITLAB_HOST = oldHost;
    fs.rmSync(root, { recursive: true, force: true });
  });
  git("init", "--initial-branch", "main");
  git("config", "user.name", "Isolated SEC005 Test");
  git("config", "user.email", "sec005@example.invalid");
  git("commit", "--allow-empty", "-m", "fixture");
  const remote = options.remote ?? "origin";
  for (const url of options.fetch ?? [GOOD]) git("config", "--add", `remote.${remote}.url`, url);
  for (const url of options.push ?? []) git("config", "--add", `remote.${remote}.pushurl`, url);
  for (const [key, value] of options.config ?? []) git("config", "--add", key, value);
  if (!options.noUpstream) {
    git("config", "branch.main.remote", remote);
    git("config", "branch.main.merge", "refs/heads/main");
  }
  if (options.dirty) fs.writeFileSync(path.join(root, "dirty.txt"), "fixture");
  process.env.GITLAB_ALLOWED_ROOT = root; process.env.GITLAB_HOST = HOST;
  const transfers = [], queries = [];
  cp.spawn = (command, args, spawnOptions = {}) => {
    assert.equal(command, "git");
    assert.equal(args[0], "-C"); assert.equal(args[1], root);
    const operation = args[4];
    queries.push([...args]);
    if (["pull", "push"].includes(operation)) {
      transfers.push({ args: args.slice(4), options: spawnOptions });
      return reply(options.transferOutput ?? "synthetic transfer", options.transferCode ?? 0, options.transferError ?? "");
    }
    if (options.resolveFailure && operation === "remote" && args[5] === "get-url") return reply("", 2, "synthetic resolution failure");
    // Only read-only Git invocations may reach the native process. Transfers above
    // are always synthetic; file-only protocol is a second guard, not the interceptor.
    assert.ok(["rev-parse", "status", "remote", "config", "branch"].includes(operation));
    return realSpawn(command, args, { ...spawnOptions, env, timeout: 10000 });
  };
  syncBuiltinESMExports();
  return { root, transfers, queries, git };
}

for (const [name, operation, options] of [
  ["pull cannot borrow push authorization", "pull", { fetch: [BAD], push: [SSH] }],
  ["push cannot borrow fetch authorization", "push", { fetch: [GOOD], push: [BAD] }],
  ["earlier denied push is not overwritten", "push", { push: [BAD, SSH] }],
  ["later denied push rejects whole operation", "push", { push: [SSH, BAD] }],
  ["fallback includes every remote URL", "push", { fetch: [BAD, GOOD] }],
  ["fallback checks later remote URL", "push", { fetch: [GOOD, BAD] }],
  ["pushInsteadOf rewrite changes authority", "push", { config: [[`url.https://denied.invalid/.pushInsteadOf`, `https://${HOST}/`]] }],
  ["insteadOf fetch rewrite cannot borrow push", "pull", { push: [SSH], config: [[`url.https://denied.invalid/.insteadOf`, `https://${HOST}/`]] }],
  ["failed URL resolution rejects", "push", { resolveFailure: true }],
  ["local fetch cannot borrow allowed push", "pull", { fetch: ["/tmp/local-only.git"], push: [SSH] }],
  ["leading whitespace is not silently trimmed", "pull", { fetch: [" " + GOOD] }],
  ["newline inside one push URL is not a second target", "push", { push: [GOOD + "\n" + GOOD] }],
  ["rewrite base whitespace is not silently trimmed", "push", { config: [[`url. https://${HOST}/.pushInsteadOf`, `https://${HOST}/`]] }],
]) {
  test(name, async t => {
    const f = fixture(t, options);
    await assert.rejects(() => operation === "pull" ? pullCurrentBranch(f.root) : pushCurrentBranch(f.root), /host|endpoint|resolve|transport/i);
    assert.equal(f.transfers.length, 0);
  });
}
test("dry run rejects mixed push targets before transfer", async t => {
  const f = fixture(t, { push: [BAD, SSH] });
  await assert.rejects(() => pushCurrentBranch(f.root, { dryRun: true }));
  assert.equal(f.transfers.length, 0);
});
for (const [name, operation, options, expectedUrls] of [
  ["pull uses first fetch only", "pull", { fetch: [GOOD, BAD], push: [BAD] }, [GOOD]],
  ["push ignores disallowed opposite direction", "push", { fetch: [BAD], push: [SSH] }, [SSH]],
  ["push accepts every allowed explicit URL", "push", { push: [GOOD, SSH] }, [GOOD, SSH]],
  ["push uses remote URL fallback", "push", {}, [GOOD]],
  ["explicit pushurl ignores pushInsteadOf", "push", { push: [SSH], config: [[`url.https://denied.invalid/.pushInsteadOf`, `https://${HOST}/`]] }, [SSH]],
  ["insteadOf resolves alias before validation", "pull", { fetch: ["alias:team/repo.git"], config: [[`url.https://${HOST}/.insteadOf`, "alias:"]] }, [GOOD]],
]) {
  test(name, async t => {
    const f = fixture(t, options);
    const result = operation === "pull" ? await pullCurrentBranch(f.root) : await pushCurrentBranch(f.root, { dryRun: true });
    assert.equal(f.transfers.length, 1);
    const transfer = f.transfers[0];
    assert.deepEqual(transfer.args, operation === "pull" ? ["pull", "--ff-only", "--", "origin", "main"] : ["push", "--dry-run", "--", "origin", "HEAD:main"]);
    assert.equal(transfer.options.env.GIT_TERMINAL_PROMPT, "0");
    assert.equal(result.gitLabRemote.selectedDirection, operation === "pull" ? "fetch" : "push");
    assert.deepEqual(result.gitLabRemote.effectiveUrls, expectedUrls);
    assert.equal(result.gitLabRemote.hostMatchesExpected, true);
  });
}
test("inspection reports both directions without authorizing from either alone", async t => {
  const f = fixture(t, { fetch: [GOOD], push: [BAD, SSH] });
  const result = await inspectRepository(f.root);
  assert.equal(result.gitLabRemote.hostMatchesExpected, false);
  assert.equal(result.gitLabRemote.directions.fetch.hostMatchesExpected, true);
  assert.equal(result.gitLabRemote.directions.push.hostMatchesExpected, false);
  assert.deepEqual(result.gitLabRemote.directions.push.effectiveUrls, [BAD, SSH]);
  assert.equal(f.transfers.length, 0);
});
test("inspection can report failed endpoint resolution without transfer", async t => {
  const f = fixture(t, { resolveFailure: true });
  const result = await inspectRepository(f.root);
  assert.equal(result.gitLabRemote.hostMatchesExpected, false);
  assert.equal(result.gitLabRemote.directions.fetch.resolved, false);
  assert.equal(f.transfers.length, 0);
});
test("option-like remote is passed after argument delimiter", async t => {
  const f = fixture(t, { remote: "-option" });
  await pushCurrentBranch(f.root);
  assert.deepEqual(f.transfers[0].args, ["push", "--", "-option", "HEAD:main"]);
});
for (const operation of ["pull", "push"]) test(`${operation} rejects missing upstream`, async t => {
  const f = fixture(t, { noUpstream: true });
  await assert.rejects(() => operation === "pull" ? pullCurrentBranch(f.root) : pushCurrentBranch(f.root), /upstream/i);
  assert.equal(f.transfers.length, 0);
});
test("dirty pull remains rejected", async t => {
  const f = fixture(t, { dirty: true });
  await assert.rejects(() => pullCurrentBranch(f.root), /clean/i);
  assert.equal(f.transfers.length, 0);
});
test("ff-only failure retains actionable branch error", async t => {
  const f = fixture(t, { transferCode: 128, transferError: "Not possible to fast-forward" });
  await assert.rejects(() => pullCurrentBranch(f.root), /fast-forward.*main/i);
  assert.equal(f.transfers.length, 1);
});
test("push auth context names push without appending opposite credential URL", async t => {
  const f = fixture(t, { fetch: [`https://user:PRIVATE_SECRET@${HOST}/fetch.git`], push: [SSH], transferCode: 128, transferError: "Permission denied" });
  await assert.rejects(() => pushCurrentBranch(f.root), error => {
    assert.match(error.message, /push/i); assert.match(error.message, /authentication|reachability/i);
    assert.doesNotMatch(error.message, /PRIVATE_SECRET|fetch\.git/);
    return true;
  });
});
test("URL parser accepts exact HTTPS and SSH hosts", () => {
  for (const url of [GOOD, SSH, `ssh://git@${HOST}:2222/team/repo.git`, `${HOST}:team/repo.git`, `https://user:password@${HOST}:443/team/repo.git`, `https://${HOST.toUpperCase()}/team/repo.git`]) {
    assert.equal(parseGitLabRemote(url, HOST).hostMatchesExpected, true, url);
  }
});
test("URL parser rejects ambiguous or unsupported transports and host aliases", () => {
  for (const url of [`ftp://user@${HOST}:21/repo`, `file://${HOST}/repo`, `ext::ssh ${HOST} repo`, `http://${HOST}/repo`, `git://${HOST}/repo`, `https://${HOST}.evil/repo`, `https://${HOST}\n/repo`, ` https://${HOST}/repo`, `ssh://${HOST}`, `https://${HOST}\\@denied.invalid/repo`, `ssh://git@${HOST}:/repo`, "https://%61llowed.invalid/repo", "", "not-a-url"]) {
    assert.equal(Boolean(parseGitLabRemote(url, HOST)?.hostMatchesExpected), false, JSON.stringify(url));
  }
});
