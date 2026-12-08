'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {sha256}=require('../scripts/capture-workflow-execution');
const {parseUniqueJson,readEvidenceVersion,readJsonOwner,validateRunRecords}=require('../scripts/workflow-execution-evidence');
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'execution-evidence-test-')),slug='sample';
 fs.mkdirSync(path.join(root,'work-items',slug,'evidence'),{recursive:true});
 fs.writeFileSync(path.join(root,'source.js'),'source v1');fs.writeFileSync(path.join(root,'check.js'),'test v1');
 const log='work-items/sample/evidence/green.log',capture='work-items/sample/evidence/green.json';fs.writeFileSync(path.join(root,log),'one assertion passed\n');
 const subjects=['source.js','check.js'].map((p,i)=>({path:p,kind:i?'test':'source',sha256:sha256(fs.readFileSync(path.join(root,p)))}));
 const run={id:'green',task_ids:['T1'],execution_root:'.',cwd:'.',argv:['node','check.js'],started_at:'2026-01-01T00:00:00.000Z',finished_at:'2026-01-01T00:00:01.000Z',exit_code:0,signal:null,termination:'completed',environment:{node:'v22.0.0',platform:'linux',arch:'x64'},subjects_before:subjects,subjects_after:structuredClone(subjects),log_ref:log,log_sha256:sha256(fs.readFileSync(path.join(root,log))),capture_ref:capture,usable:true};
 const task={id:'T1',kind:'behavior',paths_in_scope:['source.js','check.js'],verification:{cwd:'.',argv:['node','check.js'],test_refs:['check.js']}};
 const evidence={runs:[run],tdd_pairs:[]};
 const write=()=>fs.writeFileSync(path.join(root,capture),JSON.stringify(run));write();
 return {root,slug,run,evidence,task,write,check:(freshRunIds=['green'])=>validateRunRecords({projectRoot:root,workItemSlug:slug,evidence,tasks:[task],freshRunIds}),cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
function test(name,fn){const f=fixture();try{fn(f);console.log('PASS:',name);}finally{f.cleanup();}}
assert.equal(readEvidenceVersion('---\nstatus: draft\n---\n'),null);
assert.equal(readEvidenceVersion('---\nverification_contract_version: 1\n---\n'),1);
for(const value of ['"1"','2','true','null',''])assert.throws(()=>readEvidenceVersion(`---\nverification_contract_version: ${value}\n---\n`),/version/i);
assert.throws(()=>parseUniqueJson('{"a":1,"\\u0061":2}'),/duplicate/i);
assert.throws(()=>readJsonOwner('## Execution Evidence\n```json\n{}\n```\n## Execution Evidence\n```json\n{}\n```','Execution Evidence'),/owner|duplicate/i);
assert.deepEqual(readJsonOwner('## Example\n```text\n## Execution Evidence\n```\n## Execution Evidence\n```json\n{"runs":[]}\n```','Execution Evidence'),{runs:[]});
test('fresh capture is inspectable',f=>assert.deepEqual(f.check().errors,[]));
test('unrelated documentation is irrelevant',f=>{fs.writeFileSync(path.join(f.root,'README.md'),'new docs');assert.deepEqual(f.check().errors,[]);});
test('source changes invalidate GREEN',f=>{fs.appendFileSync(path.join(f.root,'source.js'),'changed');assert(f.check().errors.some(x=>/stale|subject/i.test(x)));});
test('historical source is not compared to current bytes',f=>{fs.appendFileSync(path.join(f.root,'source.js'),'changed');assert.deepEqual(f.check([]).errors,[]);});
test('changed log is rejected',f=>{fs.appendFileSync(path.join(f.root,f.run.log_ref),'forged');assert(f.check().errors.some(x=>/log|digest/i.test(x)));});
test('invented task is rejected',f=>{f.run.task_ids=['invented'];f.write();assert(f.check().errors.some(x=>/task/i.test(x)));});
test('edited note cannot impersonate original capture',f=>{f.run.exit_code=7;assert(f.check().errors.some(x=>/capture/i.test(x)));});
test('changed command cannot certify a task',f=>{f.run.argv=['node','other.js'];f.write();assert(f.check().errors.some(x=>/command|argv/i.test(x)));});
test('missing subject test is rejected',f=>{f.run.subjects_before=f.run.subjects_before.slice(0,1);f.run.subjects_after=f.run.subjects_after.slice(0,1);f.write();assert(f.check().errors.some(x=>/test|subject/i.test(x)));});
test('mutation during the check is rejected as fresh proof',f=>{f.run.subjects_after[0].sha256='0'.repeat(64);f.write();assert(f.check().errors.some(x=>/mutation|subject/i.test(x)));});
test('outside evidence refs are rejected',f=>{f.run.log_ref='../secret';f.write();assert(f.check().errors.some(x=>/path|evidence/i.test(x)));});
test('reversed chronology is rejected',f=>{f.run.finished_at='2025-01-01T00:00:00.000Z';f.write();assert(f.check().errors.some(x=>/time|chronolog/i.test(x)));});
test('duplicate run IDs are rejected',f=>{f.evidence.runs.push(structuredClone(f.run));assert(f.check().errors.some(x=>/duplicate/i.test(x)));});
console.log('Execution evidence core checks passed');

// T3/T4: pairing and review are distinct from structurally valid run records.
const api = require('../scripts/workflow-execution-evidence');
function deliveryFixture() {
 const f=fixture(), green=f.run;
 const red=structuredClone(green);red.id='red';red.exit_code=1;
 red.started_at='2025-12-31T23:59:00.000Z';red.finished_at='2025-12-31T23:59:01.000Z';
 red.subjects_before[0].sha256=sha256('old source');red.subjects_after=structuredClone(red.subjects_before);
 red.log_ref='work-items/sample/evidence/red.log';red.capture_ref='work-items/sample/evidence/red.json';
 fs.writeFileSync(path.join(f.root,red.log_ref),'AssertionError: expected behavior\n');red.log_sha256=sha256(fs.readFileSync(path.join(f.root,red.log_ref)));
 fs.writeFileSync(path.join(f.root,red.capture_ref),JSON.stringify(red));f.evidence.runs.unshift(red);
 const pair={task_id:'T1',red_run_id:'red',green_run_id:'green',assertion:'expected behavior',qc:{reviewer:'fixture-qc',classification:'expected_assertion_failure',log_excerpt:'AssertionError: expected behavior'},source_before:api.subjectDigest(red.subjects_after.filter(s=>s.kind==='source')),source_after:api.subjectDigest(green.subjects_before.filter(s=>s.kind==='source'))};
 f.evidence.tdd_pairs=[pair];
 const digest=api.subjectDigest(green.subjects_after);
 const spec={id:'early-spec',stage:'early',lane:'spec',predecessor_spec_id:null,reviewer:{role:'qc',name:'fixture-qc'},timestamp:'2026-01-01T00:00:02.000Z',task_ids:['T1'],ac_ids:['AC-001'],run_ids:['green'],subject_digest:digest,verdict:'PASS',findings:[]};
 const quality={...structuredClone(spec),id:'early-quality',lane:'code_quality',predecessor_spec_id:spec.id,timestamp:'2026-01-01T00:00:03.000Z'};
 const finalSpec={...structuredClone(spec),id:'final-spec',stage:'final',timestamp:'2026-01-01T00:00:04.000Z',early_review_ids:['early-spec','early-quality'],finding_dispositions:[]};
 const finalQuality={...structuredClone(finalSpec),id:'final-quality',lane:'code_quality',predecessor_spec_id:'final-spec',timestamp:'2026-01-01T00:00:05.000Z'};
 const early={reviews:[spec,quality]},final={reviews:[finalSpec,finalQuality],coverage:[{ac_id:'AC-001',verdict:'PASS',rationale:'Inspected exact assertion and intended behavior',run_ids:['green'],test_refs:['check.js']}]};
 return {...f,red,pair,early,final,pairCheck:()=>api.validateTddPairs({projectRoot:f.root,workItemSlug:f.slug,evidence:f.evidence,tasks:[f.task]}),reviewCheck:()=>api.validateReviews({evidence:f.evidence,tasks:[f.task],acceptanceRefs:['AC-001'],early,final})};
}
function deliveryTest(name,fn){const f=deliveryFixture();try{fn(f);console.log('PASS:',name);}finally{f.cleanup();}}
deliveryTest('RED/GREEN and separate reviews pass',f=>{assert.deepEqual(f.pairCheck(),[]);assert.deepEqual(f.reviewCheck(),[]);});
deliveryTest('setup RED is not assertion evidence',f=>{f.pair.qc.classification='setup_failure';assert(f.pairCheck().length);});
deliveryTest('changed focused tests require fresh RED',f=>{f.red.subjects_after[1].sha256=sha256('different test');assert(f.pairCheck().length);});
deliveryTest('reversed RED/GREEN is rejected',f=>{f.red.finished_at='2027-01-01T00:00:00Z';assert(f.pairCheck().length);});
deliveryTest('unrelated GREEN is rejected',f=>{f.run.task_ids=['T2'];assert(f.pairCheck().length);});
deliveryTest('unchanged production cannot claim TDD delta',f=>{f.red.subjects_after=structuredClone(f.run.subjects_before);assert(f.pairCheck().length);});
deliveryTest('missing behavior pair is rejected',f=>{f.evidence.tdd_pairs=[];assert(f.pairCheck().length);});
deliveryTest('Spec FAIL cannot be hidden by quality PASS',f=>{f.early.reviews[0].verdict='FAIL';assert(f.reviewCheck().length);});
deliveryTest('stale final review rejected',f=>{f.final.reviews[0].subject_digest='0'.repeat(64);assert(f.reviewCheck().length);});
deliveryTest('open blocking findings reject completion',f=>{f.final.reviews[0].findings=[{id:'F1',severity:'HIGH',blocking:true,location:'source.js',rationale:'Missing behavior',resolution_evidence:[]}];assert(f.reviewCheck().length);});
deliveryTest('coverage must identify every AC exactly once',f=>{f.final.coverage=[];assert(f.reviewCheck().length);});
deliveryTest('misleading test reference rejected',f=>{f.final.coverage[0].test_refs=['unrelated.js'];assert(f.reviewCheck().length);});
deliveryTest('cyclic review predecessor rejected',f=>{f.final.reviews[1].predecessor_spec_id='final-quality';assert(f.reviewCheck().length);});
deliveryTest('final must reconcile early owners',f=>{f.final.reviews[0].early_review_ids=[];assert(f.reviewCheck().length);});
for(const flaw of ['omitted behavior','extra behavior','incorrect test expectation'])deliveryTest('QC semantic finding: '+flaw,f=>{f.final.reviews[0].verdict='FAIL';f.final.reviews[0].findings=[{id:'SEM1',severity:'HIGH',blocking:true,location:'check.js',rationale:flaw,resolution_evidence:[]}];f.final.coverage[0].verdict='FAIL';assert(f.reviewCheck().length);});

function hostFixture(f, version='verification_contract_version: 1\n') {
 const work=path.join(f.root,'work-items',f.slug);
 const note=(step,body)=>{const file=path.join(work,`${f.slug}.${step}.${{s06:'task-breakdown',s07:'implementation',s08:'verification'}[step]}.md`);fs.writeFileSync(file,`---\nwork_item_slug: ${f.slug}\nstep_id: ${step}\n${version}---\n${body}`);return file;};
 const block=(name,value)=>`## ${name}\n\`\`\`json\n${JSON.stringify(value)}\n\`\`\`\n`;
 note('s06','## Main Artifact\n```yaml\ntasks:\n  - id: T1\n    kind: behavior\n    paths_in_scope: ["source.js", "check.js"]\n    verification:\n      cwd: .\n      argv: ["node", "check.js"]\n      test_refs: ["check.js"]\n```\n## Traceability\n```json\n{"acceptance_refs":["AC-001"]}\n```\n');
 note('s07',block('Execution Evidence',f.evidence)+block('Targeted Review',f.early));
 note('s08',block('Review Findings',f.final));
 return {projectRoot:f.root,workflowRoot:work,workItemSlug:f.slug};
}
deliveryTest('versioned host requires approved binding',f=>{const opts=hostFixture(f);assert(api.validateWorkflowEvidence(opts).some(e=>/approval|receipt/i.test(e)));});
deliveryTest('mismatched version cannot fall back',f=>{const opts=hostFixture(f);const file=path.join(opts.workflowRoot,'sample.s08.verification.md');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('verification_contract_version: 1','verification_contract_version: 2'));assert(api.validateWorkflowEvidence(opts).some(e=>/version/i.test(e)));});
deliveryTest('legacy absence preserves interpretation',f=>{const opts=hostFixture(f,'');assert.deepEqual(api.validateWorkflowEvidence(opts),[]);});

