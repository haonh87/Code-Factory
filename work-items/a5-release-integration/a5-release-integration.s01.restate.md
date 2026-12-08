---
artifact_id: "a5-release-integration.s01.restate"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
step_id: "s01"
step_slug: "restate"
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
  - "product-thinking"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts: []
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s01"
---

# A5 release integration — s01

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s01"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s01 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact
```yaml
raw_request: "làm theo đề xuất hoàn thiện A5, nếu đóng gói bản release hãy làm; Tiếp tục"
restated_request: "Prepare and qualify one integrated candidate from verified main and the six completed source changes."
request_type: "CHANGE"
business_context: "A5 research and R1 are DONE; wider release is HOLD pending R2-R5."
scope_in:
  - "product-specs/cards/a5-release-integration.md"
scope_out:
  - "Rewriting A5 measured results or rerunning pilot attempts"
  - "Installing into real global/project homes"
  - "Publishing, tagging or merging before the final qualified-artifact review"
  - "New feature or security redesign outside the six pinned source changes"
  - "Reissuing historical child signatures under a new project root"
open_questions: []
assumptions:
  - "Propose 2.11.0 for additive opt-in evidence support"
  - "Remote main is rechecked before final merge"
  - "Existing build/test stack and Node18/22 matrix retained"
dependencies:
  - "Independent child signatures and pinned commits"
  - "New readiness receipts"
risks_initial:
  - "Shared validator and installer overlaps"
  - "Read-only fixture modes can affect tests"
  - "CI availability and archive identity"
acceptance_criteria_draft:
  - "AC-A5REL-001"
  - "AC-A5REL-002"
  - "AC-A5REL-003"
  - "AC-A5REL-004"
  - "AC-A5REL-005"
  - "AC-A5REL-006"
  - "AC-A5REL-007"
notes_for_next_step: "Read s04-s06; no implementation until readiness is signed."
```

## Governance Context
```yaml
governance_ref: "project-context/project-context.md"
applicable_principles:
  - "Spec before code"
  - "Immutable history and artifact"
  - "Human receipts"
required_reviews:
  - "developer"
  - "qc"
  - "devops"
prohibited_actions:
  - "Rewriting A5 measured results or rerunning pilot attempts"
  - "Installing into real global/project homes"
  - "Publishing, tagging or merging before the final qualified-artifact review"
  - "New feature or security redesign outside the six pinned source changes"
  - "Reissuing historical child signatures under a new project root"
open_governance_questions: []
```

## Admission Review

One outcome: an integrated, qualified archive. Existing lexical matches are distinct:
`integrate-design-checklists-into-sa-ta` owns earlier architecture checklists;
`closeout-bundle-legacy-dod-compatibility` owns approval compatibility;
`fix-update-source-resolution` owns the completed fix already in v2.10.2.
The latter remains protected by regression tests. Their states and source reports
are checked in the preparation evidence; none is reused or reopened.

## Session Handoff

Authoring only, isolated on verified main. Admission dispositions and readiness receipts
are pending. Draft notes do not authorize implementation. See s06 for exact paths.

