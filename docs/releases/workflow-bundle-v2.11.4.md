---
language: en
---

# Workflow Bundle v2.11.4

This patch addresses missing project helpers on Claude Code startup, compaction and exit. It also adds scoped helper repair for Codex. Download `workflow-bundle-2.11.4.tgz` and `SHA256SUMS` from the [release](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.4) and verify the SHA-256 before installation.

## Upgrade

Run these commands where Claude runs. A Windows or macOS installation cannot update another checkout in WSL. Start in the intended project root and use the absolute path to the downloaded archive.

```sh
npm install --global /path/to/workflow-bundle-2.11.4.tgz
wfc update --mode claude --scope both --project-root "$PWD"
wfc doctor --mode claude --project-root "$PWD"
```

Use project scope if only the selected project should be updated. Restart Claude Code so it loads the new commands. The CLI installation alone leaves old hook commands in place. Repeat the scoped update for each checkout you use. For Codex, select `--mode codex`.

## Recovery

If a matching installation loses its helper, the new Claude commands emit a short diagnostic on stderr and exit successfully. No briefing or checkpoint is produced for that event. The commands preserve the helper's exit status when it runs, including rejection of a different checkout. Use doctor even if the host hides stderr on successful hooks.

```sh
wfc doctor --mode claude --project-root "$PWD" --json
wfc repair --mode claude --project-root "$PWD" --dry-run
wfc repair --mode claude --project-root "$PWD"
wfc doctor --mode claude --project-root "$PWD"
```

Repair checks the bundled helper against a pinned SHA-256 and the selected project's installation record. It requires an explicit mode and root. It never overwrites an existing file or changes settings, instructions or the runtime registry. A healthy file is a no-op. On an older installation use the matching CLI or upgrade first.

For settings copied without the installation manifest, review the existing configuration and back up local changes. On a checkout with only settings and no other managed files, run `wfc install --mode claude --scope project --project-root "$PWD"`. The installer recognizes an exact v2.11.3 or v2.11.4 group once. Duplicate commands, mixed groups and unknown file ownership require review. Restore a trusted backup if the remaining files conflict. Avoid copying an installation manifest from a different checkout.

## Verification and rollback

The reviewed archive SHA-256 is `24bf0032a61cfbe8b6f2a0a30db3ffd225d7146b209a6ad3353f47b05c04a124`. The artifact checks run the actual configured commands with synthetic startup, resume, compact, clear and exit inputs. The Windows job exercises both a native shell and a WSL 1 distribution on a mounted Windows drive. These tests do not require a Claude account.

Retain the pre-upgrade backup. For an intentional downgrade, explicitly install the verified [v2.11.3 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.3) with SHA-256 `f79714b4e7643fb697dd99d6b2585ba023969809d15ea8a33954fb6a09adc920` and reinstall the selected scopes. That release uses the older hook commands. Its missing-helper failure can recur.
