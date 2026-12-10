---
artifact_id: "correct-readme-publication-status.s04.acceptance-criteria"
artifact_family: workflow-step
work_item_slug: "correct-readme-publication-status"
step_id: "s04"
step_slug: "acceptance-criteria"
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
  - "step-goal-contract"
  - "definition-of-ready-gate"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "correct-readme-publication-status.s01.restate.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s04"
verification_owner: "qc"
---

# Acceptance and readiness

## Existing System Baseline
```yaml
current_behavior_refs: ["docs/releases/workflow-bundle-v2.11.0.md", "evidence/readme.patch"]
impacted_surfaces: ["README.md", "README.vi.md"]
compatibility_constraints: ["Retain all command semantics and historical claims"]
rollback_constraints: ["Revert only the eventual README correction; never alter release/tag/install state"]
```

## Main Artifact
```yaml
acceptance_criteria_ref: "product-specs/cards/correct-readme-publication-status.md#Acceptance Criteria"
acceptance_criteria: ["AC-001", "AC-002", "AC-003", "AC-004"]
edge_cases: ["Historical 2.9.0 and SessionStart evidence references are intentional", "Published archive retains its original README snapshot"]
out_of_scope: ["Other public pages", "Eight missing VI counterparts", "Runtime/policy fixes"]
done_when: ["All four criteria verified against exact diff", "Separate QC DoD and supported close"]
behavioral_invariants: ["No executable source or trusted authority changes"]
```

## Governance Checks
```yaml
checklist_applied: ["project-context/checklists/default.md"]
checks: ["Adaptive documentation lane", "Exact two-file scope", "Published identity already established"]
blocking_items: []
owner: "developer"
next_action: "Review exact packet and sign only applicable authoring authority"
```

## Definition of Ready
```yaml
status: READY
blockers: []
owners: ["maintainer", "developer"]
notes: ["Content is reviewable; no source implementation is open"]
```

## Spec Freeze
```yaml
status: APPROVED
requirement_ids: ["REQ-001"]
accepted_assumptions: ["Published release record is the existing factual authority"]
blockers: []
```

## SDD Traceability
```yaml
requirement_refs: ["REQ-001"]
acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004"]
task_refs: ["T1", "T2", "T3"]
test_refs: []
```

## Session Handoff

Prepared criteria; adaptive Spec/DoR signatures are not applicable. The Task Plan remains
pending. No software tests are required for factual prose; exact-byte scope, link, EN/VI
fact review and encoding checks are the verification path.


### Human packet acceptance

Human accepted the exact packet at 2026-12-10T02:57:03.686746+00:00. The preceding draft handoff is historical. This content decision does not itself establish a trusted receipt or ACTIVE authority; verify the native CLI signatures before implementation.
