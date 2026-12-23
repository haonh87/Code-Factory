---
language: en
---

# Workflow Bundle v2.12.1

This patch adds backup inspection, recovery after an interrupted update and opt-in retention for existing Codex and Claude installations.

## Install and check

Download [workflow-bundle-2.12.1.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.1). The archive SHA-256 is `8169178f663b9fef37062932365767250f123dd592a6dc35cc6371865509d21d`. Run these commands in the same environment that runs your CLI, including inside WSL when applicable.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global ./workflow-bundle-2.12.1.tgz
wfc status --all
wfc doctor --all
wfc update --all --dry-run
```

Review the registered roots and proposed changes before running `wfc update --all`. Restart affected sessions. Doctor reports stale hook paths and version drift between the runtime, CLI and project. After switching worktrees or branches, inspect any reported settings conflict before repair. Use `wfc repair --all --dry-run` to preview restoration of missing managed helpers.

## Recover a write

```sh
wfc backup list
wfc backup verify --json
wfc recovery status
wfc recovery resume --id "$ID" --dry-run
wfc rollback --latest --dry-run
```

Set `ID` to the desired snapshot ID. Choose one recovery action and review its preview before removing `--dry-run`. Resume replays the staged plan using the same CLI version, skipping completed files. If the process stopped during a write, inspect locks and check for live writers before retrying. Resolve any unexpected edits first. A v2.12.0 snapshot supports verification and rollback only.

`--latest` selects the newest completed update or repair and stops on pending work, ambiguity or an already reversed latest write. Use `wfc rollback --id "$ID" --dry-run` for an explicit selection. Rollback covers managed files. To downgrade the CLI separately, verify the [v2.12.0 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.0) against `f18dd7d0ce2ed399abb36c0de0f6b66a348dfed501306e88fe8b6616b3a23410` and install it with npm after restoring the project files.

## Retention

Keep `~/.workflow-bundle/backups/` private. Staged files can contain user settings. Verification checks snapshot integrity and journal structure. Review the source of any transferred backup before use.

```sh
wfc backup prune --keep 5 --days 30 --max-mb 512
```

The preview lists older automatic writes eligible for removal. Add `--apply` only after reviewing the IDs. Manual backups, undo snapshots, pending operations and the latest write per runtime are protected, so storage may remain above the requested limit. A damaged backup blocks pruning.
