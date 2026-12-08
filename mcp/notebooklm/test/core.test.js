import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir, homedir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import * as core from "../src/core.js";

export function identity(bytes = Buffer.from("synthetic wheel")) {
  return { version: "1.0", filename: "fixture-1.0-py3-none-any.whl", sha256: createHash("sha256").update(bytes).digest("hex"), url: "https://files.pythonhosted.org/fixture.whl" };
}

test("uvx selection keeps override and fallback", () => {
  assert.equal(core.resolveUvxBin({ NOTEBOOKLM_MCP_UVX_BIN: " /opt/uvx " }), "/opt/uvx");
  assert.equal(core.resolveUvxBin({}), "uvx");
});
test("runtime uses local wheel offline and preserves passthrough boundaries", () => {
  const args = ["--help", "two words", "$(not-a-shell)"];
  assert.deepEqual(core.buildNotebookLmArgs(args, "/cache có space/wheel.whl"), [
    "--offline", "--no-config", "--isolated", "--no-python-downloads", "--from", "/cache có space/wheel.whl", "notebooklm-mcp", ...args,
  ]);
});
test("reviewed upstream identity is immutable and digest-specific", () => {
  assert.equal(core.PIN.version, "0.11.5");
  assert.equal(core.PIN.sha256, "9d541cf718ef402cee7ff0e169294090bf5ae1d778163aeda913341e756444c9");
  assert.equal(new URL(core.PIN.url).hostname, "files.pythonhosted.org");
  assert.ok(core.PIN.url.endsWith("/" + core.PIN.filename));
  assert.ok(Object.isFrozen(core.PIN));
  assert.equal(core.resolveWheelPath({}), path.join(homedir(), ".cache/code-factory/notebooklm", core.PIN.version, core.PIN.sha256, core.PIN.filename));
  const spec = core.buildLaunchSpec({ NOTEBOOKLM_MCP_UVX_BIN: "/custom uvx", NOTEBOOKLM_MCP_CACHE_DIR: "/cache" }, ["--help"]);
  assert.equal(spec.command, "/custom uvx");
  assert.equal(spec.args[5], path.join("/cache", core.PIN.version, core.PIN.sha256, core.PIN.filename));
});
test("missing-tool guidance has no unversioned installation path", () => {
  const message = core.buildMissingUvxMessage("uvx");
  assert.match(message, /Install uv\/uvx first/i);
  assert.match(message, /NOTEBOOKLM_MCP_UVX_BIN/);
  assert.doesNotMatch(message, /uv tool install notebooklm-mcp-cli/);
  assert.match(message, /provision\.js/);
});
test("wheel verification rejects absent, altered, symlink and directory artifacts", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "sec003 bytes "));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = path.join(root, "wheel.whl"); const bytes = Buffer.from("synthetic wheel"); const pin = identity(bytes);
  await assert.rejects(core.verifyWheel(file, pin), /provision\.js/);
  await writeFile(file, bytes); await core.verifyWheel(file, pin);
  await writeFile(file, "corrupt"); await assert.rejects(core.verifyWheel(file, pin), /SHA-256/);
  const link = path.join(root, "link.whl"); await symlink(file, link);
  await assert.rejects(core.verifyWheel(link, pin), /regular|symlink/);
  await mkdir(path.join(root, "dir")); await assert.rejects(core.verifyWheel(path.join(root, "dir"), pin), /regular/);
});

test("operator commands quote literal paths for POSIX and PowerShell", () => {
  const file="C:\\cache có\\it's $value.whl";
  assert.equal(core.formatCommand("uvx",["--from",file,"nlm","login"],"powershell"),"& 'uvx' '--from' 'C:\\cache có\\it''s $value.whl' 'nlm' 'login'");
  assert.equal(core.formatCommand("uvx",["a'b;$x"],"posix"),"'uvx' 'a'\"'\"'b;$x'");
});
