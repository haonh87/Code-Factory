---
artifact_id: "release-workflow-bundle-v2-11-1.s03.open-questions"
artifact_family: workflow-step
work_item_slug: "release-workflow-bundle-v2-11-1"
step_id: "s03"
step_slug: "open-questions"
workflow_stage: discovery
work_item_type: CHANGE
delivery_context: brownfield
artifact_role: primary
artifact_kind: primary-note
source_of_truth: true
status: draft
governance_ref: "project-context/project-context.md"
governance_profile: strict
governance_status: CHECKS_PENDING
checklist_refs:
  - "project-context/checklists/strict.md"
change_id: ""
change_status: draft
spec_delta_refs: []
archive_status: not_ready
sdd_mode: none
spec_refs:
  brd: ""
  srs: ""
  card: "product-specs/cards/release-workflow-bundle-v2-11-1.md"
spec_status: draft
planning_track: full
execution_mode: agentic
execution_roles: ["developer", "qc", "devops"]
review_mode: self
verification_owner: "qc"
approval_gates:
  spec: "required"
  contract: "not_applicable"
  foundation: "not_applicable"
  uat: "not_applicable"
  release: "required"
  business_acceptance: "not_applicable"
role_signoffs:
  spec: ["developer"]
  contract: []
  dor: ["qc"]
  approach: ["developer"]
  foundation: []
  task_plan: ["developer"]
  uat: []
  release: ["devops"]
  business_acceptance: []
  dod: ["qc"]
gate_reviews:
  spec_reviewed_by: []
  spec_reviewed_at: ""
  contract_reviewed_by: []
  contract_reviewed_at: ""
  dor_reviewed_by: []
  dor_reviewed_at: ""
  approach_reviewed_by: []
  approach_reviewed_at: ""
  foundation_reviewed_by: []
  foundation_reviewed_at: ""
  task_plan_reviewed_by: []
  task_plan_reviewed_at: ""
  uat_reviewed_by: []
  uat_reviewed_at: ""
  release_reviewed_by: []
  release_reviewed_at: ""
  business_acceptance_reviewed_by: []
  business_acceptance_reviewed_at: ""
  dod_reviewed_by: []
  dod_reviewed_at: ""
content_skills:
  - "codex-workflow-chain"
  - "ci-cd-release"
  - "requirement-analysis"
  - "step-goal-contract"
  - "input-readiness-assessor"
  - "step-goal-auditor"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "release-workflow-bundle-v2-11-1.s01.restate.md"
  - "release-workflow-bundle-v2-11-1.s02.business-goal.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s03"
---

# Patch release 2.11.1 — s03

## Step Contract

```yaml
step_goal: "Prepare or verify the s03 release evidence"
input_summary:
  - "Pinned main and approved repair"
  - "User accepted release and selected scope"
output_summary:
  - "Canonical s03 artifact"
done_when:
  - "Evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact

```yaml
open_questions: []
resolved_decisions:
  - "Patch 2.11.1 from integrated main"
  - "GitHub release channel unchanged"
  - "Selected rollout: global CLI, Codex home, Claude home, root Code-Factory project; user accept on 2026-12-16"
  - "No new behavior beyond approved repair"
known_risks:
  - "Auth or CLI availability may block live Claude verification"
  - "Global/custom hooks may invoke unrelated project behavior; inspect before launch and record any isolation"
  - "Version bump helper chooses outermost repository by default; always pass explicit --repo-root for this nested worktree"
  - "Existing release assertions pin 2.11.0 and must be narrowly updated"
  - "Signed closeout host must bind committed delivery before native seal"
next_action: "Finalize the concrete readiness packet; do not claim these anticipated checks already pass."
```

## Governance Checks

```yaml
checklist_applied:
  - "project-context/checklists/strict.md"
checks:
  - "User accepted patch release and selected-target update"
  - "Source repair is DONE and integrated"
  - "Immutable artifact promotion"
  - "QC/DevOps signatures required"
  - "One release outcome; completed older releases are provenance only"
blocking_items:
  - "Trusted readiness signatures pending"
owner: "devops"
next_action: "Review admission and readiness packet, then sign native receipts before activation"
```

## Execution Topology

```yaml
mode: "agentic"
coordinator: "Codex"
verification_owner: "qc"
review_mode: "self"
human_authorities:
  - "maintainer: admission/work item"
  - "developer: Spec/Approach/Task Plan"
  - "qc: DoR/DoD"
  - "devops: Release"
delegation: "none"
```

## Traceability

```yaml
source_refs:
  - "work-items/bound-claude-briefing-context/bound-claude-briefing-context.s08.verification.md"
  - "docs/releases/workflow-bundle-v2.11.0.md"
  - "product-specs/cards/release-workflow-bundle-v2-11-1.md"
acceptance_refs:
  - "AC-R1"
  - "AC-R2"
  - "AC-R3"
  - "AC-R4"
  - "AC-R5"
  - "AC-R6"
  - "AC-R7"
  - "AC-R8"
parent: "code-factory-holistic-audit-remediation / s07 / M10"
history_authority: "Canonical artifacts only; history/cache are hints"
```

## Session Handoff

2026-12-16: Draft release packet prepared from 9ada64f9f45251b007237646e82d0f73ad27ecb8. Native admission/readiness signatures are pending. No version bump, candidate, publication, installation or live session has occurred.
