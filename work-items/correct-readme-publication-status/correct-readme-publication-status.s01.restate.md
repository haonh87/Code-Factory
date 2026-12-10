---
artifact_id: "correct-readme-publication-status.s01.restate"
artifact_family: workflow-step
work_item_slug: "correct-readme-publication-status"
step_id: "s01"
step_slug: "restate"
workflow_stage: discovery
work_item_type: BUG
delivery_context: brownfield
artifact_role: primary
artifact_kind: primary-note
source_of_truth: true
status: reviewed
governance_ref: "project-context/project-context.md"
governance_profile: default
governance_status: ALIGNED
checklist_refs:
  - "project-context/checklists/default.md"
change_id: ""
change_status: draft
spec_delta_refs: []
archive_status: not_ready
sdd_mode: light
spec_refs:
  card: "product-specs/cards/correct-readme-publication-status.md"
spec_status: frozen
planning_track: quick
execution_mode: agentic
execution_roles:
  - "developer"
  - "qc"
review_mode: self
artifact_shape: adaptive_v1
request_lane: documentation
workflow_required: true
routing_reasons:
  - "LANE_DOCUMENTATION"
  - "HUMAN_MATERIALIZATION_OVERRIDE"
escalation_reasons: []
role_reasons:
  developer:
    - "ROLE_DEVELOPER_BOUNDED_CHANGE"
  qc:
    - "ROLE_QC_DOD_VERIFICATION"
gate_reasons:
  task_plan:
    - "GATE_TASK_PLAN_BOUNDED_CHANGE"
  dod:
    - "GATE_DOD_TECHNICAL_CLOSEOUT"
adaptive_activation:
  source_version: "2.11.0"
  installed_versions:
    - "2.11.0"
    - "2.11.0"
  parity_passed: true
approval_gates:
  spec: "not_applicable"
  contract: "not_applicable"
  dor: "not_applicable"
  approach: "not_applicable"
  foundation: "not_applicable"
  task_plan: "required"
  uat: "not_applicable"
  release: "not_applicable"
  business_acceptance: "not_applicable"
  dod: "required"
role_signoffs:
  task_plan: ["developer"]
  dod: ["qc"]
gate_reviews:
  task_plan_reviewed_by: []
  task_plan_reviewed_at: ""
  dod_reviewed_by: []
  dod_reviewed_at: ""
content_skills:
  - "codex-workflow-chain"
  - "requirement-analysis"
  - "product-thinking"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts: []
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s01"
verification_owner: "qc"
---

# Clarify — published README facts

## Step Contract
```yaml
step_goal: "Prepare the user-accepted bounded CF-020 correction for independent admission and Task Plan review."
input_summary: ["User accepted continuation", "Master CF-020/P-PUBLIC handoff", "Published v2.11.0 record"]
output_summary: ["One candidate, complete acceptance/design/task packet and exact preview diff"]
done_when: ["Scope and lexical matches reviewed; concrete signing packet validated"]
owner: "developer"
```

## Governance Context
```yaml
governance_ref: "project-context/project-context.md"
applicable_principles: ["One owning child", "Documentation routing without release escalation", "Trusted admission and Task Plan before source edits"]
required_reviews: ["Maintainer admission/work-item", "Developer Task Plan", "QC DoD after verification"]
prohibited_actions: ["Inherit audit grants", "Modify signed hosts", "Rebuild or republish the release", "Self-sign approval"]
open_governance_questions: []
```

## Main Artifact
```yaml
raw_request: "accept; Tiếp tục"
restated_request: "Proceed with the proposed independent two-README publication correction, then continue audit residuals."
request_type: BUG
request_lane: documentation
user_problem_initial: "Root README says v2.11.0 is unpublished although it is publicly released."
business_context_initial: "CF-020/M10 CURRENT-doc parity"
scope_draft:
  in: ["README.md", "README.vi.md"]
  out: ["Other M7 language findings", "Runtime code", "Release or installation"]
constraints_initial: ["Base fea9604496852ab4c9acf789604316ea21c55f4a", "Existing worktrees and all signed evidence retained"]
assumptions_initial: []
open_questions_initial: []
dependencies_initial: ["Independent admission and Task Plan signatures"]
risks_initial: ["Accidentally rewriting historical version references; preserve historical sections explicitly"]
notes_for_step_2: "Business goal is owned by the Spec Card."
defect_source: IMPLEMENTATION
spec_impact: "Documentation only; no public behavior or contract change"
cr_required: false
```

## Admission Decisions Prepared

- `correct-light-router-vietnamese-guidance` owns a completed VI Light instruction omission; it does not own publication facts.
- `correct-workflow-authority-guidance` owns completed EN/VI authority wording; it does not own these README facts.
- `mcp-physical-root-containment` is a cancelled physical-containment intake, superseded by `mcp-root-containment`; neither owns documentation publication status.
- One coupled outcome is factual parity across the two root READMEs. No existing work item is reopened and no prior receipt is inherited.
- Source: exact base above, `docs/releases/workflow-bundle-v2.11.0.md`, independently read public release metadata on 2026-12-09. Latest user continuation was received 2026-12-10.

