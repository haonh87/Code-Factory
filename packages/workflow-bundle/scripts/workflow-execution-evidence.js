// Read-only evidence validation. No command from a note is ever executed here.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual: equal } = require('node:util');
const { boundedPath, sha256, readTaskPlan, assertArgv } = require('./capture-workflow-execution');
const MAX_JSON = 1024 * 1024;
const MAX_LOG = 10 * 1024 * 1024;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = v => typeof v === 'string' && v.trim().length > 0;
const hash = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
function requireThat(ok, message) { if (!ok) throw Error(message); }
function strings(values, label, nonempty = true) {
  requireThat(Array.isArray(values) && (!nonempty || values.length > 0) && values.every(text), 'Invalid ' + label);
  requireThat(new Set(values).size === values.length, 'Duplicate ' + label);
  return values;
}
function parseUniqueJson(input) {
  requireThat(typeof input === 'string' && Buffer.byteLength(input) <= MAX_JSON, 'JSON exceeds 1 MiB');
  const value = JSON.parse(input);
  const tokens = input.match(/"(?:\\[\s\S]|[^"\\])*"|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:]/g) || [];
  let i = 0;
  function walk(depth) {
    requireThat(depth <= 128, 'JSON nesting exceeds limit');
    const token = tokens[i++];
    if (token === '{') {
      const keys = new Set();
      while (tokens[i] !== '}') {
        const key = JSON.parse(tokens[i++]);
        requireThat(!keys.has(key), 'Duplicate JSON key: ' + key); keys.add(key); i++;
        walk(depth + 1); if (tokens[i] !== ',') break; i++;
      }
      i++;
    } else if (token === '[') {
      while (tokens[i] !== ']') { walk(depth + 1); if (tokens[i] !== ',') break; i++; }
      i++;
    }
  }
  walk(0); return value;
}
function readEvidenceVersion(content) {
  const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const lines = fm ? fm[1].split(/\r?\n/).filter(l => /^(?:verification_contract_version|"verification_contract_version"|'verification_contract_version')\s*:/.test(l)) : [];
  if (!lines.length) return null;
  requireThat(lines.length === 1 && /^verification_contract_version:\s*1\s*(?:#.*)?$/.test(lines[0]), 'verification_contract_version must be integer 1 exactly once');
  return 1;
}
function readJsonOwner(content, heading) {
  const owners = []; let section = null, fence = null;
  for (const line of content.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence.char && marker[1].length >= fence.length && !marker[2].trim()) { fence.complete = true; fence = null; }
      else fence.lines.push(line);
      continue;
    }
    if (marker) {
      fence = {char: marker[1][0], length: marker[1].length, language: marker[2].trim(), lines: [], complete: false};
      if (section) section.push(fence); continue;
    }
    const h = line.match(/^ {0,3}##\s+(.+?)\s*#*\s*$/);
    if (h) { section = h[1] === heading ? [] : null; if (section) owners.push(section); }
    else if (/^ {0,3}#\s/.test(line)) section = null;
  }
  requireThat(owners.length === 1, heading + ': expected exactly one owner');
  const blocks = owners[0];
  requireThat(blocks.length === 1 && blocks[0].language === 'json' && blocks[0].complete, heading + ': expected one complete JSON payload');
  const result = parseUniqueJson(blocks[0].lines.join('\n'));
  requireThat(object(result), heading + ': expected object'); return result;
}
function boundedRead(root, relative, max) {
  const file = boundedPath(root, relative);
  requireThat(fs.statSync(file).size <= max, 'Evidence file exceeds size bound: ' + relative);
  return fs.readFileSync(file);
}
function evidenceRead(root, slug, ref, max) {
  requireThat(typeof ref === 'string' && ref.startsWith('work-items/' + slug + '/evidence/'), 'Invalid evidence path');
  const file = boundedPath(root, ref);
  const evidenceRoot = fs.realpathSync(path.join(root, 'work-items', slug, 'evidence'));
  const relative = path.relative(evidenceRoot, fs.realpathSync(file));
  requireThat(relative && !relative.startsWith('..') && !path.isAbsolute(relative), 'Outside evidence path');
  return boundedRead(root, ref, max);
}
function timestamp(value) {
  requireThat(typeof value === 'string' && /^\d{4}-\d\d-\d\dT.*Z$/.test(value) && Number.isFinite(Date.parse(value)), 'Invalid timestamp');
  return Date.parse(value);
}
function validateRunRecords({projectRoot, workItemSlug, evidence, tasks, freshRunIds = []}) {
  const errors = [], runs = new Map();
  try {
    requireThat(object(evidence) && Array.isArray(evidence.runs) && evidence.runs.length <= 200, 'Invalid runs (maximum 200)');
    for (const run of evidence.runs) {
      try {
        requireThat(object(run) && text(run.id), 'Invalid run ID');
        requireThat(!runs.has(run.id), 'Duplicate run ID'); runs.set(run.id, run);
        strings(run.task_ids, 'task references');
        const owners = run.task_ids.map(id => { const found = tasks.filter(t => t.id === id); requireThat(found.length === 1, 'Unknown/duplicate task ' + id); return found[0]; });
        assertArgv(run.argv);
        requireThat(owners.every(t => equal(t.verification?.argv, run.argv) && t.verification.cwd === run.cwd), 'Run command/argv does not match task');
        const executionRoot = boundedPath(projectRoot, run.execution_root, {directory: true});
        boundedPath(executionRoot, run.cwd, {directory: true});
        requireThat(timestamp(run.started_at) <= timestamp(run.finished_at), 'Invalid run chronology');
        requireThat((Number.isInteger(run.exit_code) || run.exit_code === null) && (run.signal === null || text(run.signal)), 'Invalid process result');
        requireThat(['completed','timeout','output_limit','spawn_error'].includes(run.termination) && typeof run.usable === 'boolean', 'Invalid termination');
        requireThat(object(run.environment) && equal(Object.keys(run.environment).sort(), ['arch','node','platform']) && Object.values(run.environment).every(text), 'Invalid safe environment fingerprint');
        requireThat(equal(parseUniqueJson(evidenceRead(projectRoot, workItemSlug, run.capture_ref, MAX_JSON).toString('utf8')), run), 'Run differs from captured sidecar');
        const log = evidenceRead(projectRoot, workItemSlug, run.log_ref, MAX_LOG);
        requireThat(hash(run.log_sha256) && sha256(log) === run.log_sha256, 'Stale log digest');
        for (const field of ['subjects_before','subjects_after']) {
          const subjects = run[field];
          requireThat(Array.isArray(subjects) && subjects.length > 0 && subjects.length <= 2000, 'Invalid subject list');
          strings(subjects.map(s => s?.path), 'subject paths');
          for (const s of subjects) {
            requireThat(['source','test','config','lockfile'].includes(s.kind) && (hash(s.sha256) || (s.kind === 'source' && s.sha256 === null)), 'Invalid subject kind/hash');
            requireThat(owners.some(t => t.paths_in_scope.includes(s.path)), 'Subject outside task scope');
            boundedPath(executionRoot, s.path, {missing: true});
          }
          requireThat(owners.every(t => (t.kind !== 'behavior' || t.verification.test_refs.length > 0) && t.verification.test_refs.every(p => subjects.some(s => s.path === p && s.kind === 'test' && hash(s.sha256)))), 'Missing test subject');
        }
        if (run.usable) requireThat(run.termination === 'completed' && run.signal === null && Number.isInteger(run.exit_code) && equal(run.subjects_before,run.subjects_after), 'Unusable process/mutation claimed usable');
        if (freshRunIds.includes(run.id)) {
          requireThat(run.usable && run.exit_code === 0, 'Fresh proof requires usable GREEN');
          for (const s of run.subjects_after) {
            const file = boundedPath(executionRoot, s.path, {missing: s.kind === 'source' && s.sha256 === null});
            requireThat((fs.existsSync(file) ? sha256(fs.readFileSync(file)) : null) === s.sha256, 'Stale subject: ' + s.path);
          }
        }
      } catch (e) { errors.push('Run ' + (run?.id || '?') + ': ' + e.message); }
    }
    for (const id of freshRunIds) requireThat(runs.has(id), 'Missing fresh run ' + id);
  } catch (e) { errors.push(e.message); }
  return {errors, runs};
}
module.exports = {parseUniqueJson, readEvidenceVersion, readJsonOwner, validateRunRecords};

function subjectDigest(subjects) {
  const sorted = subjects.map(({path: p, kind, sha256: digest}) => ({path:p,kind,sha256:digest})).sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return sha256(JSON.stringify(sorted));
}
function validateTddPairs({projectRoot, workItemSlug, evidence, tasks}) {
  const errors = [];
  try {
    requireThat(Array.isArray(evidence.tdd_pairs), 'Missing TDD pairs');
    const seen = new Set();
    for (const pair of evidence.tdd_pairs) {
      requireThat(object(pair) && !seen.has(pair.task_id), 'Duplicate/invalid TDD task'); seen.add(pair.task_id);
      requireThat(tasks.some(t => t.id === pair.task_id && t.kind === 'behavior'), 'Unknown behavior task');
      const red = evidence.runs.find(r => r.id === pair.red_run_id), green = evidence.runs.find(r => r.id === pair.green_run_id);
      requireThat(red && green && red.id !== green.id && red.task_ids.includes(pair.task_id) && green.task_ids.includes(pair.task_id), 'Invalid TDD run references');
      requireThat(red.usable && green.usable && red.termination === 'completed' && green.termination === 'completed' && red.signal === null && green.signal === null && Number.isInteger(red.exit_code) && red.exit_code > 0 && green.exit_code === 0, 'TDD requires usable nonzero RED and zero GREEN');
      requireThat(timestamp(red.finished_at) <= timestamp(green.started_at), 'Invalid RED/GREEN chronology');
      requireThat(equal(red.argv,green.argv) && red.cwd === green.cwd && red.execution_root === green.execution_root, 'TDD focused command differs');
      const tests = run => run.subjects_after.filter(s => s.kind === 'test');
      requireThat(tests(red).length > 0 && equal(tests(red),tests(green)), 'Changed focused tests require fresh RED');
      requireThat(equal(red.subjects_before,red.subjects_after) && equal(green.subjects_before,green.subjects_after), 'TDD subject mutation');
      const sources = run => run.subjects_after.filter(s => s.kind === 'source');
      requireThat(sources(red).length && sources(green).length && equal(sources(red).map(s=>s.path).sort(),sources(green).map(s=>s.path).sort()), 'TDD source closure differs');
      requireThat(pair.source_before === subjectDigest(sources(red)) && pair.source_after === subjectDigest(sources(green)) && pair.source_before !== pair.source_after, 'Missing implementation source boundary');
      requireThat(object(pair.qc) && text(pair.qc.reviewer) && pair.qc.classification === 'expected_assertion_failure' && text(pair.assertion) && text(pair.qc.log_excerpt), 'QC expected assertion classification required');
      const log = evidenceRead(projectRoot,workItemSlug,red.log_ref,MAX_LOG).toString('utf8');
      requireThat(log.includes(pair.qc.log_excerpt) && pair.qc.log_excerpt.includes(pair.assertion), 'Expected assertion excerpt is absent from RED log');
    }
    for (const task of tasks.filter(t=>t.kind==='behavior')) requireThat(seen.has(task.id), 'Missing TDD pair for ' + task.id);
  } catch(e) { errors.push(e.message); }
  return errors;
}
function reviewSubjects(runIds, runs) {
  const subjects = new Map();
  for (const id of runIds) {
    const run = runs.find(r=>r.id===id); requireThat(run && run.usable && run.exit_code === 0, 'Review requires usable GREEN references');
    for (const subject of run.subjects_after) {
      const prior = subjects.get(subject.path);
      requireThat(!prior || equal(prior,subject), 'Ambiguous review subject'); subjects.set(subject.path,subject);
    }
  }
  return [...subjects.values()];
}
function validateReviews({evidence,tasks,acceptanceRefs,early,final}) {
  const errors=[];
  try {
    requireThat(object(early) && Array.isArray(early.reviews) && (!final || (object(final) && Array.isArray(final.reviews))), 'Missing early/final review owner');
    const all=[...early.reviews,...(final?.reviews || [])], ids=new Map(), findings=new Map();
    requireThat(all.length <= 400, 'Too many reviews');
    for (const r of all) {
      requireThat(object(r) && text(r.id) && !ids.has(r.id), 'Duplicate/invalid review ID'); ids.set(r.id,r);
      requireThat(['spec','code_quality'].includes(r.lane) && r.stage === (early.reviews.includes(r)?'early':'final'), 'Invalid review lane/stage');
      requireThat(object(r.reviewer) && text(r.reviewer.name) && ['developer','qc'].includes(r.reviewer.role), 'Missing review identity');
      timestamp(r.timestamp);
      strings(r.task_ids,'review tasks'); strings(r.ac_ids,'review ACs'); strings(r.run_ids,'review runs');
      requireThat(r.task_ids.every(id=>tasks.some(t=>t.id===id)) && r.ac_ids.every(id=>acceptanceRefs.includes(id)), 'Dangling task/AC reference');
      requireThat(r.task_ids.every(id=>r.run_ids.some(runId=>evidence.runs.find(run=>run.id===runId)?.task_ids.includes(id))), 'Review task not covered by run');
      const subjects=reviewSubjects(r.run_ids,evidence.runs);
      requireThat(r.subject_digest === subjectDigest(subjects), 'Stale review subject digest');
      requireThat(r.run_ids.every(id=>timestamp(evidence.runs.find(run=>run.id===id).finished_at)<=timestamp(r.timestamp)), 'Review predates execution');
      requireThat(['PASS','FAIL','PARTIAL','NOT_RUN'].includes(r.verdict), 'Invalid review verdict');
      requireThat(Array.isArray(r.findings), 'Missing review findings');
      for (const f of r.findings) {
        requireThat(object(f) && text(f.id) && !findings.has(f.id) && ['CRITICAL','HIGH','MEDIUM','LOW','INFO'].includes(f.severity) && typeof f.blocking==='boolean' && text(f.location) && text(f.rationale), 'Invalid/duplicate finding');
        strings(f.resolution_evidence,'finding resolution',false); findings.set(f.id,{finding:f,review:r});
        if (f.blocking && (r.stage === 'final' || !final)) requireThat(f.resolution_evidence.length>0, 'Open blocking finding '+f.id);
      }
      // An exception must be resolved through the existing governance mechanism;
      // an untrusted inline exception flag never substitutes for successful Spec.
      if (r.stage === 'final') requireThat(r.verdict==='PASS', 'Non-PASS review blocks completion: '+r.id);
      if (r.lane==='spec') requireThat(r.predecessor_spec_id===null, 'Spec review cannot have a predecessor cycle');
      if (r.lane==='code_quality') {
        const spec=ids.get(r.predecessor_spec_id);
        requireThat(spec && spec.lane==='spec' && spec.stage===r.stage && spec.verdict==='PASS' && timestamp(spec.timestamp)<=timestamp(r.timestamp), 'Code quality requires prior successful Spec review');
        requireThat(spec.subject_digest===r.subject_digest && equal(spec.task_ids,r.task_ids) && equal(spec.ac_ids,r.ac_ids), 'Quality/Spec subject or scope mismatch');
      }
    }
    for (const stage of (final ? ['early','final'] : ['early'])) for (const lane of ['spec','code_quality']) {
      requireThat(all.some(r=>r.stage===stage&&r.lane===lane), 'Missing '+stage+' '+lane+' review');
      for (const task of tasks) requireThat(all.some(r=>r.stage===stage&&r.lane===lane&&r.verdict==='PASS'&&r.task_ids.includes(task.id)), 'Unreviewed task '+task.id);
    }
    if (!final) return errors;
    for (const r of final.reviews) {
      strings(r.early_review_ids,'early review references');
      requireThat(r.early_review_ids.every(id=>early.reviews.some(e=>e.id===id&&timestamp(e.timestamp)<=timestamp(r.timestamp))), 'Invalid early review reference');
      requireThat(Array.isArray(r.finding_dispositions), 'Missing final finding dispositions');
      const expected=early.reviews.filter(e=>r.early_review_ids.includes(e.id)).flatMap(e=>e.findings.map(f=>f.id));
      strings(r.finding_dispositions.map(d=>d.finding_id),'finding disposition IDs',false);
      requireThat(equal([...expected].sort(),r.finding_dispositions.map(d=>d.finding_id).sort()), 'Missing/extra early finding disposition');
      for (const d of r.finding_dispositions) {
        requireThat(text(d.rationale), 'Missing disposition rationale'); strings(d.evidence_refs,'disposition evidence');
        requireThat(d.evidence_refs.every(id=>ids.has(id)||evidence.runs.some(run=>run.id===id)), 'Dangling disposition evidence');
        const original=findings.get(d.finding_id);
        if (original.finding.blocking) requireThat(d.evidence_refs.some(id=>{
          const accepted=ids.get(id);
          return accepted && accepted.lane==='spec' && accepted.verdict==='PASS' &&
            timestamp(accepted.timestamp)>timestamp(original.review.timestamp) && timestamp(accepted.timestamp)<=timestamp(r.timestamp) &&
            original.review.task_ids.every(task=>accepted.task_ids.includes(task));
        }), 'Blocking finding lacks a subsequent accepted Spec review');
      }
    }
    requireThat(early.reviews.every(e=>final.reviews.some(r=>r.early_review_ids.includes(e.id))), 'Final review omits early owner');
    requireThat(Array.isArray(final.coverage), 'Missing coverage');
    strings(final.coverage.map(c=>c.ac_id),'coverage ACs');
    requireThat(equal(final.coverage.map(c=>c.ac_id).sort(),[...acceptanceRefs].sort()), 'Coverage must match changed ACs exactly');
    for (const c of final.coverage) {
      requireThat(c.verdict==='PASS' && text(c.rationale), 'Unsupported coverage PASS');
      strings(c.run_ids,'coverage runs'); strings(c.test_refs,'coverage tests');
      const subjects=reviewSubjects(c.run_ids,evidence.runs);
      requireThat(c.test_refs.every(p=>subjects.some(s=>s.path===p&&s.kind==='test')), 'Misleading coverage test reference');
      requireThat(final.reviews.some(r=>r.lane==='spec'&&r.ac_ids.includes(c.ac_id)&&c.run_ids.every(id=>r.run_ids.includes(id))), 'Coverage absent from final Spec review');
    }
  } catch(e) {errors.push(e.message);}
  return errors;
}
Object.assign(module.exports,{subjectDigest,validateTddPairs,validateReviews});

function validateWorkflowEvidence({projectRoot,workflowRoot,workItemSlug,finalRequired=true}) {
  const errors=[];
  try {
    const {getWorkflowStepNotePath} = require('./workflow-gate-evidence-utils');
    const hosts={};
    for (const step of ['s06','s07','s08']) {
      const file=getWorkflowStepNotePath(workflowRoot,workItemSlug,step);
      hosts[step]={file,content:fs.existsSync(file)?fs.readFileSync(file,'utf8'):''};
      hosts[step].version=readEvidenceVersion(hosts[step].content);
    }
    const {loadTrustedApprovalReceipt,hasApprovedReceipt}=require('./workflow-trusted-approval-utils');
    const approval=loadTrustedApprovalReceipt({projectRoot,kind:'gate',workItemSlug,gate:'task_plan'});
    // Even removing every opt-in marker cannot bypass the signed plan digest.
    if (approval.receipt && hasApprovedReceipt(approval.receipt,approval.approvalRoot)) {
      requireThat(approval.receipt.artifact_sha256===sha256(hosts.s06.content), 'Approved task-plan receipt is stale (possible version downgrade)');
      requireThat(path.resolve(projectRoot,approval.receipt.artifact_ref)===path.resolve(hosts.s06.file), 'Approved task-plan receipt points to another host');
    }
    if (Object.values(hosts).every(h=>h.version===null)) return [];
    requireThat(hosts.s06.version===1 && hosts.s07.version===1 && (!finalRequired||hosts.s08.version===1), 'Evidence version mismatch or late opt-out');
    requireThat(hasApprovedReceipt(approval.receipt,approval.approvalRoot), 'Versioned evidence requires approved task-plan receipt');
    const {tasks,trace}=readTaskPlan(hosts.s06.content,hosts.s06.file,projectRoot);
    const acceptanceRefs=trace?.acceptance_refs || readJsonOwner(hosts.s06.content,'Traceability').acceptance_refs;
    strings(acceptanceRefs,'approved acceptance references');
    const evidence=readJsonOwner(hosts.s07.content,'Execution Evidence');
    const early=readJsonOwner(hosts.s07.content,'Targeted Review');
    const final=finalRequired?readJsonOwner(hosts.s08.content,'Review Findings'):null;
    const freshIds=[...new Set([...(evidence.tdd_pairs||[]).map(p=>p.green_run_id),...(final?.reviews||early.reviews||[]).flatMap(r=>r.run_ids||[]),...(final?.coverage||[]).flatMap(c=>c.run_ids||[])])];
    const records=validateRunRecords({projectRoot,workItemSlug,evidence,tasks,freshRunIds:freshIds});
    errors.push(...records.errors);
    if (!errors.length) {
      errors.push(...validateTddPairs({projectRoot,workItemSlug,evidence,tasks}));
      errors.push(...validateReviews({evidence,tasks,acceptanceRefs,early,final}));
    }
  } catch(e) {errors.push(e.message);}
  return errors.map(e=>'Execution evidence: '+e);
}
module.exports.validateWorkflowEvidence=validateWorkflowEvidence;
