---
artifact_id: "a5-release-integration.s08.verification"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
step_id: "s08"
step_slug: "verification"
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
  approach_reviewed_by: []
  approach_reviewed_at: ""
  foundation_reviewed_by: []
  foundation_reviewed_at: ""
  task_plan_reviewed_by: []
  task_plan_reviewed_at: ""
  uat_reviewed_by: []
  uat_reviewed_at: ""
  release_reviewed_by: ["devops"]
  release_reviewed_at: "2026-12-08T14:20:56.389408+00:00"
  business_acceptance_reviewed_by: []
  business_acceptance_reviewed_at: ""
  dod_reviewed_by: ["qc"]
  dod_reviewed_at: "2026-12-08T14:20:56.389408+00:00"
content_skills:
  - "codex-workflow-chain"
  - "testing"
  - "code-scan-review"
  - "branch-finish-discipline"
  - "step-goal-contract"
  - "step-goal-auditor"
  - "definition-of-done-gate"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "a5-release-integration.s07.implementation.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s08"
---

# A5 release integration — s08

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s08"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s08 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact
```yaml
verification_status: PASS
summary_verdict: PASS
status: PASS
evidence_refs: ["evidence/source-inventory.json", "evidence/export-unit-node18.json", "evidence/export-unit-node22.json", "evidence/exact-archive-matrix.json", "evidence/upgrade-rollback.json", "evidence/source-ci.json", "evidence/ci-parity.json", "evidence/syntax-encoding.json", "evidence/security.json", "evidence/original-a5-preservation.json"]
commands_run: ["56-file full suite on Node18.20.8 and22.23.2", "Exact archive install/update and upgrade/rollback on both Node lines", "Targeted NotebookLM/MCP/GitLab/containment/evidence suites", "405-note workflow and planning validation", "65-note SDD validation", "10 governance fixtures and13 authoring cases", "Pack audit and runtime parity", "Syntax/UTF8/diff checks", "Gitleaks integration commits", "12 hosted CI jobs and950-file payload parity"]
failures: []
skipped_checks: ["Full workflow native Windows lifecycle beyond MCP installers", "Optional browser/PNG exploration", "Semgrep unavailable; no configured ESLint runner"]
limitations: ["Inherited Claude10000-character briefing cap", "Manual static/security/performance heuristics are not benchmarks or comprehensive SAST", "No real user installation or new A5 pilot/model run"]
```

## Spec Coverage
```yaml
status: PASS
coverage:
  - criterion: AC-A5REL-001
    status: PASS
    covered_by: "Pinned six source deltas, retained maintained-main session/update behavior, child provenance and full suites"
  - criterion: AC-A5REL-002
    status: PASS
    covered_by: "Evidence/capture/SDD/containment negatives and legacy mapping RED/GREEN;405 historical notes preserved"
  - criterion: AC-A5REL-003
    status: PASS
    covered_by: "R1 CLI/root/list/gate regressions; unchanged human authority; canonical/runtime parity"
  - criterion: AC-A5REL-004
    status: PASS
    covered_by: "NotebookLM7 real-uv provisioning tests plus targeted core suites; MCP helper14 assertions and native Windows15/Linux29 installer assertions; GitLab directional tests"
  - criterion: AC-A5REL-005
    status: PASS
    covered_by: "Both56-file Node suites, fixtures/audit/smoke,12 hosted jobs,950-file parity"
  - criterion: AC-A5REL-006
    status: PASS
    covered_by: "One retained archive,8 clean install/update combinations,8 upgrade/rollback combinations; verified2.10.2 baseline and unmanaged sentinel preservation"
  - criterion: AC-A5REL-007
    status: PASS
    covered_by: "Original evidence/host integrity rechecked; exact artifact and limitations presented here; final human receipts remain mandatory before promotion"
summary: {total: 7, pass: 7, fail: 0, partial: 0}
```

## Frozen Artifact

Version2.11.0, source ab288588a7f8f1dbd47608bd90ae5a5800c8490d;
retained `.release-candidate/v2.11.0/workflow-bundle-2.11.0.tgz`,1675281 bytes,950files.
SHA256 `3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e`.
Use the adjacent SHA256SUMS and these exact bytes; do not repack.
Source CI: https://github.com/haonh87/Code-Factory/actions/runs/48070806786
at26ffe9e79dd028a4d114e668df8958e364ce15d4. Changes after packed source are CI/test
corrections and release evidence only. CI archive container SHA differs, but all950
payload paths, contents, sizes and modes match. MCP source/installers are integrated
in the repository; they are not part of the workflow tarball.48skills per harness.

## Regression & Compatibility Summary
```yaml
regression_status: PASS
compatibility_status: PASS
breaking_changes: ["Spec references outside the project or non-regular files are deliberately refused by approved SEC006"]
rollback_readiness: READY
```

Initial failures remain available: source capability-lock fixture modes, export
without a Git index, missing Session Search template input, legacy list counter,
and Windows test environment/path spelling. Each has a documented cause and passing
rerun. No assertion was skipped to turn a failing supported check green.

