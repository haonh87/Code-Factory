---
artifact_id: "a5-release-integration.s04.acceptance-criteria"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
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
  - "requirement-analysis"
  - "step-goal-contract"
  - "definition-of-ready-gate"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "a5-release-integration.s01.restate.md"
  - "a5-release-integration.s02.business-goal.md"
  - "a5-release-integration.s03.open-questions.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s04"
---

# A5 release integration — s04

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s04"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s04 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Requirement Baseline
```yaml
status: "PARTIAL"
approved_spec_refs:
  - "product-specs/cards/a5-release-integration.md"
approved_spec_digests:
  - "product-specs/cards/a5-release-integration.md@sha256:65748b5ca4586ce2f2711e54d773da49376b568f50c0ac9f019f5c353659f785"
decision_notes:
  - "Concrete scope prepared; human review and receipt pending"
```

## Contract Baseline
```yaml
status: "NOT_APPLICABLE"
api_contract_refs: []
ux_contract_refs: []
notes:
  - "No new integration-time contract; carry the already approved opt-in A3-A4 contract and security fixes unchanged"
```

## Existing System Baseline
```yaml
current_behavior_refs:
  - "v2.10.2"
  - "evidence/source-inventory.json"
impacted_surfaces:
  - "Workflow validators, CLI, guidance, package runtime"
  - "MCP source/installers (repository source; not automatically bundled or installed)"
compatibility_constraints:
  - "Retain session-context/update fixes and legacy evidence authoring"
  - "Preserve every existing human authority/receipt boundary"
rollback_constraints:
  - "Keep verified 2.10.2 archive immutable; explicit sandbox reinstall/restore only"
```

## Main Artifact
```yaml
acceptance_criteria:
  - id: "AC-A5REL-001"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-001"
    verification: "Compare source inventory, child DoD signatures, merge ancestry and source hunks; run session-context and update regressions."
  - id: "AC-A5REL-002"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-002"
    verification: "Execution-evidence, capture, planning, SDD and validator-reference-containment suites pass; incomplete reviews and symlink/outside references remain rejected."
  - id: "AC-A5REL-003"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-003"
    verification: "CLI, helper, governance and trusted-receipt regressions plus canonical/runtime parity."
  - id: "AC-A5REL-004"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-004"
    verification: "NotebookLM, MCP installer/TOML and GitLab targeted suites; disclose unavailable PowerShell/native-platform coverage."
  - id: "AC-A5REL-005"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-005"
    verification: "Workflow unit, fixtures, pack audit, authoring smoke, syntax/UTF-8 and required GitHub checks pass on the candidate; any skip/failure has an explicit release disposition."
  - id: "AC-A5REL-006"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-006"
    verification: "Archive SHA-256 and file inventory; exact-archive smoke on both Node lines; sandboxed upgrade from downloaded verified 2.10.2 and restore to those same baseline bytes; preserve unmanaged sentinels."
  - id: "AC-A5REL-007"
    criterion: "Resolve product-specs/cards/a5-release-integration.md#AC-A5REL-007"
    verification: "Recheck original host and measured-evidence digests; s08 identifies exact source and archive and records remaining limitations. Publish only after applicable trusted DoD/Release receipts and final authorization."
edge_cases:
  - "Outside-root and symlink spec references"
  - "Missing/incomplete evidence reviews"
  - "Malformed config and inline lists"
  - "Wrong artifact digest"
  - "Unmanaged install files"
out_of_scope:
  - "Rewriting A5 measured results or rerunning pilot attempts"
  - "Installing into real global/project homes"
  - "Publishing, tagging or merging before the final qualified-artifact review"
  - "New feature or security redesign outside the six pinned source changes"
  - "Reissuing historical child signatures under a new project root"
done_when:
  - "All Card ACs verified and matching DoD/Release receipts recorded before promotion"
behavioral_invariants:
  - "No automatic human approval"
  - "No signed-history mutation"
```

## Governance Checks
```yaml
checklist_applied:
  - "project-context/checklists/strict.md"
checks:
  - "Single integrated release outcome; developer owns technical scope, QC verification, DevOps artifact/release"
  - "No new business rules, schema migration or delegated implementation"
blocking_items:
  - "Trusted readiness signatures pending"
owner: "developer"
next_action: "Review and sign the prepared readiness packet; then activate exact source and evidence paths."
```

## Definition of Ready
```yaml
status: "PARTIAL"
blockers:
  - "Trusted readiness signatures pending"
owners:
  - "developer"
  - "qc"
  - "devops"
notes:
  - "Scope and tests are concrete; readiness pass remains a human decision"
```
