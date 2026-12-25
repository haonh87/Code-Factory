---
language: en
---

# Workflow Bundle v2.12.3

Codex and Claude now receive the English identifier rule directly in their global and project instructions, including for quick edits, examples and tests. The implementation and review skills flag new unaccented Vietnamese identifiers and mixed names as blocking findings.

Use `customerId`, `getOrderById` and `PAYMENT_TIMEOUT_MS` for new variables, functions and environment settings. Check declarations, references, configuration and deployment manifests before handoff. Preserve fixed external keys at the integration boundary and map them to English names internally. User-facing Vietnamese keeps its diacritics.

This rule guides generation and review. It does not install a pre-commit hook, scan all repository contents or rename legacy identifiers.

## Upgrade from v2.12.2

Download [workflow-bundle-2.12.3.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.3) into a separate directory. Verify the archive SHA-256 `9df8592e037e6e14d3008205ddff6789544756e8413ae3b9ef609b5010b53553`. Run these commands in each environment that hosts the CLI, including WSL when applicable.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global ./workflow-bundle-2.12.3.tgz
wfc update --all --dry-run
```

Review the registered targets, then run the following commands and start fresh sessions.

```sh
wfc update --all
wfc doctor --all
wfc backup verify
```

To limit an update to Claude, add `--mode claude` to both update commands and the doctor command. Bulk upgrade recognizes the exact published v2.12.2 bytes of the affected skills and references. Unexpected local changes stop the update before writes. Review any conflict and preserve private edits before retrying. Existing instructions outside managed blocks remain intact.

## Rollback

Use the automatic update's backup ID to preview `wfc rollback --id "$ID" --dry-run`. Review the file list before repeating without `--dry-run`. Restore the CLI separately using the [v2.12.2 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.2) with SHA-256 `6f778dd4d7d54871bb7d6f917fcf164f2c85200f00e002d88342068c54eab9ba`. User preferences outside managed blocks survive a rollback.
