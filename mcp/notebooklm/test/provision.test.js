import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { EventEmitter } from "node:events";
import { resolveWheelPath, verifyWheel } from "../src/core.js";
import { downloadWheel, provision } from "../src/provision.js";

const url="https://files.pythonhosted.org/fixture.whl";
const bytes=Buffer.from("reviewed synthetic wheel");
const artifact={version:"1.0",filename:"fixture.whl",url,sha256:createHash("sha256").update(bytes).digest("hex")};
async function setup(t){
  const root=await mkdtemp(path.join(tmpdir(),"sec003 provision có "));
  t.after(()=>rm(root,{recursive:true,force:true}));
  return {env:{NOTEBOOKLM_MCP_CACHE_DIR:root,NOTEBOOKLM_MCP_UVX_BIN:"fake uvx"},root};
}

test("download accepts bounded HTTPS bytes and same-host redirect",async()=>{
  let count=0;
  const result=await downloadWheel(url,{fetchImpl:async(target,options)=>{
    assert.equal(options.redirect,"manual"); assert.equal(new URL(target).hostname,"files.pythonhosted.org");
    return ++count===1?new Response(null,{status:302,headers:{location:"/redirect.whl"}}):new Response(bytes);
  }});
  assert.deepEqual(result,bytes); assert.equal(count,2);
});

test("download rejects HTTP errors, untrusted redirects, overflow and interrupted body",async()=>{
  for(const response of [
    ()=>new Response("no",{status:404}),
    ()=>new Response(null,{status:302,headers:{location:"https://evil.example/file"}}),
    ()=>new Response(null,{status:302,headers:{location:"http://files.pythonhosted.org/file"}}),
    ()=>new Response(null,{status:302,headers:{location:"https://user:pass@files.pythonhosted.org/file"}}),
    ()=>new Response(null,{status:302,headers:{location:"https://files.pythonhosted.org:444/file"}}),
    ()=>new Response(new Uint8Array(65)),
    ()=>new Response(new ReadableStream({start(controller){controller.error(new Error("interrupted"));}})),
  ]) await assert.rejects(downloadWheel(url,{fetchImpl:async()=>response(),maxBytes:64}));
  let calls=0;
  await assert.rejects(downloadWheel(url,{fetchImpl:async()=>{calls++;return new Response(null,{status:302,headers:{location:"/again"}});}}),/redirect/i);
  assert.equal(calls,4);
  await assert.rejects(downloadWheel("http://files.pythonhosted.org/a",{fetchImpl:()=>{throw new Error("must not fetch");}}),/HTTPS/);
});

test("download deadline includes reading the body",async()=>{
  // Keep the test process alive while AbortSignal.timeout uses its unref timer.
  const timer=setInterval(()=>{},1000);
  try {
    await assert.rejects(downloadWheel(url,{timeoutMs:20,fetchImpl:async(_url,{signal})=>new Response(new ReadableStream({start(controller){signal.addEventListener("abort",()=>controller.error(signal.reason),{once:true});}}))}),/timeout|aborted/i);
  } finally { clearInterval(timer); }
});

test("provision checks bytes before spawn, publishes atomically and uses the shared local wheel",async(t)=>{
  const {env}=await setup(t); const file=resolveWheelPath(env,artifact);let calls=0; const logs=[];
  const spawnImpl=(command,args,options)=>{
    calls++;assert.equal(command,"fake uvx");assert.equal(options.shell,false);assert.equal(options.env,env);
    assert.deepEqual(args,["--no-config","--isolated","--no-python-downloads","--from",file,"notebooklm-mcp","--help"]);
    const child=new EventEmitter();queueMicrotask(()=>child.emit("close",0,null));return child;
  };
  assert.equal(await provision({env,artifact,download:async()=>bytes,spawnImpl,log:text=>logs.push(text)}),0);
  await verifyWheel(file,artifact);assert.equal(calls,1);assert.deepEqual(await readdir(path.dirname(file)),[artifact.filename]);
  assert.match(logs.join("\n"),/nlm.*login/);assert.ok(logs.join("\n").includes(file));
});

test("hash mismatch and acquisition failure preserve an existing artifact and never spawn",async(t)=>{
  const {env}=await setup(t);const file=resolveWheelPath(env,artifact);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,bytes);
  let calls=0;
  for(const download of [async()=>Buffer.from("wrong"),async()=>{throw new Error("HTTP failed");},async()=>{throw new Error("interrupted");}]){
    await assert.rejects(provision({env,artifact,download,spawnImpl:()=>{calls++;},log:()=>{}}));
    assert.deepEqual(await readFile(file),bytes);assert.deepEqual(await readdir(path.dirname(file)),[artifact.filename]);
  }
  assert.equal(calls,0);
});

test("dependency preparation failure propagates code without success/login guidance",async(t)=>{
  const {env}=await setup(t);const logs=[];
  const spawnImpl=()=>{const child=new EventEmitter();queueMicrotask(()=>child.emit("close",23,null));return child;};
  assert.equal(await provision({env,artifact,download:async()=>bytes,spawnImpl,log:s=>logs.push(s)}),23);
  assert.doesNotMatch(logs.join("\n"),/nlm.*login/);
});

