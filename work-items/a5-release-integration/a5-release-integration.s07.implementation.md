---
artifact_id: "a5-release-integration.s07.implementation"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
step_id: "s07"
step_slug: "implementation"
workflow_stage: delivery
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
  card: "product-specs/cards/a5-release-integration.md"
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
  - "implementation"
  - "worktree-discipline"
  - "review-discipline"
  - "delegation-discipline"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "a5-release-integration.s06.task-breakdown.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s07"
---

# A5 release integration — s07

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s07"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s07 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact
```yaml
implementation_status: "NOT_STARTED"
completed_tasks: []
remaining_tasks:
  - "T1"
  - "T2"
  - "T3"
  - "T4"
  - "T5"
  - "T6"
  - "T7"
  - "T8"
  - "T9"
  - "T10"
blockers:
  - "Readiness signatures pending"
follow_up_items:
  - "R5 final promotion after qualified-artifact approval"
```

## Implementation Notes
```yaml
worktree_target: "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/a5-release-candidate"
planning_track: "full"
risk_signals:
  - "Release integration"
  - "Shared source overlap"
  - "Multiple sessions"
worktree_decision: "REQUIRED"
decision_reason:
  - "Isolate from dirty main workspace and completed signed children"
isolation_strategy: {"branch_name": "integrate/a5-release-candidate", "worktree_path": "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/a5-release-candidate", "owned_paths": ["See s06 task paths"], "expected_duration": "Readiness through archive qualification"}
execution_guards:
  - "No child gate host edits"
  - "No release before exact-artifact approval"
skip_reason: ""
cleanup_preconditions:
  - "Completed QC/Release and recorded promotion or explicit cancellation"
notes_for_implementation: "Worktree is retained; no source mutation before activation."
```

## Session Handoff

2026-12-08: isolated candidate base 0ba639fd5717e9c77139160df7e6b8e37d29d1ef.
Fresh GitHub checks confirm main and v2.10.2; all seven upstream DoD signatures match
their current host bytes. Readiness packet is being authored. Implementation remains
NOT_STARTED. Main installed context helper cannot serve another worktree; use this
canonical note for continuation. Next action: validate packet and complete normal
human readiness signing, then independently verify/activate.

### Readiness preparation completed — 2026-12-08T02:43:20.936908+00:00

Card and s04-s06 are concrete and draft. Naming/governance and v1 task-plan validation
pass; synthetic reviewed-state checks also pass (evidence/readiness-validation.json),
with no actual approval inferred. Use block-style evidence lists because this baseline
precedes R1. All upstream DoD signatures were independently verified. Seven ACs map to
ten tasks covering six pinned source changes, integrated testing, 2.11.0 metadata,
Node18/22 exact-archive qualification and sandboxed upgrade/rollback. No production
files have changed. A normal-Terminal signer is prepared at evidence/Sign-A5-Release-Readiness.command.
It binds Card/s04-s06 and source hashes, disposes only the three named admission
concerns after actual human acceptance, resumes the persisted proposal, approves
the work item and signs four independent readiness receipts. Never run it with an
agent-supplied passphrase. After the user finishes: verify real receipt signatures
and host digests independently, then activate exact planned paths plus generated
runtime and owning evidence; execute T1-T10. Keep final publication gated by exact
artifact DoD/Release. Context checkpoint attempt returned: Installed helper cannot
read a different project root; this note owns the durable handoff.

### Activated — 2026-12-08

Actual human acceptance and normal-Terminal readiness completed at 03:54 UTC. Independent verification confirms work-item approval plus four valid, correctly role-bound and host-bound readiness receipts (evidence/readiness-verification.json). Supported CLI activated s07 with the exact planned paths and generated-runtime/evidence scope. Source integration reuses the completed child implementations and their recorded RED/GREEN evidence; each source patch is followed by its independent regression suite. Any integration-specific behavior correction requires a fresh reproducing failure before the fix. No new behavior is invented during composition. Next: T1-T6 in order, then candidate metadata and full integrated qualification.
