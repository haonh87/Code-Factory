from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[3]
SLUG='bound-claude-briefing-context'
ITEM=ROOT/'work-items'/SLUG
E=ITEM/'evidence'
CARD='product-specs/cards/'+SLUG+'.md'
FENCE=chr(96)*3
def emit(data,indent=0):
    lines=[]; pad=' '*indent
    if isinstance(data,dict):
        for key,value in data.items():
            if isinstance(value,dict) or isinstance(value,list) and any(isinstance(x,dict) for x in value):
                lines.append(pad+key+':'); lines.extend(emit(value,indent+2))
            else: lines.append(pad+key+': '+json.dumps(value,ensure_ascii=False))
    elif isinstance(data,list):
        for value in data:
            if isinstance(value,dict):
                nested=emit(value,indent+2);lines.append(pad+'- '+nested[0].lstrip());lines.extend(nested[1:])
            else:lines.append(pad+'- '+json.dumps(value,ensure_ascii=False))
    return lines
def section(title,data):
    return '## '+title+'\n\n'+FENCE+'yaml\n'+'\n'.join(emit(data))+'\n'+FENCE+'\n\n'
def write_note(step,body):
    p=next(ITEM.glob(SLUG+'.'+step+'.*.md'));old=p.read_text()
    front=old.split('---',2)[1].replace('  card: ""','  card: "'+CARD+'"')
    protocol=re.search(r'(?ms)^## Work Item Protocol\n.*?(?=^## |\Z)',old)
    if step=='s01' and protocol:body+='\n'+protocol.group(0)
    p.chmod(p.stat().st_mode|0o200)
    p.write_text('---'+front+'---\n\n'+body)
review=(E/'readiness-review.txt').read_text()
ac=[]
for line in review.splitlines():
    if line.startswith('| AC-'):
        cells=[x.strip() for x in line.strip('|').split('|')]
        ac.append({'id':cells[0],'description':cells[1],'verify':cells[2]})
