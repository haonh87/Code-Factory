---
artifact_id: "correct-readme-publication-status.s06.task-breakdown"
artifact_family: workflow-step
work_item_slug: "correct-readme-publication-status"
step_id: "s06"
step_slug: "task-breakdown"
workflow_stage: delivery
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
  task_plan_reviewed_by: ["developer"]
  task_plan_reviewed_at: "2026-12-10T02:57:03.686746+00:00"
  dod_reviewed_by: []
  dod_reviewed_at: ""
content_skills:
  - "codex-workflow-chain"
  - "task-breakdown-planner"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "correct-readme-publication-status.s04.acceptance-criteria.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s06"
verification_owner: "qc"
---

# Task Plan — correct published README facts

## Main Artifact
```yaml
tasks:
  - id: T1
    owner_role: developer
    objective: "Verify signed admission and Task Plan, then activate only the two source files and owning evidence/progress notes."
    paths_in_scope: ["README.md", "README.vi.md"]
    dependencies: []
    outputs_expected: ["Valid trusted authority; unchanged pinned baseline"]
    verification_hint: "Current receipt signature/host hashes and ACTIVE gate check return no errors."
  - id: T2
    owner_role: developer
    objective: "Apply the exact reviewed evidence/readme.patch to the two baseline README files."
    paths_in_scope: ["README.md", "README.vi.md"]
    dependencies: ["T1"]
    outputs_expected: ["AC-001/002 publication and current install facts; AC-003 historical content retained"]
    verification_hint: "git apply --check; compare source files to proposed hashes in readiness-packet.json."
  - id: T3
    owner_role: qc
    objective: "Review Spec compliance then prose quality, verify exact scope, links, EN/VI facts and UTF-8, prepare DoD handoff."
    paths_in_scope: ["README.md", "README.vi.md"]
    dependencies: ["T2"]
    outputs_expected: ["AC-001..004 evidence; exact two-file diff and no release mutation"]
    verification_hint: "git diff --check; byte diff against base; inspect links against tracked files; review both languages against the release record."
dependencies: ["Admission and Task Plan signatures before T1"]
handoff_points: ["QC DoD after verified prose correction; merge remains a separate action"]
```

## Option Analysis
```yaml
options:
  - "A: Correct only root README EN/VI against the published release record (recommended)."
  - "B: Sweep all public docs and translate missing skill references (deferred; different acceptance and owners)."
recommended_option: "A"
trade_offs: ["Closes this concrete contradiction without claiming all CF-020 or M7 findings resolved"]
```

## Technical Approach
```yaml
recommended_approach: "Apply evidence/readme.patch after exact base/preimage checks."
why: "The release is already verified; only factual prose is wrong."
boundaries: ["Two root README files", "No new software behavior", "No package/tag/release/install change"]
```

## Brownfield Impact Analysis
```yaml
impacted_modules: ["Public root onboarding documentation"]
compatibility_risks: ["Blind replacement could rewrite intentional historical versions; use reviewed contextual patch"]
migration_notes: []
rollback_notes: ["Revert only the eventual documentation commit"]
```

## Verification Plan

Use the exact proposed hashes and base SHA in [readiness-packet.json](evidence/readiness-packet.json).
The packet includes a dry-run patch result, links and UTF-8 review; recheck against actual
source after activation. Review EN/VI publication, archive and rollback facts side by side.
Keep 2.9.0 historical scope and SessionStart evidence. TDD, build and software unit tests
are not applicable to this factual prose change. No tests that merely mirror the edit.

## Governance Checks
```yaml
checklist_applied: ["project-context/checklists/default.md"]
checks: ["Only Task Plan is an applicable readiness gate", "Exact-path grants", "No inherited child authority"]
blocking_items: []
owner: "developer"
next_action: "Human reviews the exact packet in the normal signing terminal"
```

## Brownfield Delivery Plan
```yaml
regression_checkpoints: ["Only README.md and README.vi.md source diffs", "Historical sections preserved"]
compatibility_checkpoints: ["EN/VI factual parity with published record"]
migration_or_backfill_steps: []
rollback_or_restore_steps: ["Revert scoped documentation commit if needed"]
```

## SDD Traceability
```yaml
requirement_refs: ["REQ-001"]
acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004"]
task_refs: ["T1", "T2", "T3"]
test_refs: []
```

## Session Handoff

Complete proposed plan; source implementation has not started. Normal interactive admission,
work-item approval and Task Plan signature are the remaining readiness steps. Final QC DoD
is separate. Worktree stays retained; no merge, push, release or installation is authorized here.


### Human packet acceptance

Human accepted the exact packet at 2026-12-10T02:57:03.686746+00:00. The preceding draft handoff is historical. This content decision does not itself establish a trusted receipt or ACTIVE authority; verify the native CLI signatures before implementation.
