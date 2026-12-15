---
artifact_id: "bound-claude-briefing-context.card"
artifact_family: "product-spec"
spec_type: "SPEC_CARD"
spec_status: "frozen"
spec_version: "0.1"
owner: "developer"
reviewers: ["ba", "qc"]
source_of_truth: true
linked_work_items: ["bound-claude-briefing-context"]
linked_crs: []
---

# Bound Claude briefing context

## Business Goal

```yaml
business_goal: "Deliver actionable valid context within the Claude character cap."
in_scope: ["Managed helper budget", "Selected-state preservation", "Lifecycle regression"]
out_scope: ["New public fields", "Live install/release", "Other hooks", "General memory"]
```

## Requirements

```yaml
requirements:
  - id: "REQ-001"
    description: "Hook JSON stays within 10000 UTF-16 units and 16384 outer bytes."
    provenance: "BASELINE"
    cr_required: false
  - id: "REQ-002"
    description: "Preserve selected continuity, canonical authority and direct/checkpoint compatibility."
    provenance: "BASELINE"
    cr_required: false
```

## Acceptance Criteria

```yaml
acceptance_criteria:
  - id: "AC-001"
    requirement: "REQ-001"
    description: "additionalContext parses as JSON, uses at most 10000 UTF-16 units; outer envelope remains within 16384 bytes excluding newline."
  - id: "AC-002"
    requirement: "REQ-002"
    description: "Optional inventory growth preserves selected slug/status/step, approval disclaimer, bounded blockers/actions and handoff source reference. Any reduction sets truncated=true."
  - id: "AC-003"
    requirement: "REQ-002"
    description: "Oversized individual fields and item sets retain explicit truncation/canonical-source fallback. No empty blockers, approval or completion are fabricated."
  - id: "AC-004"
    requirement: "REQ-002"
    description: "Direct raw CLI, missing context, source containment, item selection and silent PreCompact/SessionEnd remain compatible."
  - id: "AC-005"
    requirement: "REQ-001"
    description: "Exact RED/GREEN, lifecycle regression, workflow checks and isolated runtime qualification pass; protected sources stay unchanged."
```

## Behavior Scenarios

- SC-001 / AC-001, AC-002: many terminal reports inflate optional inventory; preserve bounded selected state and handoff while reducing output.
- SC-002 / AC-001, AC-003: escaped text, Vietnamese, astral symbols and long actions keep valid JSON and explicit source fallback.
- SC-003 / AC-004: zero/one/multiple active items and missing context retain existing selection and trust semantics.
- SC-004 / AC-004, AC-005: direct CLI remains raw JSON; isolated checkpoint hooks stay silent.

## Assumptions And Open Decisions

```yaml
assumptions:
  - id: "ASM-001"
    description: "UTF-16 length conservatively measures the documented cap; no environment override."
    owner: "developer"
open_decisions: []
```

## Spec Freeze

```yaml
status: "FROZEN"
authority: "ba"
decided_at: "2026-12-15T07:32:09.589992+00:00"
```