assert len(ac)==5
trace=section('SDD Traceability',dict(requirement_refs=['REQ-001','REQ-002'],acceptance_refs=[x['id'] for x in ac],task_refs=['T1','T2','T3','T4'],test_refs=['packages/workflow-bundle/test/project-context-lifecycle.test.js']))
checks=section('Governance Checks',dict(checklist_applied=['project-context/checklists/default.md'],checks=['Signed admission verified; bounded authoring only','No new JSON fields, CLI options or gate semantics','No source or install changes'],blocking_items=['Work-item and readiness signatures pending'],owner='developer',next_action='Review exact Card and s04/s06, finalize human content decisions, and seal native readiness before source activation.'))
s1='# Step 1 - Clarify\n\n'
s1+=section('Governance Context',dict(governance_ref='project-context/project-context.md',applicable_principles=['Canonical state and trusted receipts outrank briefing'],required_reviews=['Existing Light readiness gates','QC DoD after implementation'],prohibited_actions=['Inferring readiness from admission','Live install or release','Unrelated transcript access'],open_governance_questions=[]))
s1+=section('Artifact Chính',dict(raw_request='Follow the proposed audit sequence and continue the existing briefing correction.',restated_request='Bound Claude SessionStart additionalContext while preserving actionable selected state and existing direct/checkpoint compatibility.',request_type='BUG',request_lane='maintenance',user_problem_initial='Installed helper emits 14593 characters with truncated=false despite a 10000-character cap.',business_context_initial='M10 effective-discovery successor; reuse existing candidate.',scope_draft={'in':['Hook-only character budget','Selected state and explicit fallback','Lifecycle regression'],'out':['New public fields/options','Other hooks','Live install/release/merge','Broad memory or language remediation']},constraints_initial=['Base fea9604496852ab4c9acf789604316ea21c55f4a','Two source files unchanged at cached main d69c318','Preserve direct CLI and silent checkpoint','No subagents'],assumptions_initial=['Use conservative JavaScript UTF-16 length'],open_questions_initial=[],dependencies_initial=['Independent work-item/readiness receipts'],risks_initial=['Raw JSON slicing','Loss of selected blockers/actions during fallback'],notes_for_step_2='Goal, criteria and plan are concrete below and in the Card.',defect_source='IMPLEMENTATION',spec_impact='Restore documented transport bound without public-shape or authority changes.',cr_required=False))
s1+=section('Business Goal',dict(business_goal='Fresh Claude sessions receive valid actionable context without harness truncation.',success_metrics=['additionalContext <=10000 UTF-16 units','Outer envelope <=16384 bytes','Selected-state and compatibility cases pass'],non_goals=['Certify live Claude loading from file presence','Redesign memory']))
s1+=section('Open Questions',dict(open_questions=[],missing_inputs=[],conflicts=[]))
s1+='''## Admission And Evidence

All three native signed dispositions are retained in the protocol report. Native recovery
28cdbbf2-69e4-42cf-bf0e-08119e8f8700 completed on 2026-12-15, producing MATERIALIZED.
Predecessor boundaries and exact scope are in [the accepted review packet](evidence/readiness-review.txt).
The .md-to-.txt relocation preserved bytes and is recorded in evidence/review-path-migration.json.

The draft s01 mode was inconsistent with native authoring capability (allowed=true).
An exact permission repair and NOOP replay of the already signed operation restored the
native projection. This was not a new approval or source grant.

[Installed evidence](evidence/discovery.json), [RED reproducer](evidence/character-cap-repro.test.cjs),
[RED result](evidence/character-cap-red.json), and [isolated baseline](evidence/isolated-baseline.json)
establish the defect. The full existing lifecycle file passes 29/29 after supported runtime
generation in an isolated source copy. Live source/installs remain unchanged.

## Session Handoff

2026-12-15: admission complete and independently verified. Draft s01/s04/s06 and Spec Card
are prepared from the accepted packet. Work-item approval and readiness remain separate
pending native signatures. Next: human content review/signing, then independent receipt
verification and exact-path activation. Parent M10 remains PARTIAL; M7 FAIL and M11
opening requirements are unchanged.

'''+trace
write_note('s01',s1)
paths=['packages/workflow-bundle/scripts/workflow-session-context.js','packages/workflow-bundle/test/project-context-lifecycle.test.js']
s4='# Step 4 - Acceptance + DoR\n\n'
s4+=section('Existing System Baseline',dict(current_behavior_refs=['evidence/discovery.json','evidence/source-baseline.json','evidence/isolated-baseline.json'],impacted_surfaces=paths,compatibility_constraints=['Direct raw CLI','Existing hook envelope','Silent checkpoint','No trust upgrade'],rollback_constraints=['No live install/release','Revert exact source delta']))
s4+=section('Artifact Chính',dict(acceptance_criteria=ac,edge_cases=['ASCII context between 10001 and 16384','Quotes/backslashes/Vietnamese/astral Unicode','Oversized blocker/action','Zero/multiple active items','Missing or symlinked sources'],out_of_scope=['Live model execution','Global/project install','Other hooks or instructions','Release'],done_when=['Five ACs have direct evidence','Separate QC technical verification and human DoD'],behavioral_invariants=['Canonical sources and receipts remain authoritative','Start writes no protocol state','No slicing serialized JSON']))
s4+=checks+section('Definition of Ready',dict(status='PARTIAL',blockers=['Work-item and readiness signatures pending'],owners=['ba','developer','qc'],notes=['Technical inputs and verification are prepared; no human verdict inferred.']))
s4+=section('Spec Freeze',dict(status='PARTIAL',requirement_ids=['REQ-001','REQ-002'],accepted_assumptions=[],blockers=['Spec Card content decision pending']))+trace
write_note('s04',s4)
tasks=[]
for line in review.splitlines():
    if re.match(r'^\| T[1-4] \|', line):
        c=[x.strip() for x in line.strip('|').split('|')]
        ident=c[0]
        tasks.append({'id':ident,'title':c[2],'kind':{'T1':'TEST','T2':'IMPLEMENTATION','T3':'REVIEW','T4':'VERIFICATION'}[ident],'requirement_refs':['REQ-001','REQ-002'],'acceptance_refs':[x['id'] for x in ac],'owned_paths':paths if ident in ['T1','T2'] else ['work-items/'+SLUG+'/evidence','work-items/'+SLUG+'/'+SLUG+('.s07.implementation.md' if ident=='T3' else '.s08.verification.md')],'depends_on':[] if ident=='T1' else ['T'+str(int(ident[1])-1)],'detail':c[2],'verify':c[3]})
