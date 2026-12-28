---
language: en
---

# Publish Surface

> **v2.14.0** adds optional identifier checks during Codex and Claude edits. Use `wfc lint agent install --mode codex` or `--mode claude`. See [migration and rollback](releases/workflow-bundle-v2.14.0.md).

> **v2.13.0** — `wfc lint` checks new identifiers in Git changes. Use `wfc lint --staged` for the index. The pre-commit hook is opt-in.

> **v2.11.2** — Claude can compact a session from a subdirectory of the same project. Update both the CLI and each project’s hooks. [Upgrade and rollback instructions](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.2)

Use v2.13.0 for rollback. Retain v2.11.1 and v2.10.2/48 for historical verification.

> Vietnamese: publish-surface.vi.md

This document pins the public publish surface for `workflow-bundle v2.14.0`.

The v2.14.0 CLI supports these operations.
- inspection with `wfc doctor` and missing helper recovery with `wfc repair`
- installation into Codex or Claude Code via `wfc install|update|status|skills`
- workflow authoring with `wfc init|scaffold|validate`
- proactive agent proposals for `work-item` and `change`
- continued human approval authority at each gate before delivery proceeds

`v2.0.0` remains the first public release. `v2.14.0` adds opt-in identifier hooks and read-only diagnostics. Update deliberately refuses downgrades; use explicit install for an intentional reinstall. Earlier releases:
- `v2.2.x` added the harness adapter registry and internal hooks/instincts tooling.
- `v2.3.x` added the English-first public surface, Vietnamese `*.vi.md` supplements, `sdd_mode=light`, and the `sa`/`ta` architecture-driver skills.
- `v2.4.0` fixes managed repeat updates and evidence validation, corrects the `sa`/`ta` contracts, and adds `architecture-modeling` to both 41-skill runtimes.
- `v2.5.0` adds `artifact-governance` as managed skill 42 and ships its placement, ownership, execution-reader, and role-indexed handoff enforcement.
- `v2.6.0` adds additive design-readiness guidance for the existing `sa` and `ta` skills while retaining 42 managed skills and the existing output contract.
- `v2.6.1` aligns the stale authoring smoke with approved legacy-scaffold bootstrap behavior while retaining 42 managed skills and the public contract.
- `v2.6.2` adds adaptive request routing, applicable-only roles and gates, recoverable approval bundles, privacy-bounded telemetry, and build-once candidate verification without weakening human authority.
- `v2.6.4` adds exact ID-based state disposition, signed resolved-state history, and terminal archive guards while retaining the same command families, five install modes, and 42 managed skills.

All of the above are additive — the public promise below is unchanged.

## Canonical Release Ref

- Tag: `v2.14.0`
- Publication outcome, verification and immutable artifact digest: [release record](releases/workflow-bundle-v2.14.0.md)

Publish only the verified artifact under the immutable tag authorized by the maintainer.

## System Requirements

- `node >= 18`
- `npm >= 9`
- `~/.codex` or `~/.claude` writable when using `wfc install|update|skills`
- `git` when cloning the source repo instead of installing from the npm registry
- `bash` for the Linux/macOS adapter or `PowerShell` for the Windows adapter when not using the CLI directly

## Public Docs

This is the document set to use for public onboarding:

1. [`../README.md`](../README.md)
2. [`workflow-docs-map.md`](workflow-docs-map.md)
3. [`workflow-bundle-quickstart.md`](workflow-bundle-quickstart.md)
4. [`../packages/workflow-bundle/README.md`](../packages/workflow-bundle/README.md)
5. [`../skills/orchestration/codex-workflow-chain/references/workflow-overview-author-edition.md`](../skills/orchestration/codex-workflow-chain/references/workflow-overview-author-edition.md)
6. [`../skills/orchestration/codex-workflow-chain/references/workflow-chain.md`](../skills/orchestration/codex-workflow-chain/references/workflow-chain.md)

## Public Promise Of `v2.14.0`

