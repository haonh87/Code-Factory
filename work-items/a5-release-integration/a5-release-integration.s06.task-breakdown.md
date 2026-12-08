---
artifact_id: "a5-release-integration.s06.task-breakdown"
artifact_family: workflow-step
work_item_slug: "a5-release-integration"
step_id: "s06"
step_slug: "task-breakdown"
workflow_stage: delivery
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
  - "task-breakdown-planner"
  - "step-goal-contract"
artifact_skills:
  - "obsidian-markdown"
upstream_artifacts:
  - "a5-release-integration.s05.technical-approach.md"
linked_artifacts: []
tags:
  - "agent-ops"
  - "workflow/s06"
task_contract_version: 1
---

# A5 release integration — s06

## Step Contract
```yaml
step_goal: "Prepare and deliver the bounded integrated release candidate; s06"
input_summary:
  - "Pinned source inventory and child provenance"
  - "product-specs/cards/a5-release-integration.md"
output_summary:
  - "Concrete s06 artifact"
done_when:
  - "Step evidence is inspectable and applicable human gates are satisfied"
owner: "developer"
```

## Main Artifact
```json
{
  "implementation_goal": "Deliver one integrated and archive-qualified A5 candidate with all inherited protections.",
  "task_breakdown": [
    {
      "id": "T1",
      "owner_role": "developer",
      "name": "Integrate evidence source",
      "objective": "Apply A3-A4 source onto pinned main and retain both legacy and opt-in evidence validation.",
      "kind": "behavior",
      "paths_in_scope": [
        "packages/workflow-bundle/scripts/capture-workflow-execution.js",
        "packages/workflow-bundle/scripts/validate-workflow-governance.js",
        "packages/workflow-bundle/scripts/validate-workflow-sdd.js",
        "packages/workflow-bundle/scripts/workflow-execution-evidence.js",
        "packages/workflow-bundle/scripts/workflow-gate-evidence-utils.js",
        "packages/workflow-bundle/scripts/workflow-step-definitions.js",
        "packages/workflow-bundle/test/capture-workflow-execution.test.js",
        "packages/workflow-bundle/test/scaffold-workflow.test.js",
        "packages/workflow-bundle/test/workflow-execution-evidence.test.js",
        "skills/delivery/implementation/SKILL.md",
        "skills/delivery/implementation/SKILL.vi.md",
        "skills/delivery/review-discipline/SKILL.md",
        "skills/delivery/review-discipline/SKILL.vi.md",
        "skills/delivery/testing/SKILL.md",
        "skills/delivery/testing/SKILL.vi.md",
        "skills/guardrails/definition-of-done-gate/SKILL.md",
        "skills/guardrails/definition-of-done-gate/SKILL.vi.md",
        "skills/orchestration/codex-workflow-chain/references/spec-driven-development.md",
        "skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md"
      ],
      "dependencies": [],
      "outputs_expected": [
        "Apply A3-A4 source onto pinned main and retain both legacy and opt-in evidence validation."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/workflow-execution-evidence.test.js"
        ],
        "test_refs": [
          "packages/workflow-bundle/test/workflow-execution-evidence.test.js"
        ]
      }
    },
    {
      "id": "T2",
      "owner_role": "developer",
      "name": "Integrate NotebookLM pin",
      "objective": "Apply the pinned NotebookLM pin change and preserve already integrated protections.",
      "kind": "behavior",
      "paths_in_scope": [
        "adapters/mcp/install-notebooklm.ps1",
        "adapters/mcp/install-notebooklm.sh",
        "mcp/notebooklm/README.md",
        "mcp/notebooklm/src/core.js",
        "mcp/notebooklm/src/index.js",
        "mcp/notebooklm/src/provision.js",
        "mcp/notebooklm/test/core.test.js",
        "mcp/notebooklm/test/installer.test.js",
        "mcp/notebooklm/test/launcher.test.js",
        "mcp/notebooklm/test/provision.test.js"
      ],
      "dependencies": [
        "T1"
      ],
      "outputs_expected": [
        "Apply the pinned NotebookLM pin change and preserve already integrated protections."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "mcp/notebooklm/test/provision.test.js"
        ],
        "test_refs": [
          "mcp/notebooklm/test/provision.test.js"
        ]
      }
    },
    {
      "id": "T3",
      "owner_role": "developer",
      "name": "Integrate MCP TOML encoding",
      "objective": "Apply the pinned MCP TOML encoding change and preserve already integrated protections.",
      "kind": "behavior",
      "paths_in_scope": [
        "adapters/mcp/README.md",
        "adapters/mcp/install-github-push.ps1",
        "adapters/mcp/install-github-push.sh",
        "adapters/mcp/install-gitlab.ps1",
        "adapters/mcp/install-gitlab.sh",
        "adapters/mcp/install-notebooklm.ps1",
        "adapters/mcp/install-notebooklm.sh",
        "adapters/mcp/install-session-search.ps1",
        "adapters/mcp/install-session-search.sh",
        "adapters/mcp/lib/config-toml.cjs",
        "adapters/mcp/lib/vendor/README.md",
        "adapters/mcp/lib/vendor/smol-toml.LICENSE",
        "adapters/mcp/lib/vendor/smol-toml.cjs",
        "adapters/mcp/test/config-toml.test.cjs",
        "adapters/mcp/test/installers.test.cjs"
      ],
      "dependencies": [
        "T2"
      ],
      "outputs_expected": [
        "Apply the pinned MCP TOML encoding change and preserve already integrated protections."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "adapters/mcp/test/config-toml.test.cjs"
        ],
        "test_refs": [
          "adapters/mcp/test/config-toml.test.cjs"
        ]
      }
    },
    {
      "id": "T4",
      "owner_role": "developer",
      "name": "Integrate GitLab remote direction",
      "objective": "Apply the pinned GitLab remote direction change and preserve already integrated protections.",
      "kind": "behavior",
      "paths_in_scope": [
        "mcp/gitlab/README.md",
        "mcp/gitlab/src/core.js",
        "mcp/gitlab/test/core.test.js",
        "mcp/gitlab/test/remote-policy.test.js"
      ],
      "dependencies": [
        "T3"
      ],
      "outputs_expected": [
        "Apply the pinned GitLab remote direction change and preserve already integrated protections."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "mcp/gitlab/test/remote-policy.test.js"
        ],
        "test_refs": [
          "mcp/gitlab/test/remote-policy.test.js"
        ]
      }
    },
    {
      "id": "T5",
      "owner_role": "developer",
      "name": "Integrate Validator containment",
      "objective": "Apply the pinned Validator containment change and preserve already integrated protections.",
      "kind": "behavior",
      "paths_in_scope": [
        "packages/workflow-bundle/README.md",
        "packages/workflow-bundle/scripts/validate-workflow-change.js",
        "packages/workflow-bundle/scripts/validate-workflow-sdd.js",
        "packages/workflow-bundle/scripts/workflow-reference-path.js",
        "packages/workflow-bundle/test/validator-reference-containment.test.js"
      ],
      "dependencies": [
        "T4"
      ],
      "outputs_expected": [
        "Apply the pinned Validator containment change and preserve already integrated protections."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/validator-reference-containment.test.js"
        ],
        "test_refs": [
          "packages/workflow-bundle/test/validator-reference-containment.test.js"
        ]
      }
    },
    {
      "id": "T6",
      "owner_role": "developer",
      "name": "Integrate A5 R1",
      "objective": "Apply R1 config/list/guidance changes without rewriting original A5 results.",
      "kind": "behavior",
      "paths_in_scope": [
        "packages/workflow-bundle/bin/wfc.js",
        "packages/workflow-bundle/scripts/workflow-gate-evidence-utils.js",
        "packages/workflow-bundle/test/validate-workflow-governance.test.js",
        "packages/workflow-bundle/test/wfc.test.js",
        "packages/workflow-bundle/test/workflow-gate-evidence-utils.test.js",
        "skills/delivery/review-discipline/SKILL.md",
        "skills/delivery/review-discipline/SKILL.vi.md",
        "skills/delivery/testing/SKILL.md",
        "skills/delivery/testing/SKILL.vi.md"
      ],
      "dependencies": [
        "T5"
      ],
      "outputs_expected": [
        "Apply R1 config/list/guidance changes without rewriting original A5 results."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/wfc.test.js"
        ],
        "test_refs": [
          "packages/workflow-bundle/test/wfc.test.js"
        ]
      }
    },
    {
      "id": "T7",
      "owner_role": "devops",
      "name": "Prepare version and release documentation",
      "objective": "Set consistent 2.11.0 candidate metadata and describe unpublished status and inherited limitations.",
      "kind": "documentation",
      "paths_in_scope": [
        "README.md",
        "README.vi.md",
        "docs/publish-surface.md",
        "docs/release/community-pack-readme.md",
        "docs/release/community-pack-readme.vi.md",
        "docs/releases/workflow-bundle-v2.11.0.md",
        "docs/workflow-bundle-quickstart.md",
        "packages/workflow-bundle/README.md",
        "packages/workflow-bundle/bin/wfc.js",
        "packages/workflow-bundle/package.json",
        "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js",
        "packages/workflow-bundle/test/release-install-all-smoke.test.js",
        "packages/workflow-bundle/test/release-rollback-smoke.test.js",
        "packages/workflow-bundle/test/release-surface.test.js",
        "packages/workflow-bundle/workflow-bundle.manifest.json",
        "workflow-bundle.manifest.json"
      ],
      "dependencies": [
        "T6"
      ],
      "outputs_expected": [
        "Set consistent 2.11.0 candidate metadata and describe unpublished status and inherited limitations."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js"
        ],
        "test_refs": []
      }
    },
    {
      "id": "T8",
      "owner_role": "developer",
      "name": "Generate and qualify integrated source",
      "objective": "Canonical/runtime parity, full units, fixtures, pack audit and targeted MCP regressions pass; hosted checks follow the same source.",
      "kind": "verification",
      "paths_in_scope": [
        ".github/workflows/workflow-guardrails.yml",
        "packages/workflow-bundle/runtime/claude/skills/delivery/implementation/SKILL.md",
        "packages/workflow-bundle/runtime/claude/skills/delivery/implementation/SKILL.vi.md",
        "packages/workflow-bundle/runtime/claude/skills/delivery/review-discipline/SKILL.md",
        "packages/workflow-bundle/runtime/claude/skills/delivery/review-discipline/SKILL.vi.md",
        "packages/workflow-bundle/runtime/claude/skills/delivery/testing/SKILL.md",
        "packages/workflow-bundle/runtime/claude/skills/delivery/testing/SKILL.vi.md",
        "packages/workflow-bundle/runtime/claude/skills/guardrails/definition-of-done-gate/SKILL.md",
        "packages/workflow-bundle/runtime/claude/skills/guardrails/definition-of-done-gate/SKILL.vi.md",
        "packages/workflow-bundle/runtime/claude/skills/orchestration/codex-workflow-chain/references/spec-driven-development.md",
        "packages/workflow-bundle/runtime/claude/skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/implementation/SKILL.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/implementation/SKILL.vi.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/review-discipline/SKILL.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/review-discipline/SKILL.vi.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/testing/SKILL.md",
        "packages/workflow-bundle/runtime/codex/skills/delivery/testing/SKILL.vi.md",
        "packages/workflow-bundle/runtime/codex/skills/guardrails/definition-of-done-gate/SKILL.md",
        "packages/workflow-bundle/runtime/codex/skills/guardrails/definition-of-done-gate/SKILL.vi.md",
        "packages/workflow-bundle/runtime/codex/skills/orchestration/codex-workflow-chain/references/spec-driven-development.md",
        "packages/workflow-bundle/runtime/codex/skills/orchestration/codex-workflow-chain/references/spec-driven-development.vi.md",
        "packages/workflow-bundle/workflow-bundle.manifest.json"
      ],
      "dependencies": [
        "T7"
      ],
      "outputs_expected": [
        "Canonical/runtime parity, full units, fixtures, pack audit and targeted MCP regressions pass; hosted checks follow the same source."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/run-all.js"
        ],
        "test_refs": []
      }
    },
    {
      "id": "T9",
      "owner_role": "devops",
      "name": "Qualify one exact archive",
      "objective": "Pack once; pin archive SHA/content and verify Node18/22, Codex/Claude install/update and sandboxed baseline upgrade/rollback.",
      "kind": "verification",
      "paths_in_scope": [
        "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js",
        "work-items/a5-release-integration/evidence/artifact-qualification.json",
        "work-items/a5-release-integration/evidence/upgrade-rollback.json"
      ],
      "dependencies": [
        "T8"
      ],
      "outputs_expected": [
        "Pack once; pin archive SHA/content and verify Node18/22, Codex/Claude install/update and sandboxed baseline upgrade/rollback."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "node",
          "packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js"
        ],
        "test_refs": []
      }
    },
    {
      "id": "T10",
      "owner_role": "qc",
      "name": "Present final QC and Release packet",
      "objective": "Record exact candidate evidence and remaining limitations; obtain independent DoD/Release decisions before promotion.",
      "kind": "verification",
      "paths_in_scope": [
        "docs/releases/workflow-bundle-v2.11.0.md",
        "work-items/a5-release-integration/a5-release-integration.s07.implementation.md",
        "work-items/a5-release-integration/a5-release-integration.s08.verification.md"
      ],
      "dependencies": [
        "T9"
      ],
      "outputs_expected": [
        "Record exact candidate evidence and remaining limitations; obtain independent DoD/Release decisions before promotion."
      ],
      "review_checkpoint": "Record spec compliance first, then code quality in s07; preserve failures and child source provenance.",
      "verification_hint": "Reuse independent regression suites. Any new conflict fix needs a reproducing failure and same-test pass; documentation/generated-file checks need no mirror tests.",
      "verification": {
        "cwd": ".",
        "argv": [
          "git",
          "diff",
          "--check"
        ],
        "test_refs": []
      }
    }
  ]
}
```