assert len(tasks)==4
s6='# Step 6 - Task Plan\n\n'+section('Artifact Chính',dict(tasks=tasks,dependencies=['Readiness/activation before source/test edits','T1 -> T2 -> T3 -> T4'],handoff_points=['Spec Compliance before Code Quality at T3','Human QC DoD after T4']))
s6+=section('Option Analysis',dict(options=[{'id':'A','description':'Lower the global byte cap and reuse blanket fallback','disposition':'Rejected: changes direct CLI and can discard selected state'},{'id':'B','description':'Hook-only character cap plus existing byte cap; reduce optional fields first','disposition':'Recommended'}],recommended_option='B',trade_offs=['Conservative UTF-16 count','Oversized individual fields need explicit source fallback']))
s6+=section('Technical Approach',dict(recommended_approach='Reduce structured optional inventory/context before selected state until both hook budgets fit; serialize after reduction.',why='A 16KiB-only cap permits 14593 characters.',boundaries=paths+['Existing fields/status enums/trust disclaimer']))
s6+=section('Brownfield Impact Analysis',dict(impacted_modules=['workflow-session-context render/serializeBriefing','project-context-lifecycle fixtures'],compatibility_risks=['Shared serializer affects direct mode unless gated','Fallback hides actionable state'],migration_notes=['No stored schema migration'],rollback_notes=['Revert exact source delta; no installed-copy change']))
s6+='## Verification Plan\n\nT1 RED precedes T2 GREEN. Keep byte-budget coverage and add character-cap cases. Run the entire lifecycle test file, pack audit, workflow validation, UTF-8 and diff checks. Runtime generation only in temporary qualification copies. Review actual AC evidence and source diff.\n\n'+checks
s6+=section('Brownfield Delivery Plan',dict(regression_checkpoints=['T1 RED','T2 GREEN','T3 full lifecycle/pack audit'],compatibility_checkpoints=['Direct CLI','Hook envelope','Silent checkpoint','Unicode/escaping','Containment'],migration_or_backfill_steps=[],rollback_or_restore_steps=['Revert exact source delta']))+trace
write_note('s06',s6)
front=dict(artifact_id=SLUG+'.card',artifact_family='product-spec',spec_type='SPEC_CARD',spec_status='draft',spec_version='0.1',owner='developer',reviewers=['ba','qc'],source_of_truth=True,linked_work_items=[SLUG],linked_crs=[])
card='---\n'+'\n'.join(emit(front))+'\n---\n\n# Bound Claude briefing context\n\n'
card+=section('Business Goal',dict(business_goal='Deliver actionable valid context within the Claude character cap.',in_scope=['Managed helper budget','Selected-state preservation','Lifecycle regression'],out_scope=['New public fields','Live install/release','Other hooks','General memory']))
card+=section('Requirements',dict(requirements=[{'id':'REQ-001','description':'Hook JSON stays within 10000 UTF-16 units and 16384 outer bytes.','provenance':'BASELINE','cr_required':False},{'id':'REQ-002','description':'Preserve selected continuity, canonical authority and direct/checkpoint compatibility.','provenance':'BASELINE','cr_required':False}]))
card+=section('Acceptance Criteria',dict(acceptance_criteria=[{'id':x['id'],'requirement':'REQ-001' if x['id'] in ['AC-001','AC-005'] else 'REQ-002','description':x['description']} for x in ac]))
card+='''## Behavior Scenarios

- SC-001 / AC-001, AC-002: many terminal reports inflate optional inventory; preserve bounded selected state and handoff while reducing output.
- SC-002 / AC-001, AC-003: escaped text, Vietnamese, astral symbols and long actions keep valid JSON and explicit source fallback.
- SC-003 / AC-004: zero/one/multiple active items and missing context retain existing selection and trust semantics.
- SC-004 / AC-004, AC-005: direct CLI remains raw JSON; isolated checkpoint hooks stay silent.

'''
card+=section('Assumptions And Open Decisions',dict(assumptions=[{'id':'ASM-001','description':'UTF-16 length conservatively measures the documented cap; no environment override.','owner':'developer'}],open_decisions=[]))
card+=section('Spec Freeze',dict(status='draft',authority='ba',decided_at=''))
target=ROOT/CARD;target.write_text(card)
print('Prepared three canonical draft notes and Spec Card; source and protocol report unchanged.')