## Work Item Protocol
```yaml
protocol_status: VERIFIED
approval_status: APPROVED
review_required: true
work_item_slug: "a5-release-integration"
work_item_type: CHANGE
delivery_context: brownfield
workflow_root: "/Users/haonguyen87/Documents/workspaces/personal/projects/RnD-AI/Code-Factory/.worktrees/a5-release-candidate/work-items/a5-release-integration"
current_step: "s08"
granted_write_paths:
  - ".github/workflows/workflow-guardrails.yml"
  - "README.md"
  - "README.vi.md"
  - "adapters/mcp/README.md"
  - "adapters/mcp/install-github-push.ps1"
  - "adapters/mcp/install-github-push.sh"
  - "adapters/mcp/install-gitlab.ps1"
  - "adapters/mcp/install-gitlab.sh"
  - "adapters/mcp/install-notebooklm.ps1"
  - "adapters/mcp/install-notebooklm.sh"
  - "adapters/mcp/install-session-search.ps1"
  - "adapters/mcp/install-session-search.sh"
  - "adapters/mcp/lib/config-toml.cjs"
  - "adapters/mcp/lib/vendor/README.md"
  - "adapters/mcp/lib/vendor/smol-toml.LICENSE"
  - "adapters/mcp/lib/vendor/smol-toml.cjs"
  - "adapters/mcp/test/config-toml.test.cjs"
  - "adapters/mcp/test/installers.test.cjs"
  - "docs/publish-surface.md"
  - "docs/release/community-pack-readme.md"
  - "docs/release/community-pack-readme.vi.md"
  - "docs/releases/workflow-bundle-v2.11.0.md"
  - "docs/workflow-bundle-quickstart.md"
  - "mcp/gitlab/README.md"
  - "mcp/gitlab/src/core.js"
  - "mcp/gitlab/test/core.test.js"
  - "mcp/gitlab/test/remote-policy.test.js"
  - "mcp/notebooklm/README.md"
  - "mcp/notebooklm/src/core.js"
  - "mcp/notebooklm/src/index.js"
  - "mcp/notebooklm/src/provision.js"
  - "mcp/notebooklm/test/core.test.js"
  - "mcp/notebooklm/test/installer.test.js"
  - "mcp/notebooklm/test/launcher.test.js"
  - "mcp/notebooklm/test/provision.test.js"
  - "packages/workflow-bundle/README.md"
  - "packages/workflow-bundle/bin/wfc.js"
  - "packages/workflow-bundle/package.json"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/implementation/SKILL.md"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/implementation/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/review-discipline/SKILL.md"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/review-discipline/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/testing/SKILL.md"
  - "packages/workflow-bundle/runtime/claude/skills/delivery/testing/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/claude/skills/guardrails/definition-of-done-gate/SKILL.md"
  - "packages/workflow-bundle/runtime/claude/skills/guardrails/definition-of-done-gate/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/claude/skills/orchestration/codex-workflow-chain/references/spec-driven-development.md"
  - "packages/workflow-bundle/runtime/claude/skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/implementation/SKILL.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/implementation/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/review-discipline/SKILL.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/review-discipline/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/testing/SKILL.md"
  - "packages/workflow-bundle/runtime/codex/skills/delivery/testing/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/codex/skills/guardrails/definition-of-done-gate/SKILL.md"
  - "packages/workflow-bundle/runtime/codex/skills/guardrails/definition-of-done-gate/SKILL.vi.md"
  - "packages/workflow-bundle/runtime/codex/skills/orchestration/codex-workflow-chain/references/spec-driven-development.md"
  - "packages/workflow-bundle/runtime/codex/skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md"
  - "packages/workflow-bundle/scripts/capture-workflow-execution.js"
  - "packages/workflow-bundle/scripts/validate-workflow-change.js"
  - "packages/workflow-bundle/scripts/validate-workflow-governance.js"
  - "packages/workflow-bundle/scripts/validate-workflow-sdd.js"
  - "packages/workflow-bundle/scripts/workflow-execution-evidence.js"
  - "packages/workflow-bundle/scripts/workflow-gate-evidence-utils.js"
  - "packages/workflow-bundle/scripts/workflow-reference-path.js"
  - "packages/workflow-bundle/scripts/workflow-step-definitions.js"
  - "packages/workflow-bundle/test/capture-workflow-execution.test.js"
  - "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js"
  - "packages/workflow-bundle/test/release-install-all-smoke.test.js"
  - "packages/workflow-bundle/test/release-rollback-smoke.test.js"
  - "packages/workflow-bundle/test/release-surface.test.js"
  - "packages/workflow-bundle/test/scaffold-workflow.test.js"
  - "packages/workflow-bundle/test/validate-workflow-governance.test.js"
  - "packages/workflow-bundle/test/validator-reference-containment.test.js"
  - "packages/workflow-bundle/test/wfc.test.js"
  - "packages/workflow-bundle/test/workflow-execution-evidence.test.js"
  - "packages/workflow-bundle/test/workflow-gate-evidence-utils.test.js"
  - "packages/workflow-bundle/workflow-bundle.manifest.json"
  - "skills/delivery/implementation/SKILL.md"
  - "skills/delivery/implementation/SKILL.vi.md"
  - "skills/delivery/review-discipline/SKILL.md"
  - "skills/delivery/review-discipline/SKILL.vi.md"
  - "skills/delivery/testing/SKILL.md"
  - "skills/delivery/testing/SKILL.vi.md"
  - "skills/guardrails/definition-of-done-gate/SKILL.md"
  - "skills/guardrails/definition-of-done-gate/SKILL.vi.md"
  - "skills/orchestration/codex-workflow-chain/references/spec-driven-development.md"
  - "skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md"
  - "work-items/a5-release-integration/a5-release-integration.s07.implementation.md"
  - "work-items/a5-release-integration/a5-release-integration.s08.verification.md"
  - "work-items/a5-release-integration/evidence/artifact-qualification.json"
  - "work-items/a5-release-integration/evidence/upgrade-rollback.json"
  - "workflow-bundle.manifest.json"
  - "packages/workflow-bundle/runtime"
  - "work-items/a5-release-integration/evidence"
materialization_status: READY
bootstrap_gate_status: NOT_REQUIRED
bootstrap_gate_ref: ""
bootstrap_reviewed_by: ""
bootstrap_reviewed_at: ""
change_strategy: none
change_id: ""
decision_owner: "agent"
protocol_owner: "maintainer"
reviewed_by: "maintainer"
reviewed_at: "2026-12-08T03:53:57.481Z"
handoff_target: "protocol-close"
last_transition_action: "approve-closeout-bundle"
last_transition_at: "2026-12-08T14:20:56.389408+00:00"
required_actions:
  - {"id":"se:7ff9803d472887ffd040a0dc215c07a71161dcd62169b1630fe72ad9c37fa9c0","kind":"workflow_followup","text":"Collect DoD evidence and close the work item when ready."}
  - {"id":"se:b8105993482c3538513737ffc576d78902490f5977f31a42bc267b33bb575649","kind":"work_item_close","text":"wfc work-item close --work-item a5-release-integration"}
blockers: []
review_notes:
  - "Human accepted A5 integrated candidate Card, three admission dispositions, seven ACs and T1-T10; final publication remains gated."
refs:
  - "work-items/integrate-design-checklists-into-sa-ta"
  - "work-items/closeout-bundle-legacy-dod-compatibility"
  - "work-items/fix-update-source-resolution"
  - "work-items/a5-release-integration"
audit_events:
  - "REQUEST_CAPTURED"
  - "CANDIDATE_PROPOSED"
  - "SLUG_LOCKED"
  - "DEDUP_CONFIRMED"
  - "WORKFLOW_SCAFFOLDED"
  - "STEP_OPENED"
  - "WORK_ITEM_APPROVED"
  - "READINESS_BUNDLE_APPROVED"
  - "WORK_ITEM_ACTIVATED"
  - "VERIFICATION_CONFIRMED"
  - "CLOSEOUT_BUNDLE_APPROVED"
```