## Review Packet

The [exact diff](evidence/readme.patch) and [readiness packet](evidence/readiness-packet.json)
are proposed bytes only. README source remains unchanged. The Spec Card owns acceptance;
s04 owns readiness and s06 owns the recommended approach, tasks and verification.
Readiness routes only Task Plan, followed by QC DoD at completion. No extra Spec,
DoR, Approach or Release signature is requested for this adaptive documentation lane.

## Work Item Protocol
```yaml
protocol_status: DONE
approval_status: APPROVED
review_required: true
artifact_shape: adaptive_v1
request_lane: documentation
workflow_required: true
routing_reasons:
  - "LANE_DOCUMENTATION"
  - "HUMAN_MATERIALIZATION_OVERRIDE"
escalation_reasons: []
role_applicability:
  - "{\"role\":\"developer\",\"reasons\":[\"ROLE_DEVELOPER_BOUNDED_CHANGE\"]}"
  - "{\"role\":\"qc\",\"reasons\":[\"ROLE_QC_DOD_VERIFICATION\"]}"
gate_applicability:
  - "{\"gate\":\"task_plan\",\"reasons\":[\"GATE_TASK_PLAN_BOUNDED_CHANGE\"],\"reviewer_roles\":[\"developer\"]}"
  - "{\"gate\":\"dod\",\"reasons\":[\"GATE_DOD_TECHNICAL_CLOSEOUT\"],\"reviewer_roles\":[\"qc\"]}"
work_item_slug: "correct-readme-publication-status"
work_item_type: BUG
delivery_context: brownfield
workflow_root: "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/correct-readme-publication-status/work-items/correct-readme-publication-status"
current_step: "s08"
granted_write_paths:
  - "README.md"
  - "README.vi.md"
  - "work-items/correct-readme-publication-status/correct-readme-publication-status.s07.implementation.md"
  - "work-items/correct-readme-publication-status/correct-readme-publication-status.s08.verification.md"
  - "work-items/correct-readme-publication-status/evidence"
materialization_status: READY
bootstrap_gate_status: NOT_REQUIRED
bootstrap_gate_ref: ""
bootstrap_reviewed_by: ""
bootstrap_reviewed_at: ""
change_strategy: none
change_id: ""
decision_owner: "agent"
protocol_owner: "maintainer"
reviewed_by: "maintainer"
reviewed_at: "2026-12-10T02:57:12.326Z"
handoff_target: "archive-lifecycle"
last_transition_action: "close"
last_transition_at: "2026-12-10T04:33:36.894Z"
required_actions:
  - {"id":"se:af91816649586c950dc8fbcdf7cfccd527a21a4ec546a1d2c39b2c402a23e796","kind":"workflow_followup","text":"Archive the work item when all downstream lifecycle actions are complete."}
blockers: []
review_notes:
  - "Human accepted the exact two-README publication correction packet, four criteria and T1-T3. No publish/install/merge/push authority."
refs:
  - "work-items/correct-light-router-vietnamese-guidance"
  - "work-items/correct-workflow-authority-guidance"
  - "work-items/mcp-physical-root-containment"
  - "work-items/correct-readme-publication-status"
audit_events:
  - "REQUEST_CAPTURED"
  - "CANDIDATE_PROPOSED"
  - "SLUG_LOCKED"
  - "DEDUP_CONFIRMED"
  - "WORKFLOW_SCAFFOLDED"
  - "STEP_OPENED"
  - "WORK_ITEM_APPROVED"
  - "WORK_ITEM_ACTIVATED"
  - "VERIFICATION_CONFIRMED"
  - "DONE_CONFIRMED"
```

## Traceability
```yaml
upstream: ["CF-020/P-PUBLIC", "Master s07 accepted continuation"]
next_step: "Signed admission recovery, then Task Plan signing and exact-path activation"
```

## Session Handoff

PROPOSED, no production grants. Three exact lexical/scope admission dispositions remain.
The complete reviewed preview and authoring packet are being prepared before asking for
normal interactive signing. Never treat the user's continuation as a cryptographic receipt.


### Ready for normal Terminal signing — 2026-12-10T02:56:54.604814+00:00

Exact two-file patch dry-run, preview UTF-8/whitespace/local links and EN/VI factual review pass. Naming/governance, planning and SDD validators pass for all three draft notes. The Spec Card names developer as its future freeze authority but remains draft. See [preview validation](evidence/preview-validation.json), [exact diff](evidence/readme.patch), and [human signing launcher](evidence/Sign-README-Readiness.command). The launcher displays the patch, obtains explicit packet acceptance, runs supported admission operations and seals work-item/Task Plan through native interactive CLI. It does not handle approval secrets or activate source grants. Source README files remain byte-identical to the pinned base. Next action: human Terminal signatures, then independently verify receipts before exact-path activation.


### Human packet acceptance

Human accepted the exact packet at 2026-12-10T02:57:03.686746+00:00. The preceding draft handoff is historical. This content decision does not itself establish a trusted receipt or ACTIVE authority; verify the native CLI signatures before implementation.
