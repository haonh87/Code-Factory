---
language: en
---

# Workflow Bundle v2.12.0

Manage registered Codex and Claude installations on the current machine. Run the commands separately inside WSL if that is where Claude runs. Both registries are selected by default. Add `--mode claude` or `--mode codex` for a single runtime. A custom `--runtime-home` requires a mode and must be supplied again for rollback.

## Install and inspect

Download [workflow-bundle-2.12.0.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.0). The SHA-256 of the archive is `f18dd7d0ce2ed399abb36c0de0f6b66a348dfed501306e88fe8b6616b3a23410`. Verify the archive in the download directory.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global ./workflow-bundle-2.12.0.tgz
wfc status --all
wfc doctor --all --json
wfc update --all --dry-run
```

The new CLI can report version differences before existing projects are updated. Inspect other findings before proceeding. Only the current registry on this host supplies targets. A missing or linked root, newer installed version or conflicting managed file blocks a bulk write. The existing single-project commands remain available.

## Update or repair

```sh
wfc backup
wfc update --all
wfc doctor --all
wfc repair --all --dry-run
```

Review the proposed paths. Use `wfc repair --all` only when the preview identifies missing helpers with matching installation records. The repair cannot reconstruct a lost manifest. Project settings, user hooks and extra local skill files are preserved. A changed installed skill with no trustworthy previous digest needs a separate review. Updates cover the recorded installation scopes. An already current installation needs no writes. Restart the affected sessions after an update.

## Recovery

An update or repair that changes files creates a private snapshot before applying the plan. Use the returned `backup_id` to undo that operation. Keep `~/.workflow-bundle/backups/` private. Snapshots may include configuration and instructions. They exclude session caches and transcripts. Manual backups recover missing files only. A rollback that changes files creates an `undo_id` for the reverse operation.

```sh
wfc rollback --id ID --dry-run
wfc rollback --id ID
```

Each root is written and verified separately. If interrupted, inspect `~/.workflow-bundle/backups/ID/journal.jsonl` for the prepared operation and the last verified root. Check any remaining installation lock with its owner. Rerun the rollback preview using the matching directory name as the ID. Recovery skips files already restored and refuses unrecognized subsequent edits. Reconcile any reported conflicts before retrying.

CLI binaries are installed separately. To revert the CLI itself after restoring the previous runtime state, reinstall the verified [v2.11.4 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.4) with SHA-256 `24bf0032a61cfbe8b6f2a0a30db3ffd225d7146b209a6ad3353f47b05c04a124`. Run the earlier version's single-project doctor after downgrade.

## Verification

Use `--json` for automation. Exit 0 means success, 1 indicates findings or an operational failure and 2 indicates invalid arguments. The release tests cover both modes, interrupted writes, edited files, backup integrity, repeated runs, rollback and the Claude lifecycle. Native Windows and WSL checks use fixture projects. A successful CI test cannot establish the state of an individual workstation.
