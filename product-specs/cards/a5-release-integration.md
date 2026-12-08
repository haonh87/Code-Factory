---
artifact_id: "a5-release-integration.card"
artifact_family: product-spec
spec_type: SPEC_CARD
spec_status: frozen
spec_version: "1.0"
owner: developer
reviewers: ["qc", "devops"]
source_of_truth: true
linked_work_items: ["a5-release-integration"]
linked_crs: []
---

# A5 integrated release candidate

Source: user instruction to complete A5 and conditionally package a release, followed by
“Tiếp tục” on 2026-12-08. Original A5 s08 defines R2-R5; R1 is separately DONE.
This Card owns the new integrated-candidate requirements. Existing approvals do not
stand in for this work item's readiness or eventual exact-artifact release receipts.

## Scope
```yaml
in_scope:
  - "R2 integration"
  - "R3 integrated qualification"
  - "R4 exact-archive preparation"
  - "R5 reviewable promotion handoff after qualification"
out_of_scope:
  - "Rewriting A5 measured results or rerunning pilot attempts"
  - "Installing into real global/project homes"
  - "Publishing, tagging or merging before the final qualified-artifact review"
  - "New feature or security redesign outside the six pinned source changes"
  - "Reissuing historical child signatures under a new project root"
```

## Business Goal
```yaml
business_goal: "Deliver the accepted A5 corrections together with completed evidence and security changes on the maintained release baseline."
success_measure: "All seven ACs have integrated-source or exact-archive evidence; no historical observations or signed gates rewritten."
```

## Acceptance Criteria
```yaml
acceptance_criteria:
  - id: AC-A5REL-001
    description: "Integrate the six pinned source commits onto freshly observed main while retaining all v2.10.2 session and update fixes."
    verification: "Compare source inventory, child DoD signatures, merge ancestry and source hunks; run session-context and update regressions."
  - id: AC-A5REL-002
    description: "Preserve both opt-in evidence validation and SEC-006 regular-file/physical-root containment, including legacy authoring."
    verification: "Execution-evidence, capture, planning, SDD and validator-reference-containment suites pass; incomplete reviews and symlink/outside references remain rejected."
  - id: AC-A5REL-003
    description: "Carry R1 explicit-root config discovery, inline/block evidence-list handling and EN/VI finalization guidance without changing human gate authority."
    verification: "CLI, helper, governance and trusted-receipt regressions plus canonical/runtime parity."
  - id: AC-A5REL-004
    description: "Integrate SEC-003 through SEC-005 without undoing pinned provisioning, atomic TOML encoding or directional remote policy."
    verification: "NotebookLM, MCP installer/TOML and GitLab targeted suites; disclose unavailable PowerShell/native-platform coverage."
  - id: AC-A5REL-005
    description: "Generate Codex/Claude runtimes from integrated canonical source and qualify the full supported CI test matrix."
    verification: "Workflow unit, fixtures, pack audit, authoring smoke, syntax/UTF-8 and required GitHub checks pass on the candidate; any skip/failure has an explicit release disposition."
  - id: AC-A5REL-006
    description: "Prepare proposed 2.11.0 metadata and one immutable archive, and test those exact bytes on Node 18/22 and Codex/Claude clean install, update, upgrade and rollback."
    verification: "Archive SHA-256 and file inventory; exact-archive smoke on both Node lines; sandboxed upgrade from downloaded verified 2.10.2 and restore to those same baseline bytes; preserve unmanaged sentinels."
  - id: AC-A5REL-007
    description: "Preserve original A5 and all child signed hosts; present concrete QC/Release evidence before promotion."
    verification: "Recheck original host and measured-evidence digests; s08 identifies exact source and archive and records remaining limitations. Publish only after applicable trusted DoD/Release receipts and final authorization."
```
