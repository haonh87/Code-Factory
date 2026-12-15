---
artifact_id: "bound-claude-briefing-context.s04.acceptance-criteria"
artifact_family: workflow-step
work_item_slug: "bound-claude-briefing-context"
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
  card: "product-specs/cards/bound-claude-briefing-context.md"
spec_status: frozen
planning_track: quick
execution_mode: agentic
review_mode: self
approval_gates:
  spec: "required"
role_signoffs:
  spec: ["ba"]
  dor: ["qc"]
  approach: []
  task_plan: []
  dod: []
gate_reviews:
  spec_reviewed_by: ["ba"]
  spec_reviewed_at: "2026-12-15T07:32:09.589992+00:00"
  dor_reviewed_by: ["qc"]
  dor_reviewed_at: "2026-12-15T07:32:09.589992+00:00"
  approach_reviewed_by: []
  approach_reviewed_at: ""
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
  - "bound-claude-briefing-context.s01.restate.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s04"
---

# Step 4 - Acceptance + DoR

## Existing System Baseline

```yaml
current_behavior_refs: ["evidence/discovery.json", "evidence/source-baseline.json", "evidence/isolated-baseline.json"]
impacted_surfaces: ["packages/workflow-bundle/scripts/workflow-session-context.js", "packages/workflow-bundle/test/project-context-lifecycle.test.js"]
compatibility_constraints: ["Direct raw CLI", "Existing hook envelope", "Silent checkpoint", "No trust upgrade"]
rollback_constraints: ["No live install/release", "Revert exact source delta"]
```

## Artifact Chính

```yaml
acceptance_criteria:
  - id: "AC-001"
    description: "additionalContext parses as JSON, uses at most 10000 UTF-16 units; outer envelope remains within 16384 bytes excluding newline."
    verify: "ASCII 10001–16384 range, quote/backslash, Vietnamese and astral-symbol fixtures across startup/resume/clear/compact."
  - id: "AC-002"
    description: "Optional inventory growth preserves selected slug/status/step, approval disclaimer, bounded blockers/actions and handoff source reference. Any reduction sets truncated=true."
    verify: "Large terminal-report inventory with a bounded selected item; compare exact selected fields before/after."
  - id: "AC-003"
    description: "Oversized individual fields and item sets retain explicit truncation/canonical-source fallback. No empty blockers, approval or completion are fabricated."
    verify: "Long blocker/action/handoff and multiple active items; check existing missing/selection/fallback states."
  - id: "AC-004"
    description: "Direct raw CLI, missing context, source containment, item selection and silent PreCompact/SessionEnd remain compatible."
    verify: "Existing lifecycle tests plus negative cross-root/symlink fixtures."
  - id: "AC-005"
    description: "Exact RED/GREEN, lifecycle regression, workflow checks and isolated runtime qualification pass; protected sources stay unchanged."
    verify: "Source/test hashes, commands/cwd/environment/exit codes/logs and separate review verdicts."
edge_cases: ["ASCII context between 10001 and 16384", "Quotes/backslashes/Vietnamese/astral Unicode", "Oversized blocker/action", "Zero/multiple active items", "Missing or symlinked sources"]
out_of_scope: ["Live model execution", "Global/project install", "Other hooks or instructions", "Release"]
done_when: ["Five ACs have direct evidence", "Separate QC technical verification and human DoD"]
behavioral_invariants: ["Canonical sources and receipts remain authoritative", "Start writes no protocol state", "No slicing serialized JSON"]
```

## Governance Checks

```yaml
checklist_applied: ["project-context/checklists/default.md"]
checks: ["Signed admission verified; bounded authoring only", "No new JSON fields, CLI options or gate semantics", "No source or install changes"]
blocking_items: []
owner: "developer"
next_action: "Review exact Card and s04/s06, finalize human content decisions, and seal native readiness before source activation."
```

## Definition of Ready

```yaml
status: "READY"
blockers: []
owners: ["ba", "developer", "qc"]
notes: ["Technical inputs and verification are prepared; no human verdict inferred."]
```

## Spec Freeze

```yaml
status: "APPROVED"
requirement_ids: ["REQ-001", "REQ-002"]
accepted_assumptions: []
blockers: []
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
