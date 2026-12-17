---
artifact_id: "release-workflow-bundle-v2-11-1.s04.acceptance-criteria"
artifact_family: workflow-step
work_item_slug: "release-workflow-bundle-v2-11-1"
step_id: "s04"
step_slug: "acceptance-criteria"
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
  - "definition-of-ready-gate"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "release-workflow-bundle-v2-11-1.s01.restate.md"
  - "release-workflow-bundle-v2-11-1.s02.business-goal.md"
  - "release-workflow-bundle-v2-11-1.s03.open-questions.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s04"
---

# Patch release 2.11.1 — s04

## Step Contract

```yaml
step_goal: "Prepare or verify the s04 release evidence"
input_summary:
  - "Pinned main and approved repair"
  - "User accepted release and selected scope"
output_summary:
  - "Canonical s04 artifact"
done_when:
  - "Evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Requirement Baseline

```yaml
status: "PARTIAL"
approved_spec_refs:
  - "product-specs/cards/release-workflow-bundle-v2-11-1.md"
approved_spec_digests:
  - "sha256:7b80dcf497dbf4afb54a4b2696e19c445864907b31a716c3ceae8852e202e2d6 product-specs/cards/release-workflow-bundle-v2-11-1.md"
decision_notes:
  - "Draft release criteria; actual human decision and signatures pending"
```

## Contract Baseline

```yaml
status: "NOT_APPLICABLE"
notes:
  - "Packaging the already approved repair; no new API/event/data contract"
```

## Existing System Baseline

```yaml
current_behavior_refs:
  - "work-items/bound-claude-briefing-context/bound-claude-briefing-context.s08.verification.md"
  - "docs/releases/workflow-bundle-v2.11.0.md"
impacted_surfaces:
  - "CLI package/current docs"
  - "GitHub release"
  - "Selected personal harnesses/project"
compatibility_constraints:
  - "Node >=18"
  - "48 managed skills"
  - "Direct CLI/checkpoint behavior unchanged"
  - "No support claims beyond evidence"
rollback_constraints:
  - "Keep immutable 2.11.0 plus 2.10.2"
  - "Explicit install for deliberate downgrade"
  - "Snapshot selected managed and unmanaged paths"
```

## Main Artifact

```yaml
acceptance_criteria:
  - id: "AC-R1"
    criterion: "The release starts at main 9ada64f9f45251b007237646e82d0f73ad27ecb8; the approved briefing helper and test remain byte-identical. Only enumerated release metadata, documentation and release-test expectations change."
    verification: "Git ancestry, changed-path review and source hashes"
  - id: "AC-R2"
    criterion: "One retained 2.11.1 archive is qualified on Node 18/22 for Codex/Claude global/project install, update and upgrade with exactly 48 managed skills per harness."
    verification: "Exact tarball SHA256, existing candidate/install-all smoke and payload inventory"
  - id: "AC-R3"
    criterion: "Core regression, pack audit, authoring/validators and all required PR/main CI checks pass on the reviewed source."
    verification: "Raw logs, exit codes and exact-head CI with payload parity"
  - id: "AC-R4"
    criterion: "Immutable v2.11.1 on the verified merge commit publishes the exact approved archive and SHA256SUMS; both public downloads match."
    verification: "Independent QC/Release receipts, tag identity, public SHA256 and download smoke"
  - id: "AC-R5"
    criterion: "Current EN/VI guidance describes bounded briefing and distinguishes candidate from published status; historical releases and signed gate hosts stay unchanged."
    verification: "UTF-8/link/EN-VI review and preserved hashes"
  - id: "AC-R6"
    criterion: "After publication update only the installed CLI, ~/.codex, ~/.claude and the root Code-Factory project through explicit managed scope; preserve unmanaged instructions, settings, skills, receipts and other registered projects."
    verification: "Before/after managed inventory, unmanaged hashes, explicit project-root and selected-target report"
  - id: "AC-R7"
    criterion: "A fresh Claude session in the root project reports actual loaded instruction sources, managed skill discovery and the bounded selected-work-item handoff; filesystem and subprocess results are separately labelled."
    verification: "Real CLI session identity/output plus hook envelope size and selected canonical state comparison; unavailable auth/runtime is reported as a blocker"
  - id: "AC-R8"
    criterion: "Retain verified immutable 2.11.0 and existing 2.10.2 rollback archives; prove upgrade and intentional restore in temporary homes before real update, with unmanaged bytes preserved."
    verification: "Exact 2.11.0 -> 2.11.1 -> 2.11.0 qualification and inherited 2.10.2 rollback smoke"
edge_cases:
  - "Existing tag/asset: stop; never replace"
  - "Changed source or digest: requalify and re-review"
  - "Failed real update: stop remaining targets and restore snapshot"
  - "Missing fresh-session evidence: keep AC-R7 open"
out_of_scope:
  - "GitHub Releases only; no npm publish"
  - "No new production behavior or additional skills"
  - "No broad project rollout"
  - "No rewriting historical records, tags, archives or trusted receipts"
  - "No branch/worktree cleanup"
  - "No delegated agents"
  - "Master M10 stays PARTIAL until all remaining evidence is complete"
```

## Definition of Ready

```yaml
work_item_slug: "release-workflow-bundle-v2-11-1"
status: "BLOCKED"
checks:
  restated_request_clear: "PASS"
  business_goal_clear: "PASS"
  scope_defined: "PASS"
  open_questions_non_blocking: "PASS"
  acceptance_criteria_testable: "PASS"
  dependencies_known: "PASS"
  verification_direction_present: "PASS"
blocking_gaps:
  - "Trusted readiness signatures pending"
accepted_assumptions:
  - "Selected target scope confirmed by user accept"
residual_risks:
  - "Live Claude authentication and custom hooks require preflight"
next_action: "Human accepts finalized Spec/DoR and seals independent trusted receipts"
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