- Installable workflow bundle for Codex and Claude Code via `wfc install|update|status|skills`
- Core authoring CLI via `wfc init`, `wfc scaffold`, `wfc`, `wfc sdd|change|exec|plan`
- Agentic proposal flow via `wfc materialize`, `wfc change-item`, `wfc work-item`, `wfc protocol`
- Human approval gates for `change`, `work-item`, and workflow gate receipts
- Trusted signed receipts outside the project root for the mandatory human gates
- Migration from legacy state `.codex-workflow-pack.*` to `.codex-workflow-bundle.*`
- 48 managed skills in each Codex and Claude runtime, with canonical/runtime byte parity
- Architecture-driver analysis through `sa` and `ta`, followed by model/view production through `architecture-modeling` at `s05`
- Deterministic built-in draw.io rendering for allowlisted landscape and integration views when no house renderer owns the artifact
- Artifact placement and one-fact/one-owner guidance through `artifact-governance`, with English/Vietnamese parity
- Conditional design-readiness guidance through `sa` and `ta`, mapped into existing driver, question, stop-condition, and handoff fields without moving design authority out of s05
- Read-only legacy-scaffold observation plus explicit approval bootstrap with auditable provenance; later mutating lifecycle actions still require a persisted report

## Not In The Public Promise

- Fully autonomous delivery with no human approval
- Support for runtimes other than `Codex` and `Claude Code`
- Any compatibility contract broader than:
  - legacy config `workflow-contracts.config.json`
  - legacy state `.codex-workflow-pack.*`

The two legacy layers above are still kept to make migration smoother, but they should not be treated as the core public story of `v2.14.0`.

## Compatibility And Rollback

- Existing `wfc` commands, flags, state files, SA/TA output blocks, block ownership, Node `>=18`, and npm `>=9` requirements remain compatible.
- Keep the immutable `v2.9.0/48` package as the workflow rollback baseline.
- Restore project integration with `update --rollback-context` before package downgrade. Intervening edits cause a conflict. Do not run the old overwrite-based installer over customized instructions.
- Project instruction and hook configuration is migrated only for explicitly selected roots. The optional companion is a separate versioned release asset.

## Internal Or Maintainer Docs

The documents below should not be the entry point when publishing publicly:

- `memory-bank/`
- `skills/orchestration/codex-workflow-chain/references/workflow-overview.md`
- `skills/orchestration/codex-workflow-chain/references/implementation-blueprint.md`
- `skills/orchestration/codex-workflow-chain/references/target-architecture.md`
- `skills/orchestration/codex-workflow-chain/references/workflow-versioning.md`
- `packages/workflow-bundle/tests/fixtures/workflow-governance/`

## Excluded Working Assets

The files below are local working assets, not source-of-truth:

- `.obsidian/`
- `docs/workflow-process.canvas`
- `docs/workflow-work-items.canvas`
- `docs/workflow-work-items.canvas.png`
- `docs/workflow-work-items.png`

## Publish Rule

- publication status is owned by the versioned release record
- when talking about the approval model, state clearly `agent proposes, human approves`
- do not use internal docs or memory-bank as the public onboarding path

### v2.14.0 Source And Package Boundary

Version 2.9.0 adds optional scenario guidance (A1) and opt-in integer
`task_contract_version: 1` (A2). The JSON task contract validates task IDs,
dependencies, bounded file paths, structured verification commands and exact
acceptance-criteria coverage. Validation never executes the recorded commands.
Legacy YAML authoring and default scaffolds remain supported; human gates are unchanged.
Codex and Claude retain 48 skills, including the five maintenance skills and
`diagram-design-presentation-adapter` from earlier releases, plus CF-023 validation.
SEC-01 and SEC-02 remain in tagged source; direct installers and MCP servers are
outside the workflow tarball. Optional PNG dependencies are provisioned separately.
See the v2.14.0 release record for checksum, verification, limits and rollback.
npm registry publication is separate.

## SessionStart behavior inherited from 2.10.1

Claude SessionStart now delivers the briefing through `hookSpecificOutput.additionalContext`, with the 16 KiB limit measured on the serialized hook envelope. Direct CLI/Codex JSON and quiet checkpoint hooks remain unchanged. After installing the new CLI archive, run `wfc update --mode claude --project-root /absolute/path/to/project` for each selected project and open a new Claude session. Updating the CLI alone does not replace installed project helpers. See the [release record](releases/workflow-bundle-v2.14.0.md).

## Bounded briefing in v2.11.1

Claude briefings preserve selected work and handoff references within 10,000 UTF-16 units and a 16 KiB JSON envelope. The helper drops optional fields before serialization when needed.
