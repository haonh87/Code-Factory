---
language: en
---

# Workflow Bundle v2.12.2

Claude can compact or end a session while its working directory is inside a nested Git repository. When the parent project's hook encounters a child `.git` directory, `PreCompact`, `SessionStart` with source `compact`, and `SessionEnd` now return success without emitting context or writing a checkpoint. The parent checkpoint stays intact. This also covers idle compaction. Leave idle compaction enabled.

## Scope

Ordinary subdirectories continue to use the original root. Startup, resume and clear still report a nested repository mismatch. Paths outside the project, linked worktrees with a `.git` file and separate installation boundaries retain their checks. The hook never switches to the child project. Open a separate session there if you need its own context.

## Upgrade

Download [workflow-bundle-2.12.2.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.2). Verify SHA-256 `6f778dd4d7d54871bb7d6f917fcf164f2c85200f00e002d88342068c54eab9ba`. Run the following commands in the environment hosting Claude, including inside WSL for a WSL installation. From the parent project root, use the same runtime home as the existing installation.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global ./workflow-bundle-2.12.2.tgz
wfc update --mode claude --scope project --project-root "$PWD"
wfc doctor --mode claude --project-root "$PWD"
```

For registered installations, preview `wfc update --all --dry-run` and review the targets before running `wfc update --all`. Restart Claude after updating the managed helper. The CLI upgrade alone cannot change an existing project copy.

## Rollback

For a bulk update, preview `wfc rollback --id "$ID" --dry-run` with the returned backup ID. Verify the proposed changes before removing `--dry-run`. Restore the CLI separately using the [v2.12.1 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.1) with SHA-256 `8169178f663b9fef37062932365767250f123dd592a6dc35cc6371865509d21d`. For an individual project update, reinstall that CLI and repeat the project update with the matching archive.
