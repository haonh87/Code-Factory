# Workflow Bundle v2.11.1

Status: **CANDIDATE — NOT PUBLISHED**. Exact-artifact QC/Release approval and publication evidence are pending.

## Scope

Base main: `9ada64f9f45251b007237646e82d0f73ad27ecb8`, including PR30 guidance and PR31's approved bounded Claude SessionStart briefing repair. This release changes package identity, current release guidance and version-pinned release expectations only. The repaired helper and its lifecycle test remain byte-identical to the approved child. There are 48 managed skills per harness. Session Search companion 0.2.0 remains at v2.10.0 and is not rebuilt. Repository MCP servers/installers are outside the workflow tarball.

## Compatibility

Claude SessionStart `additionalContext` is bounded to 10,000 UTF-16 units, while the complete serialized hook envelope stays within 16 KiB. Optional source/context content is reduced structurally. Selected work-item identity, status, step and canonical handoff reference are retained when they fit; an explicit fallback identifies the exceptional case where minimal state cannot fit. No serialized JSON is sliced. Direct CLI/Codex output and quiet checkpoint behavior are unchanged.

Node 18 or newer remains required. No CLI flag, schema migration, skill inventory or human approval authority changes. Existing installations require an explicit managed project update after upgrading the CLI. A filesystem inventory or direct helper probe does not prove live Claude discovery.

## Verification

Owner: `work-items/publish-claude-briefing-v2-11-1`. The approved plan requires one retained archive, recorded SHA256, Node18/22 core regression and exact-archive Codex/Claude global/project installation, update, upgrade and intentional restore. Required PR/main checks and archive payload parity must pass. Qualification completed on source `4b67abe5584a03edd4249b23a5bc6444b63a4048`. The retained archive has SHA256 `9bbb8fb8f8c5c2fbb33fcf9291e2c5f8477f3f8b03d274202fa7a4d6ae9aedaf`, 1681197 bytes and 950 files. Both Node18/22 pass 57 core test files and all exact-archive install/update/upgrade/rollback checks. [PR32 CI](https://github.com/haonh87/Code-Factory/actions/runs/49974135163) passes 12/12; its archive is byte-identical. Human Release and the explicitly recorded GOV-EX-004 phased integration decision remain pending. Final operational DoD is not passed.

## Known Limitations

Full native Windows workflow lifecycle remains unverified unless this release records new evidence. Optional PNG/browser coverage is outside this patch. The actual selected-project fresh Claude session is a separate post-publication observation; auth or custom hooks may block it and must be reported. This release does not close the parent audit's semantic/language residuals.

## Rollback

Immediate retained baseline: immutable v2.11.0, archive SHA256 `3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e`.
The inherited v2.10.2/48 baseline is also retained, SHA256 `b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0`.
Prove 2.11.0 -> 2.11.1 -> 2.11.0 in temporary homes and retain existing 2.10.2 rollback qualification. Preserve unmanaged files and canonical context. Ordinary update refuses downgrades; restoration uses deliberate explicit installation and the recorded integration snapshot. Historical tags, archives, release records and trusted receipts remain unchanged.

## Release Gates

Native readiness is approved; it authorizes candidate work, not publication. Exact-artifact human QC/DevOps review, green reviewed-head CI and main CI are required before publishing the retained archive and SHA256SUMS. No npm registry publication is requested. Never replace an existing tag or asset. The bundled README remains a candidate snapshot; this versioned record and GitHub Release own final publication status.

## Selected Update And Fresh Session

After publication and public-download verification, update the existing CLI, personal `~/.codex` and `~/.claude`, and only the root Code-Factory project. Use explicit `--mode codex|claude --scope both --project-root /absolute/path/to/Code-Factory` from the qualified installed CLI. Snapshot managed integration and unmanaged instruction/settings bytes first; other registered projects stay unchanged.

Inspect custom hooks before a fresh project-scoped Claude session. Record actual session identity, loaded instruction sources, managed skill discovery and the selected canonical handoff, alongside a separate hook-size probe. Any diagnostic isolation must be stated. Final operational acceptance remains open until this evidence exists.