const {writeTrustedApprovalReceipt}=require('../scripts/workflow-trusted-approval-utils');
deliveryTest('signed plan, complete evidence, full and Light layout',f=>{
 const opts=hostFixture(f),old=process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT;
 const approvalScratch=fs.mkdtempSync(path.join(os.tmpdir(),'evidence-approvals-'));
 process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT=approvalScratch;
 try{
  const file=path.join(opts.workflowRoot,'sample.s06.task-breakdown.md');
  const seal=()=>writeTrustedApprovalReceipt({projectRoot:f.root,kind:'gate',workItemSlug:f.slug,gate:'task_plan',approvalStatus:'APPROVED',reviewedBy:'developer',reviewedAt:'2026-01-01T00:00:00Z',artifactRef:path.relative(f.root,file),artifactSha256:sha256(fs.readFileSync(file)),resolvedPassphrase:'isolated-test-only'});
  seal();assert.deepEqual(api.validateWorkflowEvidence(opts),[]);
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('step_id: s06','step_id: s06\nsdd_mode: light'));seal();assert.deepEqual(api.validateWorkflowEvidence(opts),[]);
  for(const step of ['s06','s07','s08']){const p=fs.readdirSync(opts.workflowRoot).find(n=>n.includes('.'+step+'.'));const target=path.join(opts.workflowRoot,p);fs.writeFileSync(target,fs.readFileSync(target,'utf8').replace('verification_contract_version: 1\n',''));}
  assert(api.validateWorkflowEvidence(opts).some(e=>/stale|downgrade/.test(e)));
 }finally{fs.rmSync(approvalScratch,{recursive:true,force:true});if(old===undefined)delete process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT;else process.env.WORKFLOW_BUNDLE_APPROVAL_ROOT=old;}
});
deliveryTest('governance, SDD and direct protocol share rejection',f=>{
 const opts=hostFixture(f,'verification_contract_version: 2\n');
 for(const name of fs.readdirSync(opts.workflowRoot).filter(n=>n.endsWith('.md'))){const file=path.join(opts.workflowRoot,name);fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('---\n','---\nartifact_family: workflow-step\nartifact_role: primary\n'));}
 const gate=require('../scripts/workflow-gate-evidence-utils');
 for(const toStatus of ['VERIFIED','DONE','ARCHIVED'])assert(gate.getProtocolStepGateErrors({...opts,toStatus}).some(e=>/Execution evidence:.*version/.test(e)));
 assert(require('../scripts/validate-workflow-governance').validateWorkflowGovernance({...opts,workflowRoot:opts.workflowRoot}).errors.some(e=>/Execution evidence:.*version/.test(e)));
 assert(require('../scripts/validate-workflow-sdd').validateWorkflowSdd(opts).errors.some(e=>/Execution evidence:.*version/.test(e)));
});
deliveryTest('early review is enforced before final review exists',f=>{assert.deepEqual(api.validateReviews({evidence:f.evidence,tasks:[f.task],acceptanceRefs:['AC-001'],early:f.early}),[]);});
test('capture_ref cannot alias the log',f=>{f.run.capture_ref=f.run.log_ref;assert(f.check().errors.length);});
test('oversized JSON rejected before parsing',()=>assert.throws(()=>api.parseUniqueJson(' '.repeat(1024*1024+1)),/MiB/));
test('deleted subject invalidates GREEN',f=>{fs.unlinkSync(path.join(f.root,'source.js'));assert(f.check().errors.length);});
test('symlink evidence escape rejected',f=>{const outside=fs.mkdtempSync(path.join(os.tmpdir(),'evidence-outside-'));try{fs.writeFileSync(path.join(outside,'log'),'x');fs.unlinkSync(path.join(f.root,f.run.log_ref));fs.symlinkSync(path.join(outside,'log'),path.join(f.root,f.run.log_ref));assert(f.check().errors.length);}finally{fs.rmSync(outside,{recursive:true,force:true});}});
deliveryTest('final dispositions preserve a failed early review without rewriting it',f=>{
 const original=structuredClone(f.early.reviews[0]);original.id='initial-spec';original.verdict='FAIL';original.timestamp='2026-01-01T00:00:01.500Z';
 original.findings=[{id:'F-EARLY',severity:'HIGH',blocking:true,location:'source.js',rationale:'Missing behavior on original review',resolution_evidence:[]}];f.early.reviews.unshift(original);
 for(const r of f.final.reviews){r.early_review_ids.unshift(original.id);r.finding_dispositions.push({finding_id:'F-EARLY',rationale:'Re-reviewed corrected behavior in early-spec',evidence_refs:['early-spec','green']});}
 assert.deepEqual(f.reviewCheck(),[]);
});
