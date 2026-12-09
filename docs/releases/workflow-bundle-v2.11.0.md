# Workflow Bundle v2.11.0

Status: **PUBLISHED** — [GitHub Release](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.0), 2026-12-08T14:39:47Z.

## Scope

Release source starts at main 0ba639fd5717e9c77139160df7e6b8e37d29d1ef and preserves
v2.10.2 session briefing and CLI update-source fixes. It integrates A3–A4 opt-in
execution evidence (d83a17e), A5 config/list/finalization corrections (d62caba),
NotebookLM pinned provisioning (dfa3d90), MCP TOML atomic encoding (3786a3a),
GitLab directional remotes (f69d40d), and spec-reference containment (f82098b).
The MCP server/installers are repository source; they are not inside the workflow tarball.
There are still 48 managed skills. Historical A5 outcomes and signed child hosts are unchanged.

## Compatibility

Legacy authoring remains supported; execution evidence is opt-in. Human review and
trusted receipt requirements are unchanged. Spec references must resolve to regular
project files within both lexical and physical boundaries. Explicit --project-root
uses only that root for config; implicit nearest-ancestor behavior remains supported.
The integrated Session Search installer supplies its current SESSIONS_ROOT template
value through the same TOML encoder: explicit SESSION_SEARCH_SESSIONS_ROOT or the
selected Codex home/sessions, separate from the allowed project boundary.

## Verification

The owning work item is work-items/a5-release-integration. Its evidence directory
records source integration, negative cases, integrated regressions and exact-archive
qualification. Packed source: ab288588a7f8f1dbd47608bd90ae5a5800c8490d.
Archive SHA256: 3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e.
Archive:1675281 bytes,950files, retained under .release-candidate/v2.11.0.
Both Node18/22 full56-file suites and exact-archive install/update/upgrade/rollback
pass. All12 CI jobs pass at26ffe9e;950 payload files match CI by bytes/modes/sizes.
Source CI: https://github.com/haonh87/Code-Factory/actions/runs/48070806786.
No current PASS or published status is inferred from readiness signatures.

## Known Limitations

Native MCP PowerShell on Windows and Bash/PowerShell on Linux pass. Full workflow
Windows lifecycle and optional PNG/browser coverage remain unverified. The inherited Claude 10,000-character
briefing cap is unchanged. No claim is made that A5 research outcomes establish
success of this integrated candidate. No new pilot attempts were run.

## Rollback

Retain the immutable published v2.10.2 artifact with SHA-256
b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0.
Qualification uses temporary homes for upgrade and restore, preserving unmanaged
files and context. Any later real installation is a separate selected-project action.

## Release Gates

Technical checks and exact-artifact human QC/Release approval are complete.
Trusted QC and DevOps receipts bind s08 SHA256
e7c8fbee1d49442c9baba9f2d1f51f720843d027d93b6295718a2a3fab1c6f9d.
Final PR and main checks passed before merge/tag/publication.
Promotion must use the verified archive bytes; no npm registry publication is implied.


## Publication Evidence

[PR26](https://github.com/haonh87/Code-Factory/pull/26) merged at
`7ff5edf723170c48e467fd60283648c545f95bef`, the immutable `v2.11.0` tag target.
[Final PR CI](https://github.com/haonh87/Code-Factory/actions/runs/48081411545)
and [main CI](https://github.com/haonh87/Code-Factory/actions/runs/48083018852)
passed all 12 jobs each. The main CI archive matches all 950 payload files by path,
content, size and mode. The original local archive was published without repacking.

| Asset | SHA-256 |
|---|---|
| workflow-bundle-2.11.0.tgz | `3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e` |
| SHA256SUMS | `13fc472df841ef7bdd8074bcbf1320fc2df226b1436c164dd6168b73f48cc8a0` |

Both downloaded assets are byte-identical to the approved originals. The public
archive passes all 4 Codex/Claude global/project install/update scenarios on
Node 22.23.2. Evidence: [publication.json](../../work-items/a5-release-integration/evidence/publication.json),
[public smoke log](../../work-items/a5-release-integration/evidence/public-smoke.log),
[main payload parity](../../work-items/a5-release-integration/evidence/main-ci-parity.json).
No tag replacement, CI bypass, npm publication or real installation was performed.
The archive's bundled README remains the pre-publication candidate snapshot; this
versioned release record and the GitHub Release own the final publication status.

## Install Or Upgrade

Download `workflow-bundle-2.11.0.tgz` and `SHA256SUMS` from the release into one folder:

```sh
shasum -a 256 -c SHA256SUMS
npm install -g ./workflow-bundle-2.11.0.tgz
wfc version
wfc status --mode codex --json
```

Review the selected home/project, then use an explicit managed update, for example
`wfc update --mode codex --scope both --project-root /absolute/path/to/project`.
Use `--mode claude` for Claude. Publication itself leaves existing installations
unchanged. For rollback retain the exact v2.10.2 artifact above and use intentional
reinstall/restore; ordinary update refuses downgrades.

The canonical work item `a5-release-integration` reached **DONE** through the official
CLI on 2026-12-08 after verified publication, with no delivery waiver. Trusted
DoD/Release signatures and the signed s08 host remain unchanged.
