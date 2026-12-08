# workflow-bundle v2.11.0 candidate

Status: unpublished; technical qualification and human QC/Release approved; promotion pending. No release tag or asset is created by this record.

## Scope

Candidate source starts at main 0ba639fd5717e9c77139160df7e6b8e37d29d1ef and preserves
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
Require final PR/main checks before merge/tag/publication.
Promotion must use the verified archive bytes; no npm registry publication is implied.
