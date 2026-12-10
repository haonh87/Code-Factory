---
artifact_id: "correct-readme-publication-status.card"
artifact_family: product-spec
spec_type: SPEC_CARD
spec_status: frozen
spec_version: "0.1"
owner: "developer"
reviewers: ["qc"]
source_of_truth: true
linked_work_items: ["correct-readme-publication-status"]
linked_crs: []
---

# Correct README publication status

## Business Goal
```yaml
business_goal: "Readers can identify and install the published v2.11.0 without contradictory candidate statements."
in_scope: ["README.md", "README.vi.md"]
out_scope: ["Runtime or command behavior", "Versioned release records and signed hosts", "Archive bytes and package version", "Other public documentation", "Publication, installation and broad language remediation"]
```

## Requirements
```yaml
requirements:
  - id: REQ-001
    description: "Current-facing root README facts must match the existing v2.11.0 release record in both languages."
    provenance: BASELINE
    cr_required: false
```

## Acceptance Criteria
```yaml
acceptance_criteria:
  - id: AC-001
    requirement: REQ-001
    description: "Both introductions state v2.11.0 is published on 2026-12-08; remove pending qualification/Release and unpublished claims for it."
  - id: AC-002
    requirement: REQ-001
    description: "Current introduction, onboarding, CLI-surface and install-example references use v2.11.0/workflow-bundle-2.11.0.tgz; current rollback is v2.10.2/48 and the release-record link resolves."
  - id: AC-003
    requirement: REQ-001
    description: "Preserve version-specific 2.9.0 scope, inherited SessionStart explanation, 10000-character limit and its historical evidence; keep authority and command behavior unchanged."
  - id: AC-004
    requirement: REQ-001
    description: "Only the two root README source files change; EN/VI facts agree, changed links resolve, UTF-8 and whitespace checks pass; original signed/released artifacts stay unchanged."
```

## Assumptions And Open Decisions
```yaml
assumptions:
  - id: ASM-001
    description: "Published metadata and the signed release record remain the factual authority; no new release decision is made."
    owner: "developer"
open_decisions: []
```

## Spec Freeze
```yaml
status: FROZEN
authority: "developer"
decided_at: "2026-12-10T02:57:03.686746+00:00"
```

Behavior scenarios are not applicable: this is a factual documentation correction.