## Code Scan Summary
```yaml
status: PASS
notes: ["33 changed JS/CJS syntax checks and UTF8/diff pass", "Gitleaks integration history contains no detected leaks", "Manual spec review preceded code quality review", "Shared list scanner remains bounded; TOML values stay data; atomic and containment negatives pass"]
limitations: ["No configured ESLint; Semgrep unavailable", "No performance benchmark or complete SAST claim"]
```

## Governance Checks
```yaml
checklist_applied: ["project-context/checklists/strict.md"]
checks: ["Valid human readiness receipts", "Signed source hosts and original A5 evidence preserved", "Seven ACs trace to ten completed tasks and verification", "No delegated implementation or real installation", "Exact archive, CI and rollback evidence pinned"]
blocking_items: []
owner: devops
next_action: "Human QC and Release decision; no promotion before trusted receipts and final/main CI"
```

## Deployment Review
```yaml
pipeline_scope: "workflow-bundle2.11.0 GitHub Release"
source_strategy:
  branch_model: "integrate/a5-release-candidate PR26 to main"
  triggers: ["PR CI", "main CI"]
build_and_verify:
  stages: ["Integrated regressions", "Pack once", "Exact Node18/22 archive matrix", "Hosted native MCP checks", "Payload parity", "Human seal", "Final/main CI", "Publish retained bytes", "Public download verification"]
  cache_strategy: ["Temporary isolated npm homes/caches"]
  required_checks: ["Workflow Guardrails all12 jobs"]
artifact_flow:
  registry: "GitHub Releases"
  artifact_types: ["workflow-bundle-2.11.0.tgz", "SHA256SUMS"]
  tagging_strategy: ["Immutable v2.11.0 on the verified merge commit"]
  provenance_controls: ["Pinned source commits", "SHA256", "950-file CI parity", "Downloaded-byte comparison"]
promotion_flow:
  - from: local
    to: prod
    conditions: ["Explicit final human authorization", "Valid trusted DoD and Release receipts", "Green final PR/main checks", "Unchanged payload and absent release tag"]
    automation_level: "Agent executes only after final human approval of this packet"
approval_controls: ["QC DoD and DevOps Release bound to finalized s08 bytes"]
release_controls:
  pre_release: ["Confirm upstream main and merge result", "Confirm absent v2.11.0", "Retain tested archive checksum"]
  post_release: ["Download both assets", "Compare exact bytes and checksum", "Smoke downloaded archive", "Record public URL and verified commit"]
rollback_controls: ["Immutable2.10.2 archive SHA256 b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0", "Explicit reinstall/restore; tested unmanaged-byte preservation"]
pipeline_risks: ["Native Windows workflow lifecycle beyond MCP is unverified", "Inherited Claude briefing cap"]
pipeline_recommendation: READY_WITH_GUARDS
notes_for_implementation_or_ops: "No npm registry publication or real global/project rollout; retain worktrees until closure"
```

## UAT Summary
```yaml
status: NOT_APPLICABLE
reviewers: []
notes: ["Integrated accepted maintenance scope; no new business rule"]
```

## Release Summary
```yaml
status: PASS
reviewers: ["devops"]
notes: ["Human accepted this exact artifact and bounded promotion scope in normal Terminal", "Authorize PR26 merge, immutable v2.11.0 tag, retained assets and public download verification only after signed gates and final/main CI"]
```

## Business Acceptance Summary
```yaml
status: NOT_APPLICABLE
reviewers: []
notes: ["Accepted A5 scope; no additional business acceptance gate"]
```

## Audit
```yaml
audit_status: PASS
final_recommendation: HOLD_OPEN
allowed_actions: ["Present concrete human QC/Release packet", "Seal only after real human acceptance"]
blocked_actions: ["Publish before signed gates and CI", "Repack or replace reviewed bytes", "Rewrite signed child history", "Close before public verification"]
merge_conditions: ["Valid human DoD and Release", "Final PR head green", "Approved payload unchanged"]
```

## Definition of Done
```yaml
work_item_slug: "a5-release-integration"
status: DONE
checks:
  acceptance_criteria_evidenced: PASS
  implementation_recorded: PASS
  required_verification_completed: PASS
  code_scan_completed_or_justified: PASS
  traceability_complete: PASS
  residual_risks_documented: PASS
gaps: []
residual_risks: ["Full workflow native Windows lifecycle unverified", "Inherited Claude10000-character briefing cap", "No optional browser/PNG coverage"]
follow_up_items: ["Human QC/Release seal", "Final/main CI, merge, immutable publication and download verification before closure"]
next_action: "Human review of the exact artifact; independent receipt verification before promotion"
```

The DONE value is an advisory technical recommendation, not human approval or protocol
closure. Actual human review is recorded in gate metadata and evidence/release-acceptance.json; trusted receipts must still be independently verified.

## Session Handoff

Technical qualification is complete. Preserve this note after signing. The normal
human Terminal flow must show the archive identity, limitations and promotion scope,
record actual acceptance, finalize this host before signing, and use the official
closeout bundle with a real human passphrase. No secret is collected by agent code.
Subsequent final/main CI and public download results belong in s07 and the release
record, keeping the signed host unchanged. No tag, merge, publication or live install
is claimed by this technical assessment.
