---
artifact_id: "a5-release-integration.s05.technical-approach"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
step_id: "s05"
step_slug: "technical-approach"
workflow_stage: delivery
work_item_type: CHANGE
delivery_context: brownfield
artifact_role: primary
artifact_kind: primary-note
source_of_truth: true
status: reviewed
governance_ref: "project-context/project-context.md"
governance_profile: strict
governance_status: ALIGNED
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
spec_status: frozen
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
  approach_reviewed_by: ["developer"]
  approach_reviewed_at: "2026-12-08T03:53:46.220171+00:00"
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
  - "system-design"
  - "brainstorming"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "a5-release-integration.s04.acceptance-criteria.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s05"
---

# A5 release integration — s05

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s05"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s05 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Option Analysis
```yaml
options:
  - "Pinned main plus six bounded source changes"
  - "Package old experimental R1 branch"
recommended_option: "Pinned main plus six bounded source changes"
trade_offs:
  - "Additional integration validation is required to retain maintained fixes"
```

## Main Artifact
```yaml
design_problem: "Compose completed changes on the maintained baseline without dropping protections or misattributing old test evidence."
business_rule_trace:
  - "AC-A5REL-001"
  - "AC-A5REL-002"
  - "AC-A5REL-003"
  - "AC-A5REL-004"
  - "AC-A5REL-005"
  - "AC-A5REL-006"
  - "AC-A5REL-007"
design_options:
  - name: "Pinned integration"
    summary: "Start from verified main and apply bounded source changes with child provenance."
    pros: ["Preserves maintained release fixes", "Reviewable exact scope"]
    cons: ["Must qualify integration and archive"]
    risks: ["Overlap in validators and installers"]
  - name: "Package old R1 branch"
    summary: "Package experimental 2.9-derived branch directly."
    pros: ["Fewer local integration steps"]
    cons: ["Predates 2.10.2 fixes"]
    risks: ["Regresses supported behavior"]
rejected_options:
  - name: "Package old R1 branch"
    reason: "Violates accepted A5 release boundary and AC001"
recommended_design: "Pinned integration"
recommendation_reason: "Preserves maintained source while adding only completed and independently signed changes."
component_changes:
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
  - "packages/workflow-bundle/scripts/capture-workflow-execution.js"
  - "packages/workflow-bundle/scripts/validate-workflow-change.js"
  - "packages/workflow-bundle/scripts/validate-workflow-governance.js"
  - "packages/workflow-bundle/scripts/validate-workflow-sdd.js"
  - "packages/workflow-bundle/scripts/workflow-execution-evidence.js"
  - "packages/workflow-bundle/scripts/workflow-gate-evidence-utils.js"
  - "packages/workflow-bundle/scripts/workflow-reference-path.js"
  - "packages/workflow-bundle/scripts/workflow-step-definitions.js"
  - "packages/workflow-bundle/test/capture-workflow-execution.test.js"
  - "packages/workflow-bundle/test/scaffold-workflow.test.js"
  - "packages/workflow-bundle/test/validate-workflow-governance.test.js"
  - "packages/workflow-bundle/test/validator-reference-containment.test.js"
  - "packages/workflow-bundle/test/wfc.test.js"
  - "packages/workflow-bundle/test/workflow-execution-evidence.test.js"
  - "packages/workflow-bundle/test/workflow-gate-evidence-utils.test.js"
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
data_flow:
  - "Pinned child source -> isolated integration -> canonical runtime sync -> tests -> one archive -> exact archive qualification -> reviewed promotion"
interface_changes:
  - "Already approved opt-in A3-A4 evidence format; legacy authoring retained"
  - "SEC003 explicit NotebookLM provisioning; do not auto-provision"
failure_modes:
  - scenario: "Integration removes containment or evidence checks"
    impact: "Security/gate regression"
    guardrail: "Run both negative suites on merged code and inspect both hunks"
  - scenario: "Rebuild after archive approval"
    impact: "Published bytes not tested"
    guardrail: "Pin SHA-256; any rebuild invalidates qualification and requires rerun"
  - scenario: "Readonly fixture modes break suite"
    impact: "Environment failure may mask regression"
    guardrail: "Retain actual failure; reproduce unchanged bytes in ordinary Git modes, record both; require clean integrated CI"
compatibility_impact:
  - "Retain v2.10.2 update/context contracts"
  - "No receipt schema/key migration"
  - "Generated Codex/Claude parity required"
rollback_impact:
  - "Retain downloaded digest-verified 2.10.2 archive"
  - "Exercise rollback in temporary homes, preserve unmanaged sentinels"
  - "Do not silently downgrade installed users"
observability_hooks:
  - "Command exit/logs"
  - "Source and archive digests"
  - "CI commit/run identity"
  - "Post-publication asset comparison after final approval"
constraints_applied:
  - "Rewriting A5 measured results or rerunning pilot attempts"
  - "Installing into real global/project homes"
  - "Publishing, tagging or merging before the final qualified-artifact review"
  - "New feature or security redesign outside the six pinned source changes"
  - "Reissuing historical child signatures under a new project root"
validation_plan:
  - "Targeted source regressions then full unit/fixtures/audit"
  - "Node18/22 exact archive smoke"
  - "Sandboxed upgrade/rollback from verified 2.10.2"
specialized_followups:
  - skill: "ci-cd-release"
    reason: "Immutable archive and reviewed promotion"
notes_for_next_step: "Execute s06 in order only after signed readiness."
```