test("real uv: prepare, launch offline, evict cache, fail closed, then recover",async(t)=>{
  const {spawnSync,spawn}=await import("node:child_process");
  const {launchUpstreamServer}=await import("../src/index.js");
  const probe=spawnSync("uvx",["--version"],{encoding:"utf8"});
  const pythonProbe=spawnSync("python3",["-c","import sys; print(sys.executable)"],{encoding:"utf8"});
  if(probe.status!==0 || pythonProbe.status!==0){t.skip("real uv/Python unavailable; integration evidence required before approval");return;}
  const {root}=await setup(t);const source=path.join(root,"source");
  await mkdir(source);
  const generate=String.raw`
import sys, pathlib, zipfile
root=pathlib.Path(sys.argv[1])
for name,dependency,code in [
 ('sec003_dep','','VALUE = "synthetic-dependency"\n'),
 ('sec003_main','Requires-Dist: sec003-dep==1.0\n','import sec003_dep\ndef main():\n print("SEC003_SYNTHETIC_OK", sec003_dep.VALUE)\n')]:
 info=name+'-1.0.dist-info'
 files={name+'.py':code,info+'/METADATA':'Metadata-Version: 2.1\nName: '+name+'\nVersion: 1.0\n'+dependency,
        info+'/WHEEL':'Wheel-Version: 1.0\nGenerator: sec003-test\nRoot-Is-Purelib: true\nTag: py3-none-any\n'}
 if name=='sec003_main': files[info+'/entry_points.txt']='[console_scripts]\nnotebooklm-mcp = sec003_main:main\n'
 files[info+'/RECORD']=''.join(p+',,\n' for p in [*files,info+'/RECORD'])
 with zipfile.ZipFile(root/(name+'-1.0-py3-none-any.whl'),'w') as z:
  for file,data in files.items(): z.writestr(file,data)
`;
  const generated=spawnSync(pythonProbe.stdout.trim(),["-c",generate,source],{encoding:"utf8"});assert.equal(generated.status,0,generated.stderr);
  const filename="sec003_main-1.0-py3-none-any.whl",wheel=await readFile(path.join(source,filename));
  const pin={version:"1.0",filename,url,sha256:createHash("sha256").update(wheel).digest("hex")};
  const env={PATH:process.env.PATH,UV_CACHE_DIR:path.join(root,"uv"),UV_TOOL_DIR:path.join(root,"tools"),UV_PYTHON:pythonProbe.stdout.trim(),UV_PYTHON_DOWNLOADS:"never",NOTEBOOKLM_MCP_CACHE_DIR:path.join(root,"wheels")};
  const {createServer}=await import("node:http");
  const depBytes=await readFile(path.join(source,"sec003_dep-1.0-py3-none-any.whl"));
  let requests=0;
  const server=createServer((request,response)=>{
    requests++;
    if(request.url==="/simple/sec003-dep/"){
      response.setHeader("Content-Type","text/html");
      response.end('<a href="/files/sec003_dep-1.0-py3-none-any.whl">sec003_dep-1.0-py3-none-any.whl</a>');
    } else if(request.url==="/files/sec003_dep-1.0-py3-none-any.whl") response.end(depBytes);
    else {response.statusCode=404;response.end();}
  });
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
  const index=`http://127.0.0.1:${server.address().port}/simple/`;
  let output="";
  const spawnImpl=(command,args,options)=>{
    // Fixture packages are available exclusively on this temporary loopback index.
    const argv=["--default-index",index,...args];
    const denied=process.env.SEC003_DENY_RUNTIME_NETWORK==="1" && args.includes("--offline");
    const child=denied
      ? spawn("/usr/bin/sandbox-exec",["-p","(version 1)(allow default)(deny network*)",command,...argv],{...options,stdio:["ignore","pipe","pipe"]})
      : spawn(command,argv,{...options,stdio:["ignore","pipe","pipe"]});
    child.stdout.on("data",chunk=>{output+=chunk;});child.stderr.on("data",chunk=>{output+=chunk;});return child;
  };
  const target=resolveWheelPath(env,pin);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,wheel);
  assert.notEqual(await launchUpstreamServer({env,artifact:pin,spawnImpl}),0,"cold dependency cache must fail");
  assert.match(output,/sec003-dep|sec003_dep/);
  assert.equal(requests,0,"cold offline resolution must not contact the index");
  assert.equal(await provision({env,artifact:pin,download:async()=>wheel,spawnImpl,log:()=>{}}),0,output);
  const preparedRequests=requests;assert.ok(preparedRequests>=2);output="";
  assert.equal(await launchUpstreamServer({env,artifact:pin,spawnImpl}),0,output);assert.match(output,/SEC003_SYNTHETIC_OK/);
  await rm(env.UV_CACHE_DIR,{recursive:true,force:true});output="";
  assert.notEqual(await launchUpstreamServer({env,artifact:pin,spawnImpl}),0,"evicted cache must fail without acquisition");
  assert.equal(requests,preparedRequests,"warm/evicted offline resolution must not contact the index");
  assert.equal(await provision({env,artifact:pin,download:async()=>wheel,spawnImpl,log:()=>{}}),0,output);
  assert.equal(await launchUpstreamServer({env,artifact:pin,spawnImpl}),0,output);
  t.diagnostic(probe.stdout.trim()+"; cold/warm/evicted/reprepared cache verified with local synthetic dependency on temporary loopback index; runtime network deny="+(process.env.SEC003_DENY_RUNTIME_NETWORK==="1")+"");
});
