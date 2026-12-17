---
artifact_id: "publish-claude-briefing-v2-11-1.s06.task-breakdown"
artifact_family: workflow-step
work_item_slug: "publish-claude-briefing-v2-11-1"
step_id: "s06"
step_slug: "task-breakdown"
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
  card: "product-specs/cards/publish-claude-briefing-v2-11-1.md"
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
  task_plan_reviewed_by: ["developer"]
  task_plan_reviewed_at: "2026-12-16T09:28:07.143856+00:00"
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
  - "ci-cd-release"
  - "task-breakdown-planner"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "publish-claude-briefing-v2-11-1.s05.technical-approach.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s06"
---

# Patch release 2.11.1 — s06

## Step Contract

```yaml
step_goal: "Prepare or verify the s06 release evidence"
input_summary:
  - "Pinned main and approved repair"
  - "User accepted release and selected scope"
output_summary:
  - "Canonical s06 artifact"
done_when:
  - "Evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact

```yaml
implementation_goal: "Publish exact 2.11.1 and verify the selected installed experience"
ba_lane:
  acceptance_coverage:
    - "T1: R1/R5"
    - "T2: R2/R3/R8"
    - "T3/T4: R3/R4"
    - "T5: R6/R8"
    - "T6: R7 and complete closure"
  scope_guards:
    - "GitHub Releases only; no npm publish"
    - "No new production behavior or additional skills"
    - "No broad project rollout"
    - "No rewriting historical records, tags, archives or trusted receipts"
    - "No branch/worktree cleanup"
    - "No delegated agents"
    - "Master M10 stays PARTIAL until all remaining evidence is complete"
  human_review_points:
    - "Readiness bundle"
    - "QC/DevOps exact archive Release"
    - "Final operational DoD"
dev_lane:
  path_map:
    - "workflow-bundle.manifest.json"
    - "packages/workflow-bundle/workflow-bundle.manifest.json"
    - "packages/workflow-bundle/package.json"
    - "packages/workflow-bundle/bin/wfc.js"
    - "packages/workflow-bundle/test/release-surface.test.js"
    - "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js"
    - "packages/workflow-bundle/test/release-install-all-smoke.test.js"
    - "packages/workflow-bundle/test/release-rollback-smoke.test.js"
    - "README.md"
    - "README.vi.md"
    - "packages/workflow-bundle/README.md"
    - "packages/workflow-bundle/README.vi.md"
    - ".claude/CLAUDE.md"
    - "docs/publish-surface.md"
    - "docs/publish-surface.vi.md"
    - "docs/workflow-docs-map.md"
    - "docs/workflow-docs-map.vi.md"
    - "docs/workflow-bundle-quickstart.md"
    - "docs/workflow-bundle-quickstart.vi.md"
    - "docs/vi/README.md"
    - "docs/release/community-pack-readme.md"
    - "docs/release/community-pack-readme.vi.md"
    - "docs/releases/workflow-bundle-v2.11.1.md"
    - "packages/workflow-bundle/runtime"
    - ".release-candidate/v2.11.1"
    - "work-items/publish-claude-briefing-v2-11-1"
    - "product-specs/cards/publish-claude-briefing-v2-11-1.md"
  technical_sequence:
    - "T1: Prepare bounded release delta"
    - "T2: Qualify one immutable archive"
    - "T3: Review hosted candidate and seal release"
    - "T4: Publish approved bytes"
    - "T5: Update selected installations"
    - "T6: Observe fresh Claude and finalize evidence"
  tdd_targets:
    - "No new behavior; preserve existing briefing regression bytes. New behavioral fixes return to the owning work item before implementation."