## Integration Provenance

`evidence/source-inventory.json` owns exact source commits and paths;
`evidence/child-provenance.json` records independently checked child DoD signatures.
Apply source-only deltas in T1-T6 order; record each origin SHA and actual resulting
commit. Do not copy new-root protocol reports as if they carried old-root approval.
Keep original signed child notes byte-identical at their owning roots; link their
source roots, original commits and host digests from s07. A text-conflict-free apply
is not a semantic test pass. Inspect evidence validation plus physical-root
containment in validate-workflow-sdd.js and pinning plus TOML in NotebookLM installers.

## Verification Plan

Run every test file under mcp/notebooklm/test, mcp/gitlab/test and adapters/mcp/test;
run workflow unit suite, fixture suite, authoring smoke and pack audit after sync.
Retain stdout, stderr, exit code, Node version, source SHA and command for each.
Use WORKFLOW_BUNDLE_CANDIDATE_TARBALL and WORKFLOW_BUNDLE_CANDIDATE_SHA256
for exact artifact tests; do not use --self-pack for qualification. Node18/22 are
the existing supported release matrix, independent of the host Node version.
Download baseline 2.10.2 and verify b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0.
For each harness, use temporary homes/projects with unmanaged sentinels, install
baseline, upgrade to the same candidate archive, verify context/update behavior,
restore baseline archive/config and compare unmanaged bytes. Real global homes
are out of scope. Record unavailable native Windows/PowerShell runs as limitations
and use required hosted jobs; do not claim those checks from a macOS shell run.

