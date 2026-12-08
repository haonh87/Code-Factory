'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const crypto = require('node:crypto');
const { writeTrustedApprovalReceipt } = require('../scripts/workflow-trusted-approval-utils');
const { captureExecution } = require('../scripts/capture-workflow-execution');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const owned = fs.mkdtempSync(path.join(os.tmpdir(), 'execution-capture-test-'));
const previousApprovalRoot = process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT;
process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT = path.join(owned, 'receipts');
let counter = 0;
function fixture(program = "console.log('assertion passed')") {
  const root = path.join(owned, `project-${++counter}`), slug = 'capture-case';
  const work = path.join(root, 'work-items', slug);
  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(root, 'source.js'), 'module.exports = 1;\n');
  fs.writeFileSync(path.join(root, 'check.js'), program);
  fs.writeFileSync(path.join(root, 'spec.md'), '## Acceptance Criteria\n```yaml\nacceptance_criteria:\n  - id: "AC-001"\n    description: "Test subject"\n```\n');
  const task = { id: 'T1', name: 'Run a focused check', owner_role: 'developer', kind: 'behavior', objective: 'Exercise the source behavior', paths_in_scope: ['source.js','check.js'], dependencies: [], outputs_expected: ['Observed result'], review_checkpoint: 'Inspect assertion', verification_hint: 'Run check.js', verification: { cwd: '.', argv: [process.execPath, 'check.js'], test_refs: ['check.js'] } };
  const names = {s01:'restate',s04:'acceptance-criteria',s05:'technical-approach',s06:'task-breakdown'};
  const hosts = {};
  for (const [step,name] of Object.entries(names)) {
    const gates = step === 's04' ? ['spec','contract','dor'] : step === 's05' ? ['approach'] : step === 's06' ? ['task_plan'] : [];
    let text = `---\nwork_item_slug: ${slug}\nstep_id: ${step}\nstatus: reviewed\nspec_status: approved\ngovernance_profile: default\ndelivery_context: brownfield\nsdd_mode: none\napproval_gates:\n  contract: required\nrole_signoffs:\n`;
    for (const gate of gates) text += `  ${gate}: ["developer"]\n`;
    text += 'gate_reviews:\n';
    for (const gate of gates) text += `  ${gate}_reviewed_by: ["developer"]\n  ${gate}_reviewed_at: "2026-01-01T00:00:00Z"\n`;
    if (step === 's06') text += 'task_contract_version: 1\nspec_refs:\n  srs: "spec.md"\n';
    text += '---\n';
    if (step === 's06') text += '## Main Artifact\n```json\n'+JSON.stringify({implementation_goal:"Observe actual task execution",task_breakdown:[task]})+'\n```\n## Traceability\n```json\n'+JSON.stringify({acceptance_refs:['AC-001'],task_refs:[{acceptance_ref:'AC-001',task_ids:['T1']}]})+'\n```\n';
    const file = path.join(work, `${slug}.${step}.${name}.md`);fs.writeFileSync(file,text);hosts[step]=file;
    for (const gate of gates) writeTrustedApprovalReceipt({projectRoot:root,kind:'gate',workItemSlug:slug,gate,approvalStatus:'APPROVED',reviewedBy:'developer',reviewedAt:'2026-01-01T00:00:00Z',artifactRef:path.relative(root,file),artifactSha256:sha(text),resolvedPassphrase:'isolated-fixture-only'});
  }
  writeTrustedApprovalReceipt({projectRoot:root,kind:'work-item',workItemSlug:slug,approvalStatus:'APPROVED',reviewedBy:'maintainer',reviewedAt:'2026-01-01T00:00:00Z',resolvedPassphrase:'isolated-fixture-only'});
  const reportPath=path.join(work,`${slug}.work-item-report.json`);
  const report={work_item_slug:slug,protocol_status:'ACTIVE',current_step:'s07',approval_status:'APPROVED',review_required:true,workflow_root:work,granted_write_paths:[root],blockers:[],change_id:''};
  fs.writeFileSync(reportPath,JSON.stringify(report));
  return {root,work,hosts,report,reportPath,request:{projectRoot:root,workItemSlug:slug,executionRoot:root,taskId:'T1',runId:'run-one',subjects:[{path:'source.js',kind:'source'},{path:'check.js',kind:'test'}]}};
}
async function run() {
  let f=fixture();let result=await captureExecution(f.request);
  assert.equal(result.exit_code,0);assert.equal(result.termination,'completed');assert.equal(result.usable,true);
  assert.deepEqual(result.subjects_before,result.subjects_after);assert.equal(result.log_sha256,sha(fs.readFileSync(path.join(f.root,result.log_ref))));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(f.root,result.capture_ref))),result);
  assert.deepEqual(Object.keys(result.environment).sort(),['arch','node','platform']);
  await assert.rejects(captureExecution(f.request),/exist|overwrite/i);
  f=fixture("console.error('AssertionError: expected 2');process.exit(1)");result=await captureExecution(f.request);assert.equal(result.exit_code,1);assert.equal(result.termination,'completed');assert.equal(result.usable,true);
  f=fixture("require('fs').writeFileSync('spawned','yes')");f.report.protocol_status='MATERIALIZED';fs.writeFileSync(f.reportPath,JSON.stringify(f.report));await assert.rejects(captureExecution(f.request),/ACTIVE/);assert(!fs.existsSync(path.join(f.root,'spawned')));
  f=fixture();fs.appendFileSync(f.hosts.s06,'\nchanged after approval\n');await assert.rejects(captureExecution(f.request),/digest|hash|stale/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,taskId:'UNKNOWN'}),/task/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,subjects:[{path:'../outside',kind:'source'}]}),/path|scope/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,subjects:[{path:'source.js',kind:'source'}]}),/test|subject/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,subjects:[...f.request.subjects,f.request.subjects[0]]}),/duplicate/i);
  f=fixture('setInterval(()=>{},1000)');result=await captureExecution({...f.request,timeoutMs:50});assert.equal(result.termination,'timeout');assert.equal(result.usable,false);
  f=fixture("process.stdout.write('x'.repeat(4096))");result=await captureExecution({...f.request,maxOutputBytes:128});assert.equal(result.termination,'output_limit');assert(fs.statSync(path.join(f.root,result.log_ref)).size<=128);assert.equal(result.usable,false);
  f=fixture("require('fs').writeFileSync('source.js','changed')");result=await captureExecution(f.request);assert.equal(result.usable,false);assert.notDeepEqual(result.subjects_before,result.subjects_after);
  f=fixture();fs.symlinkSync(owned,path.join(f.root,'escape'));await assert.rejects(captureExecution({...f.request,executionRoot:path.join(f.root,'escape')}),/scope|outside|root/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,argv:['node','other.js']}),/override/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,timeoutMs:600001}),/bounds/i);
  f=fixture();await assert.rejects(captureExecution({...f.request,maxOutputBytes:10*1024*1024+1}),/bounds/i);
  if(process.platform!=='win32') {f=fixture("process.kill(process.pid,'SIGTERM')");result=await captureExecution(f.request);assert.equal(result.signal,'SIGTERM');assert.equal(result.usable,false);}
  f=fixture();fs.unlinkSync(path.join(f.root,'source.js'));result=await captureExecution({...f.request,subjects:[{path:'source.js',kind:'source',allow_absent:true},{path:'check.js',kind:'test'}]});assert.equal(result.subjects_before[0].sha256,null);
  f=fixture();fs.unlinkSync(path.join(f.root,'check.js'));await assert.rejects(captureExecution(f.request),/Missing/i);
  f=fixture();
  {const content=fs.readFileSync(f.hosts.s06,'utf8').replace(JSON.stringify([process.execPath,'check.js']),JSON.stringify(['definitely-missing-execution-binary','check.js']));
   fs.writeFileSync(f.hosts.s06,content);writeTrustedApprovalReceipt({projectRoot:f.root,kind:'gate',workItemSlug:'capture-case',gate:'task_plan',approvalStatus:'APPROVED',reviewedBy:'developer',reviewedAt:'2026-01-01T00:00:00Z',artifactRef:path.relative(f.root,f.hosts.s06),artifactSha256:sha(content),resolvedPassphrase:'isolated-fixture-only'});}
  result=await captureExecution(f.request);assert.equal(result.termination,'spawn_error');assert.equal(result.usable,false);
  f=fixture();
  {const execRoot=path.join(f.root,'execution');fs.mkdirSync(execRoot);for(const name of ['source.js','check.js','spec.md'])fs.copyFileSync(path.join(f.root,name),path.join(execRoot,name));
   f.report.granted_write_paths=[execRoot];fs.writeFileSync(f.reportPath,JSON.stringify(f.report));
   await assert.rejects(captureExecution({...f.request,executionRoot:execRoot}),/evidence.*grant|granted.*evidence/i);}
  console.log('PASS: capture results, authorization, signed host binding, task scope, timeout/output limits and mutation detection');
}
if(require.main===module)run().finally(()=>{if(previousApprovalRoot===undefined)delete process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT;else process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT=previousApprovalRoot;fs.rmSync(owned,{recursive:true,force:true});}).catch(e=>{console.error(e);process.exitCode=1;});
