#!/usr/bin/env node
'use strict';
// Explicit execution recorder. Validators may read these files but never call captureExecution.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { readTaskContract, validateTaskContract } = require('./validate-workflow-planning');
const { loadProtocolReport } = require('./work-item-protocol-utils');
const { loadTrustedApprovalReceipt, hasApprovedReceipt } = require('./workflow-trusted-approval-utils');
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const inside = (root, target) => { const r=path.relative(root,target);return r===''||(!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r)); };
function boundedPath(root, relative, { directory=false, missing=false }={}) {
  if(typeof relative!=='string'||!relative||relative!==relative.trim()||/[\\\x00-\x1f\x7f*?\[\]{}]/.test(relative)||/^[A-Za-z]:/.test(relative)||path.isAbsolute(relative)||relative.split('/').some(p=>!p||p==='..'||(p==='.'&&!(directory&&relative==='.'))))throw Error('Invalid bounded path: '+relative);
  const physical=fs.realpathSync(root),target=path.resolve(physical,relative);let ancestor=target;
  while(!fs.existsSync(ancestor)){if(fs.lstatSync(ancestor,{throwIfNoEntry:false}))throw Error('Broken symlink path');const parent=path.dirname(ancestor);if(parent===ancestor)throw Error('Missing path root');ancestor=parent;}
  if(!inside(physical,fs.realpathSync(ancestor)))throw Error('Path outside root: '+relative);
  if(ancestor!==target){if(!missing)throw Error('Missing path: '+relative);if(!fs.statSync(ancestor).isDirectory())throw Error('Path parent is not a directory');}
  else if(directory?!fs.statSync(target).isDirectory():!fs.statSync(target).isFile())throw Error('Unexpected path type: '+relative);
  return target;
}
function listField(block,key){
  const lines=block.split(/\r?\n/),index=lines.findIndex(l=>new RegExp('^\\s*'+key+':').test(l));if(index<0)return [];
  const line=lines[index],inline=line.slice(line.indexOf(':')+1).trim();if(inline){const a=JSON.parse(inline);if(!Array.isArray(a))throw Error('Expected array '+key);return a;}
  const indent=line.match(/^ */)[0].length,values=[];
  for(const l of lines.slice(index+1)){if(l.trim()&&l.match(/^ */)[0].length<=indent)break;const m=l.match(/^\s*-\s+(.+)$/);if(m)values.push(scalar(m[1]));}return values;
}
function scalar(value){const v=value.trim();if(v.startsWith('"'))return JSON.parse(v);if(v.startsWith("'"))return v.slice(1,-1).replace(/''/g,"'");return v;}
function readTaskPlan(content,filePath,projectRoot){
  const contract=readTaskContract({content,filePath});
  if(contract){const errors=validateTaskContract({content,filePath,projectRoot});if(errors.length)throw Error(errors.join('\n'));return {tasks:contract.main.task_breakdown,trace:contract.trace};}
  const {getMarkdownSectionContent}=require('./workflow-validator-utils');
  const main=getMarkdownSectionContent(content,'## Main Artifact')||getMarkdownSectionContent(content,'## Artifact Chính');
  const match=main.match(/^(?:task_breakdown|tasks):\s*\n([\s\S]*?)(?=^[^\s#`]|^```|(?![\s\S]))/m);
  if(!match)throw Error('Legacy plan requires tasks with explicit structured verification');
  const blocks=match[1].split(/(?=^  - )/m).filter(s=>s.trim());
  const tasks=blocks.map(block=>{
    const field=key=>{const m=block.match(new RegExp('^\\s*(?:- )?'+key+':\\s*(.+)$','m'));return m?scalar(m[1]):'';};
    return {id:field('id'),kind:field('kind')||'behavior',paths_in_scope:listField(block,'paths_in_scope'),verification:{cwd:field('cwd'),argv:listField(block,'argv'),test_refs:listField(block,'test_refs')}};
  });
  return {tasks,trace:null};
}
function assertArgv(argv){
  if(!Array.isArray(argv)||!argv.length||argv.some(x=>typeof x!=='string'||!x||/[\x00\r\n]/.test(x)||/^(?:&&|\|\||[|;&<>]|>>|<<|\d?>&\d?)$/.test(x)))throw Error('Invalid argv');
  const executable=path.basename(argv[0]).toLowerCase();
  if((/^(?:ba|da|z|k|c|tc|fi)?sh(?:\.exe)?$/.test(executable)&&argv.slice(1).some(x=>/^-[^-]*c/.test(x)))||(/^(?:cmd|command)(?:\.exe|\.com)?$/.test(executable)&&argv.some(x=>/^\/[ck]$/i.test(x)))||(/^(?:pwsh|powershell)(?:\.exe)?$/.test(executable)&&argv.some(x=>/^-(?:c|command|commandwithargs|e|ec|enc|encodedcommand)$/i.test(x))))throw Error('Shell evaluation is not allowed');
}
function snapshotSubjects(root,subjects){return subjects.map(subject=>{
  const target=boundedPath(root,subject.path,{missing:subject.kind==='source'&&subject.allow_absent===true});
  return {path:subject.path,kind:subject.kind,sha256:fs.existsSync(target)?sha256(fs.readFileSync(target)):null};
});}
function authorize(request){
  const projectRoot=path.resolve(request.projectRoot),slug=request.workItemSlug;
  if(typeof slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error('Invalid work item slug');
  const workflowRootBase=path.join(projectRoot,'work-items');
  const loaded=loadProtocolReport({projectRoot,workflowRootBase,workItemSlug:slug}),report=loaded.report;
  if(report.protocol_status!=='ACTIVE'||report.current_step!=='s07'||report.blockers.length)throw Error('Capture requires unblocked ACTIVE s07');
  if(!report.review_required||report.approval_status!=='APPROVED')throw Error('Capture requires work-item approval');
  for(const [kind,changeId] of [['work-item',''],...(report.change_id?[['change',report.change_id]]:[])]){
    const receipt=loadTrustedApprovalReceipt({projectRoot,kind,workItemSlug:slug,changeId});if(!hasApprovedReceipt(receipt.receipt,receipt.approvalRoot))throw Error('Capture requires trusted '+kind+' approval');
  }
  if(report.change_id){
    const {loadChangeProposalState}=require('./change-item-utils');const change=loadChangeProposalState({projectRoot,changeId:report.change_id}).state;
    if(!change.review_required||change.approval_status!=='APPROVED')throw Error('Capture requires approved change state');
  }
  if(report.delivery_context==='greenfield'){
    const r=loadTrustedApprovalReceipt({projectRoot,kind:'gate',workItemSlug:slug,gate:'bootstrap'});if(!hasApprovedReceipt(r.receipt,r.approvalRoot))throw Error('Capture requires bootstrap approval');
  }
  const work=path.join(workflowRootBase,slug);
  if(path.resolve(report.workflow_root)!==work)throw Error('Conflicting canonical workflow root');
  const {getProtocolStepGateErrors}=require('./workflow-gate-evidence-utils');
  const errors=getProtocolStepGateErrors({projectRoot,workflowRoot:work,workItemSlug:slug,toStatus:'ACTIVE'});if(errors.length)throw Error(errors.join('\n'));
  const executionRoot=fs.realpathSync(request.executionRoot||projectRoot);
  if(!inside(fs.realpathSync(projectRoot),executionRoot)||!report.granted_write_paths.some(p=>inside(fs.realpathSync(path.resolve(projectRoot,p)),executionRoot)))throw Error('Execution root outside granted scope');
  const planPath=path.join(work,slug+'.s06.task-breakdown.md');
  const plan=readTaskPlan(fs.readFileSync(planPath,'utf8'),planPath,executionRoot);
  const tasks=plan.tasks.filter(t=>t.id===request.taskId);if(tasks.length!==1)throw Error('Unknown or duplicate task');
  const task=tasks[0];assertArgv(task.verification?.argv);
  if(request.argv!==undefined||request.cwd!==undefined)throw Error('Command override is not allowed; use the approved task');
  const cwd=boundedPath(executionRoot,task.verification.cwd,{directory:true});
  return {projectRoot,executionRoot,work,task,cwd,grantedWritePaths:report.granted_write_paths};
}
async function captureExecution(request){
  const context=authorize(request),{projectRoot,executionRoot,work,task,cwd}=context;
  const id=request.runId;
  if(typeof id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(id))throw Error('Invalid run ID');
  const timeout=request.timeoutMs??120000,limit=request.maxOutputBytes??10*1024*1024;
  if(!Number.isInteger(timeout)||timeout<1||timeout>600000||!Number.isInteger(limit)||limit<1||limit>10*1024*1024)throw Error('Invalid capture bounds');
  const subjects=request.subjects;
  if(!Array.isArray(subjects)||!subjects.length||subjects.length>2000)throw Error('Invalid subjects');
  const seen=new Set();for(const s of subjects){if(!s||!['source','test','config','lockfile'].includes(s.kind)||!task.paths_in_scope.includes(s.path))throw Error('Subject outside approved task scope');if(seen.has(s.path))throw Error('Duplicate subject');seen.add(s.path);}
  if(!Array.isArray(task.verification.test_refs)||(task.kind==='behavior'&&!task.verification.test_refs.length)||task.verification.test_refs.some(p=>!subjects.some(s=>s.path===p&&s.kind==='test')))throw Error('Missing test subject');
  const before=snapshotSubjects(executionRoot,subjects);
  const evidenceRel=path.relative(projectRoot,work).split(path.sep).join('/')+'/evidence';
  const dir=boundedPath(projectRoot,evidenceRel,{directory:true,missing:true});
  // Execution authorization does not imply permission to write canonical evidence
  // outside a worktree-only grant. Check the output boundary before spawning.
  let physicalParent=dir;
  while(!fs.existsSync(physicalParent))physicalParent=path.dirname(physicalParent);
  const physicalDir=path.join(fs.realpathSync(physicalParent),path.relative(physicalParent,dir));
  if(!context.grantedWritePaths.some(p=>inside(fs.realpathSync(path.resolve(projectRoot,p)),physicalDir)))throw Error('Evidence output is outside granted evidence scope');
  if(!inside(fs.realpathSync(work),physicalDir))throw Error('Evidence directory escapes work item');
  fs.mkdirSync(dir,{recursive:true});
  const logRef=evidenceRel+'/'+id+'.log',captureRef=evidenceRel+'/'+id+'.json';
  const log=boundedPath(projectRoot,logRef,{missing:true}),manifest=boundedPath(projectRoot,captureRef,{missing:true});
  if(fs.existsSync(log)||fs.existsSync(manifest))throw Error('Refuse to overwrite existing capture');
  const fd=fs.openSync(log,'wx',0o600);let bytes=0,termination='completed';
  const started=new Date().toISOString();
  let outcome;
  try{outcome=await new Promise(resolve=>{
    const child=spawn(task.verification.argv[0],task.verification.argv.slice(1),{cwd,shell:false,stdio:['ignore','pipe','pipe'],detached:process.platform!=='win32'});
    const kill=()=>{try{if(process.platform==='win32')child.kill('SIGKILL');else if(child.pid)process.kill(-child.pid,'SIGKILL');}catch(e){if(e.code!=='ESRCH')throw e;}};
    const timer=setTimeout(()=>{termination='timeout';kill();},timeout);
    const write=chunk=>{if(termination!=='completed')return;const remaining=limit-bytes;const part=chunk.subarray(0,remaining);fs.writeSync(fd,part);bytes+=part.length;if(chunk.length>remaining){termination='output_limit';kill();}};
    child.stdout.on('data',write);child.stderr.on('data',write);
    child.on('error',()=>{termination='spawn_error';});
    child.on('close',(exit_code,signal)=>{clearTimeout(timer);resolve({exit_code,signal});});
  });}finally{fs.closeSync(fd);}
  let after;try{after=snapshotSubjects(executionRoot,subjects);}catch(_){after=[];}
  const run={id,task_ids:[task.id],execution_root:path.relative(projectRoot,executionRoot).split(path.sep).join('/')||'.',cwd:task.verification.cwd,argv:task.verification.argv,started_at:started,finished_at:new Date().toISOString(),...outcome,termination,environment:{platform:process.platform,arch:process.arch,node:process.version},subjects_before:before,subjects_after:after,log_ref:logRef,log_sha256:sha256(fs.readFileSync(log)),capture_ref:captureRef,usable:termination==='completed'&&!outcome.signal&&Number.isInteger(outcome.exit_code)&&JSON.stringify(before)===JSON.stringify(after)};
  fs.writeFileSync(manifest,JSON.stringify(run,null,2)+'\n',{flag:'wx',mode:0o600});return run;
}
if(require.main===module){
  const file=process.argv[2];
  if(!file){console.error('Usage: node capture-workflow-execution.js <task-scoped-request.json>');process.exitCode=1;}
  else{try{const bytes=fs.readFileSync(file);if(bytes.length>1024*1024)throw Error('Request exceeds 1 MiB');captureExecution(JSON.parse(bytes)).then(run=>{console.log(JSON.stringify(run,null,2));if(!run.usable)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=1;});}catch(e){console.error(e.message);process.exitCode=1;}}
}
module.exports={captureExecution,boundedPath,sha256,inside,readTaskPlan,snapshotSubjects,assertArgv};
