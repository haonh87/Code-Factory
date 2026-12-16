---
artifact_id: "bound-claude-briefing-context.s06.task-breakdown"
artifact_family: workflow-step
work_item_slug: "bound-claude-briefing-context"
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
  card: "product-specs/cards/bound-claude-briefing-context.md"
spec_status: frozen
planning_track: quick
execution_mode: agentic
review_mode: self
approval_gates:
  spec: "required"
role_signoffs:
  spec: []
  dor: []
  approach: ["developer"]
  task_plan: ["developer"]
  dod: []
gate_reviews:
  spec_reviewed_by: []
  spec_reviewed_at: ""
  dor_reviewed_by: []
  dor_reviewed_at: ""
  approach_reviewed_by: ["developer"]
  approach_reviewed_at: "2026-12-15T07:32:09.589992+00:00"
  task_plan_reviewed_by: ["developer"]
  task_plan_reviewed_at: "2026-12-15T07:32:09.589992+00:00"
  dod_reviewed_by: []
  dod_reviewed_at: ""
content_skills:
  - "codex-workflow-chain"
  - "task-breakdown-planner"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "bound-claude-briefing-context.s04.acceptance-criteria.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s06"
---

# Step 6 - Task Plan

## Artifact Chính

```yaml
tasks:
  - id: "T1"
    title: "Add canonical character-cap and selected-state regressions to project-context-lifecycle.test.js, using the evidence fixture as a starting point."
    kind: "TEST"
    requirement_refs: ["REQ-001", "REQ-002"]
    acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004", "AC-005"]
    owned_paths: ["packages/workflow-bundle/scripts/workflow-session-context.js", "packages/workflow-bundle/test/project-context-lifecycle.test.js"]
    depends_on: []
    detail: "Add canonical character-cap and selected-state regressions to project-context-lifecycle.test.js, using the evidence fixture as a starting point."
    verify: "Run node --test packages/workflow-bundle/test/project-context-lifecycle.test.js; record assertion-based RED before source edits."
  - id: "T2"
    title: "Change workflow-session-context.js only, with hook-specific reductions; extend focused edge cases in the same test file."
    kind: "IMPLEMENTATION"
    requirement_refs: ["REQ-001", "REQ-002"]
    acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004", "AC-005"]
    owned_paths: ["packages/workflow-bundle/scripts/workflow-session-context.js", "packages/workflow-bundle/test/project-context-lifecycle.test.js"]
    depends_on: ["T1"]
    detail: "Change workflow-session-context.js only, with hook-specific reductions; extend focused edge cases in the same test file."
    verify: "Same test command GREEN; check all AC-001..004 cases."
  - id: "T3"
    title: "Review Spec Compliance before Code Quality; run complete lifecycle file and pack audit. Generate runtime only in a temporary source copy."
    kind: "REVIEW"
    requirement_refs: ["REQ-001", "REQ-002"]
    acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004", "AC-005"]
    owned_paths: ["work-items/bound-claude-briefing-context/evidence", "work-items/bound-claude-briefing-context/bound-claude-briefing-context.s07.implementation.md"]
    depends_on: ["T2"]
    detail: "Review Spec Compliance before Code Quality; run complete lifecycle file and pack audit. Generate runtime only in a temporary source copy."
    verify: "node packages/workflow-bundle/scripts/audit-workflow-pack.js --repo-root .; supported runtime parity check; UTF-8 and git diff --check."
  - id: "T4"
    title: "Bind exact source and test identities, command results and AC coverage in child s08; prepare human QC DoD."
    kind: "VERIFICATION"
    requirement_refs: ["REQ-001", "REQ-002"]
    acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004", "AC-005"]
    owned_paths: ["work-items/bound-claude-briefing-context/evidence", "work-items/bound-claude-briefing-context/bound-claude-briefing-context.s08.verification.md"]
    depends_on: ["T3"]
    detail: "Bind exact source and test identities, command results and AC coverage in child s08; prepare human QC DoD."
    verify: "Scoped naming/governance/planning/SDD validation and frozen-host preservation."
dependencies: ["Readiness/activation before source/test edits", "T1 -> T2 -> T3 -> T4"]
handoff_points: ["Spec Compliance before Code Quality at T3", "Human QC DoD after T4"]
```

## Option Analysis

```yaml
options:
  - id: "A"
    description: "Lower the global byte cap and reuse blanket fallback"
    disposition: "Rejected: changes direct CLI and can discard selected state"
  - id: "B"
    description: "Hook-only character cap plus existing byte cap; reduce optional fields first"
    disposition: "Recommended"
recommended_option: "B"
trade_offs: ["Conservative UTF-16 count", "Oversized individual fields need explicit source fallback"]
```

## Technical Approach

```yaml
recommended_approach: "Reduce structured optional inventory/context before selected state until both hook budgets fit; serialize after reduction."
why: "A 16KiB-only cap permits 14593 characters."
boundaries: ["packages/workflow-bundle/scripts/workflow-session-context.js", "packages/workflow-bundle/test/project-context-lifecycle.test.js", "Existing fields/status enums/trust disclaimer"]
```

## Brownfield Impact Analysis

```yaml
impacted_modules: ["workflow-session-context render/serializeBriefing", "project-context-lifecycle fixtures"]
compatibility_risks: ["Shared serializer affects direct mode unless gated", "Fallback hides actionable state"]
migration_notes: ["No stored schema migration"]
rollback_notes: ["Revert exact source delta; no installed-copy change"]
```

## Verification Plan

T1 RED precedes T2 GREEN. Keep byte-budget coverage and add character-cap cases. Run the entire lifecycle test file, pack audit, workflow validation, UTF-8 and diff checks. Runtime generation only in temporary qualification copies. Review actual AC evidence and source diff.

## Governance Checks

```yaml
checklist_applied: ["project-context/checklists/default.md"]
checks: ["Signed admission verified; bounded authoring only", "No new JSON fields, CLI options or gate semantics", "No source or install changes"]
blocking_items: []
owner: "developer"
next_action: "Review exact Card and s04/s06, finalize human content decisions, and seal native readiness before source activation."
```

## Brownfield Delivery Plan

```yaml
regression_checkpoints: ["T1 RED", "T2 GREEN", "T3 full lifecycle/pack audit"]
compatibility_checkpoints: ["Direct CLI", "Hook envelope", "Silent checkpoint", "Unicode/escaping", "Containment"]
migration_or_backfill_steps: []
rollback_or_restore_steps: ["Revert exact source delta"]
```

## SDD Traceability

```yaml
requirement_refs: ["REQ-001", "REQ-002"]
acceptance_refs: ["AC-001", "AC-002", "AC-003", "AC-004", "AC-005"]
task_refs: ["T1", "T2", "T3", "T4"]
test_refs: ["packages/workflow-bundle/test/project-context-lifecycle.test.js"]
```


### Human content decision

The human accepted this exact readiness packet at 2026-12-15T07:32:09.589992+00:00. Native signatures are independently verified before activation; admission alone grants no implementation authority.