task_breakdown:
  - id: "T1"
    owner_role: "developer"
    name: "Prepare bounded release delta"
    objective: "Bump only enumerated identity/current docs/test expectations; preserve source repair and historical artifacts"
    paths_in_scope:
      - "workflow-bundle.manifest.json"
      - "packages/workflow-bundle/workflow-bundle.manifest.json"
      - "packages/workflow-bundle/package.json"
      - "packages/workflow-bundle/bin/wfc.js"
      - "packages/workflow-bundle/test/release-surface.test.js"
      - "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js"
      - "packages/workflow-bundle/test/release-install-all-smoke.test.js"
      - "packages/workflow-bundle/test/release-rollback-smoke.test.js"
      - "README.md"
      - "README.vi.md"
      - "packages/workflow-bundle/README.md"
      - "packages/workflow-bundle/README.vi.md"
      - ".claude/CLAUDE.md"
      - "docs/publish-surface.md"
      - "docs/publish-surface.vi.md"
      - "docs/workflow-docs-map.md"
      - "docs/workflow-docs-map.vi.md"
      - "docs/workflow-bundle-quickstart.md"
      - "docs/workflow-bundle-quickstart.vi.md"
      - "docs/vi/README.md"
      - "docs/release/community-pack-readme.md"
      - "docs/release/community-pack-readme.vi.md"
      - "docs/releases/workflow-bundle-v2.11.1.md"
    dependencies: []
    outputs_expected:
      - "Bump only enumerated identity/current docs/test expectations; preserve source repair and historical artifacts"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Run version/schema/release-surface checks; inspect diff and frozen digests"
  - id: "T2"
    owner_role: "qc"
    name: "Qualify one immutable archive"
    objective: "Pack once from a committed source; record SHA256; qualify Node18/22 and both harnesses with 48 skills"
    paths_in_scope:
      - ".release-candidate/v2.11.1"
      - "work-items/publish-claude-briefing-v2-11-1/evidence"
    dependencies:
      - "T1"
    outputs_expected:
      - "Pack once from a committed source; record SHA256; qualify Node18/22 and both harnesses with 48 skills"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Core suite, pack audit, authoring/validators, exact candidate smoke and explicit old-cwd/upgrade/restore"
  - id: "T3"
    owner_role: "devops"
    name: "Review hosted candidate and seal release"
    objective: "Push a PR; pass exact-head CI; compare all archive payload paths/bytes/modes; prepare committed QC/Release host"
    paths_in_scope:
      - "GitHub PR/Actions"
      - "work-items/publish-claude-briefing-v2-11-1"
    dependencies:
      - "T2"
    outputs_expected:
      - "Push a PR; pass exact-head CI; compare all archive payload paths/bytes/modes; prepare committed QC/Release host"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Review spec then code quality; independently verify native receipts and exact artifact hashes"
  - id: "T4"
    owner_role: "devops"
    name: "Publish approved bytes"
    objective: "Merge exact reviewed head; pass main CI and parity; tag immutable source; upload retained archive and checksum"
    paths_in_scope:
      - "GitHub main/tag/release"
      - "docs/releases/workflow-bundle-v2.11.1.md"
    dependencies:
      - "T3"
    outputs_expected:
      - "Merge exact reviewed head; pass main CI and parity; tag immutable source; upload retained archive and checksum"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Redownload both assets; compare SHA256; smoke downloaded archive"
  - id: "T5"
    owner_role: "devops"
    name: "Update selected installations"
    objective: "Snapshot selected targets; install exact CLI archive; use --mode codex/claude --scope both --project-root rootCodeFactory"
    paths_in_scope:
      - "Installed CLI"
      - "~/.codex"
      - "~/.claude"
      - "Root Code-Factory managed integrations"
      - "work-items/publish-claude-briefing-v2-11-1/evidence"
    dependencies:
      - "T4"
    outputs_expected:
      - "Snapshot selected targets; install exact CLI archive; use --mode codex/claude --scope both --project-root rootCodeFactory"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Verify version, helper hashes, 48-skill managed inventory and unmanaged preservation; no other project update"
  - id: "T6"
    owner_role: "qc"
    name: "Observe fresh Claude and finalize evidence"
    objective: "Inspect applicable hooks; launch fresh project session; record loaded instructions, skills and selected work-item handoff"
    paths_in_scope:
      - "Fresh root-project Claude session"
      - "work-items/publish-claude-briefing-v2-11-1"
      - "Parent master s07"
    dependencies:
      - "T5"
    outputs_expected:
      - "Inspect applicable hooks; launch fresh project session; record loaded instructions, skills and selected work-item handoff"
    review_checkpoint: "Spec/approach compliance first, then quality; stop on unrelated drift"
    verification_hint: "Capture session identity/output; distinguish direct helper probes from actual model discovery; finalize all ACs then current DoD/DONE"