## Brownfield Delivery Plan
```yaml
regression_checkpoints:
  - "T1-T6 independent source tests"
  - "T8 complete integrated suite"
  - "T9 exact archive"
compatibility_checkpoints:
  - "Legacy/opt-in contracts"
  - "Session continuity/update"
  - "Physical root/security controls"
migration_or_backfill_steps: []
rollback_or_restore_steps:
  - "Retain immutable 2.10.2; exercise restore in disposable homes"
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

## Traceability
```json
{
  "acceptance_refs": [
    "AC-A5REL-001",
    "AC-A5REL-002",
    "AC-A5REL-003",
    "AC-A5REL-004",
    "AC-A5REL-005",
    "AC-A5REL-006",
    "AC-A5REL-007"
  ],
  "task_refs": [
    {
      "acceptance_ref": "AC-A5REL-001",
      "task_ids": [
        "T1",
        "T2",
        "T3",
        "T4",
        "T5",
        "T6"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-002",
      "task_ids": [
        "T1",
        "T5",
        "T8"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-003",
      "task_ids": [
        "T6",
        "T8"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-004",
      "task_ids": [
        "T2",
        "T3",
        "T4"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-005",
      "task_ids": [
        "T8"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-006",
      "task_ids": [
        "T7",
        "T9"
      ]
    },
    {
      "acceptance_ref": "AC-A5REL-007",
      "task_ids": [
        "T10"
      ]
    }
  ]
}
```

## Session Handoff

Prepared from fresh remote observations and independently verified child signatures.
All production paths remain at baseline. No candidate package, version mutation,
merge, push or release was performed. Next: sign readiness in normal human Terminal,
independently verify receipts, activate the declared scope, then execute T1-T10.
