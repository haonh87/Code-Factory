import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { EventEmitter } from "node:events";
import { fileURLToPath } from "node:url";
// Import the entry point with a harmless executable even against the legacy
// module, whose import immediately spawned uvx. Never acquire upstream in tests.
const previousUvx = process.env.NOTEBOOKLM_MCP_UVX_BIN;
process.env.NOTEBOOKLM_MCP_UVX_BIN = process.execPath;
const launcher = await import("../src/index.js");
if (previousUvx === undefined) delete process.env.NOTEBOOKLM_MCP_UVX_BIN;
else process.env.NOTEBOOKLM_MCP_UVX_BIN = previousUvx;
process.exitCode = 0;
import * as core from "../src/core.js";

test("CLI cold cache fails with preparation instruction before launching uvx", async(t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sec003 cold "));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../src/index.js", import.meta.url))], {
    env: { ...process.env, NOTEBOOKLM_MCP_CACHE_DIR: dir, NOTEBOOKLM_MCP_UVX_BIN: process.execPath }, encoding: "utf8", timeout: 5000,
  });
  assert.equal(result.status, 1); assert.match(result.stderr, /provision\.js/); assert.equal(result.stdout, "");
  assert.doesNotMatch(result.stderr, /bad option: --from/);
});

test("verified launch forwards stdio, literal args and child outcomes", async(t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sec003 launch có "));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const bytes=Buffer.from("safe synthetic wheel");
  const artifact={ version:"1.0", filename:"fixture.whl", sha256:createHash("sha256").update(bytes).digest("hex") };
  const env={ NOTEBOOKLM_MCP_CACHE_DIR:dir, NOTEBOOKLM_MCP_UVX_BIN:"custom uvx" };
  const file=core.resolveWheelPath(env,artifact); await mkdir(path.dirname(file),{recursive:true}); await writeFile(file,bytes);
  let calls=0;
  const spawnImpl=(command,args,options)=>{
    calls++; assert.equal(command,"custom uvx"); assert.equal(options.shell,false); assert.equal(options.stdio,"inherit"); assert.equal(options.env,env);
    assert.deepEqual(args.slice(-2),["--x","literal ; $x"]); assert.equal(args[0],"--offline");
    const child=new EventEmitter(); queueMicrotask(()=>child.emit("close",17,null)); return child;
  };
  assert.equal(await launcher.launchUpstreamServer({env,args:["--x","literal ; $x"],artifact,spawnImpl}),17);
  assert.equal(calls,1);
  for(const event of ["error","signal"]){
    const spawnImpl=()=>{const child=new EventEmitter();queueMicrotask(()=>event==="error"?child.emit("error",Object.assign(new Error("missing"),{code:"ENOENT"})):child.emit("close",null,"SIGTERM"));return child;};
    await assert.rejects(launcher.launchUpstreamServer({env,artifact,spawnImpl}),event==="error"?/Install uv\/uvx/:/SIGTERM/);
  }
  await writeFile(file,"changed");
  await assert.rejects(launcher.launchUpstreamServer({env,artifact,spawnImpl}),/SHA-256/); assert.equal(calls,1);
});