## Brownfield Impact Analysis
```yaml
impacted_modules:
  - "Workflow package and canonical skill runtime"
  - "MCP source/installers"
compatibility_risks:
  - "Retain v2.10.2 update/context contracts"
  - "No receipt schema/key migration"
  - "Generated Codex/Claude parity required"
migration_notes:
  - "No database or receipt migration"
rollback_notes:
  - "Retain downloaded digest-verified 2.10.2 archive"
  - "Exercise rollback in temporary homes, preserve unmanaged sentinels"
  - "Do not silently downgrade installed users"
```

## Architecture Details
```yaml
pipeline_scope: "A5 integrated 2.11.0 candidate"
source_strategy: {"branch_model": "integrate/a5-release-candidate from pinned main; reviewed PR later", "triggers": ["Local qualification", "PR and main Workflow Guardrails"]}
build_and_verify: {"stages": ["Integration", "Targeted/full checks", "Pack once", "Exact Node18/22 artifact smoke", "Upgrade/rollback", "Hosted checks", "Human QC/Release"], "cache_strategy": ["Temporary npm caches and homes"], "required_checks": ["Workflow Guardrails", "Applicable installer platform checks"]}
artifact_flow: {"registry": "GitHub Releases", "artifact_types": ["workflow-bundle-2.11.0.tgz", "SHA256SUMS"], "tagging_strategy": ["Immutable v2.11.0 only after final approval; tag absence rechecked"], "provenance_controls": ["Pinned source and child DoD", "Tarball SHA-256 and content inventory", "Hosted package payload equivalence", "Downloaded bytes after publication"]}
promotion_flow:
  - from: "local"
    to: "prod"
    conditions: ["All ACs pass", "Signed QC DoD and DevOps Release", "Final promotion authorization"]
    automation_level: "Prepare automatically; final release decision remains human"
approval_controls:
  - "New work-item/readiness receipts"
  - "Exact-artifact QC and DevOps Release receipts"
release_controls: {"pre_release": ["No open blockers", "Green required checks on exact source", "Immutable verified archive"], "post_release": ["Download both assets and compare digest", "Smoke the downloaded artifact"]}
rollback_controls:
  - "Retain downloaded digest-verified 2.10.2 archive"
  - "Exercise rollback in temporary homes, preserve unmanaged sentinels"
  - "Do not silently downgrade installed users"
pipeline_risks:
  - "Native platform coverage must be explicit"
  - "No old A5 measurement is evidence of integrated candidate success"
pipeline_recommendation: "READY_WITH_GUARDS"
notes_for_implementation_or_ops: "This is a proposed pipeline, not a release-ready verdict."
```

## Governance Checks
```yaml
checklist_applied:
  - "project-context/checklists/strict.md"
checks:
  - "Single integrated release outcome; developer owns technical scope, QC verification, DevOps artifact/release"
  - "No new business rules, schema migration or delegated implementation"
blocking_items: []
owner: "developer"
next_action: "Review and sign the prepared readiness packet; then activate exact source and evidence paths."
```