dependencies_global:
  - "Native readiness then exact path activation"
  - "Existing immutable 2.11.0/2.10.2 rollback artifacts"
  - "GitHub access and human signer"
  - "Claude authentication for actual session"
risk_notes:
  - "Live authentication/hooks may block operational acceptance"
  - "Native full Windows lifecycle remains unverified unless measured"
verification_plan:
  - "Run version/schema/release-surface checks; inspect diff and frozen digests"
  - "Core suite, pack audit, authoring/validators, exact candidate smoke and explicit old-cwd/upgrade/restore"
  - "Review spec then code quality; independently verify native receipts and exact artifact hashes"
  - "Redownload both assets; compare SHA256; smoke downloaded archive"
  - "Verify version, helper hashes, 48-skill managed inventory and unmanaged preservation; no other project update"
  - "Capture session identity/output; distinguish direct helper probes from actual model discovery; finalize all ACs then current DoD/DONE"
notes_for_implementation: "Always pass --repo-root to bump-version.js. Keep release expectations narrow, preserve historical assertions. The prepublication QC/Release decision cannot claim later live-session success; refresh DoD on final operational evidence without rewriting the signed release host."
```

## Brownfield Delivery Plan

```yaml
regression_checkpoints:
  - "Full existing core suite on Node18/22"
  - "37-case lifecycle suite retains approved test bytes"
compatibility_checkpoints:
  - "Codex/Claude global/project"
  - "Old-cwd source resolution"
  - "Upgrade/restore with unmanaged sentinels"
migration_or_backfill_steps: []
rollback_or_restore_steps:
  - "Verified 2.11.0 archive and existing 2.10.2 baseline"
  - "Temporary upgrade/restore before live update"
  - "Backups of selected managed and unmanaged files"
  - "Intentional explicit restore; ordinary update refuses downgrade"
```

## Governance Checks

```yaml
checklist_applied:
  - "project-context/checklists/strict.md"
checks:
  - "User accepted patch release and selected-target update"
  - "Source repair is DONE and integrated"
  - "Immutable artifact promotion"
  - "QC/DevOps signatures required"
  - "One release outcome; completed older releases are provenance only"
blocking_items: []
owner: "devops"
next_action: "Review admission and readiness packet, then sign native receipts before activation"
```

## Execution Topology

```yaml
mode: "agentic"
coordinator: "Codex"
verification_owner: "qc"
review_mode: "self"
human_authorities:
  - "maintainer: admission/work item"
  - "developer: Spec/Approach/Task Plan"
  - "qc: DoR/DoD"
  - "devops: Release"
delegation: "none"
```

## Traceability

```yaml
source_refs:
  - "work-items/bound-claude-briefing-context/bound-claude-briefing-context.s08.verification.md"
  - "docs/releases/workflow-bundle-v2.11.0.md"
  - "product-specs/cards/publish-claude-briefing-v2-11-1.md"
acceptance_refs:
  - "AC-R1"
  - "AC-R2"
  - "AC-R3"
  - "AC-R4"
  - "AC-R5"
  - "AC-R6"
  - "AC-R7"
  - "AC-R8"
parent: "code-factory-holistic-audit-remediation / s07 / M10"
history_authority: "Canonical artifacts only; history/cache are hints"
```

## Session Handoff

2026-12-16: Draft release packet prepared from 9ada64f9f45251b007237646e82d0f73ad27ecb8. Native admission/readiness signatures are pending. No version bump, candidate, publication, installation or live session has occurred.
