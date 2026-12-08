import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, access, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const repo=fileURLToPath(new URL("../../../",import.meta.url));
const sh=path.join(repo,"adapters/mcp/install-notebooklm.sh");
const ps=path.join(repo,"adapters/mcp/install-notebooklm.ps1");
async function fixture(t){
  const root=await mkdtemp(path.join(tmpdir(),"sec003 install có "));t.after(()=>rm(root,{recursive:true,force:true}));
  const codex=path.join(root,"config"), fixtureRepo=path.join(root,"repo");
  await mkdir(codex);await cp(path.join(repo,"mcp/notebooklm"),path.join(fixtureRepo,"mcp/notebooklm"),{recursive:true});
  await writeFile(path.join(codex,"config.toml"),'model = "keep"\n[mcp_servers.other]\ncommand = "untouched"\n[mcp_servers.notebooklm]\ncommand = "old"\n');
  const uvx=path.join(root,"fake uvx");await writeFile(uvx,'#!/bin/sh\nprintf called > "$SEC003_MARKER"\nexit 97\n',{mode:0o700});
  return {root,codex,fixtureRepo,uvx,marker:path.join(root,"called")};
}
async function checkConfig(f){
  const config=await readFile(path.join(f.codex,"config.toml"),"utf8");
  assert.match(config,/model = "keep"/);assert.match(config,/command = "untouched"/);assert.doesNotMatch(config,/command = "old"/);
  assert.equal(config.match(/\[mcp_servers\.notebooklm\]/g).length,1);
  await assert.rejects(access(f.marker));
}
test("POSIX installer is config-only, repeatable and prints explicit preparation",async(t)=>{
  const f=await fixture(t);
  for(let i=0;i<2;i++){
    const result=spawnSync("bash",[sh,"--repo-root",f.fixtureRepo,"--codex-home",f.codex,"--uvx-bin",f.uvx],{env:{...process.env,SEC003_MARKER:f.marker},encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/node .*provision\.js/);assert.doesNotMatch(result.stdout,/--from notebooklm-mcp-cli/);
    await checkConfig(f);
  }
});
test("both installer hints and README remove unversioned invocations",async()=>{
  for(const file of [sh,ps,path.join(repo,"mcp/notebooklm/README.md")]){
    const text=await readFile(file,"utf8");assert.doesNotMatch(text,/--from notebooklm-mcp-cli(?:\s|['"`])/);assert.match(text,/provision\.js/);
  }
});
test("PowerShell installer config-only fixture",async(t)=>{
  if(spawnSync("pwsh",["-NoProfile","-Command","exit 0"]).error){t.skip("pwsh unavailable; native Windows validation remains an explicit QC limitation");return;}
  const f=await fixture(t);
  for(let i=0;i<2;i++){
    const result=spawnSync("pwsh",["-NoProfile","-File",ps,"-RepoRoot",f.fixtureRepo,"-CodexHome",f.codex,"-UvxBin",f.uvx],{env:{...process.env,SEC003_MARKER:f.marker},encoding:"utf8"});
    assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/node .*provision\.js/);await checkConfig(f);
  }
});
