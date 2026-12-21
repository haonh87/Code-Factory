---
language: en
---

# Workflow bundle v2.11.3 candidate

This patch adds read-only diagnostics to the CLI and more specific errors to the Claude context helper. The previous release remains [v2.11.2](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.2).

## Usage

Run `wfc doctor` from a project or child directory. The search stops at the nearest managed installation or Git checkout. An explicit `--project-root` selects only that directory. Use `--runtime-home` to inspect a custom installation.

```sh
wfc doctor --mode claude --project-root "$PWD" --json
wfc doctor --mode codex --project-root "$PWD" --json
```

With a specified mode the JSON result is one report. Without a mode, two detected installations produce an array of reports. Each report includes the working directory, project root, mode, CLI and installed versions, Node.js details and diagnostic checks. Exit codes are 0 for healthy, 1 for findings and 2 for an invalid selection or arguments. Paths can identify local users and projects. Review them before sharing output.

| Finding | Next action |
| --- | --- |
| `WFC_NODE_PATH`, `WFC_NODE_VERSION` | Verify Node 18 or newer in the environment that launches Claude. |
| `WFC_REGISTRY_VERSION`, `WFC_GLOBAL_VERSION`, `WFC_PROJECT_VERSION` | Check the active CLI and selected runtime home. Update the intended scopes after backing up local changes. |
| `WFC_HOOK_CONFLICT`, `WFC_HOOKS_DISABLED`, `WFC_SETTINGS_INVALID` | Review the three managed event entries and project settings. Preserve unrelated hooks. |
| `WFC_HELPER_MODIFIED`, `WFC_PROJECT_POLICY_MODIFIED` | Review changed managed files against their manifest before reinstalling. |
| `WFC_CWD_OUTSIDE`, `WFC_CWD_REPOSITORY`, `WFC_CWD_WORKTREE`, `WFC_CWD_INSTALLATION` | Return to the current project or start an independent session in the other checkout. |
| `WFC_CWD_UNAVAILABLE`, `WFC_CWD_INVALID` | Select an existing, absolute directory. |
| `WFC_REPORT_INVALID`, `WFC_REPORT_OWNER` | Inspect the named canonical report and its owner. |

## Verification

The candidate archive is `workflow-bundle-2.11.3.tgz` with SHA-256 `f79714b4e7643fb697dd99d6b2585ba023969809d15ea8a33954fb6a09adc920`. The exact-package test in Workflow Guardrails now runs the installed doctor and checks startup, resume, compact and clear from a child directory, quiet PreCompact and SessionEnd checkpoints, and rejection of a nested worktree. These are local hook input simulations and need no Claude account.

## Known limitations

The command checks the current process environment and managed files against their local manifests. It does not execute hook commands, inspect transcripts, verify remote services or prove that another process has the same PATH. A healthy result cannot establish that a live session consumed the briefing. A project helper installed before this change still uses the previous error messages until explicitly updated.

## Rollback

The retained v2.11.2 archive SHA-256 is `f5a4834300c99689c9e2dab8d0d31de351b016d3d7802064110e401e9fe7813b`. Test restoration using an isolated runtime home. For an intentional downgrade, restore the verified CLI and use explicit installation for the affected scopes. Preserve existing integration backups, user settings and project context.
