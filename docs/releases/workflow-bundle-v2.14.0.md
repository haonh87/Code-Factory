---
language: en
status: approved
---

# workflow-bundle v2.14.0

Enable identifier checks during Codex or Claude edits. The checker reports new names and suggests English replacements. It can request one correction at Stop. Installation is optional for each assistant.

## Install

Download [workflow-bundle-2.14.0.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.14.0) into a separate directory. Verify SHA-256 `174de848d0f564fdf9f7a219f9ac78b1864bf9f6c13333b83b3306b7aed2d9d7` before installation.

```sh
shasum -a 256 -c SHA256SUMS
npm install -g ./workflow-bundle-2.14.0.tgz
wfc version
```

On Linux use `sha256sum -c SHA256SUMS`. In PowerShell compare `Get-FileHash .\workflow-bundle-2.14.0.tgz -Algorithm SHA256` with the digest above. Use Node 18 or later and npm 9 or later. Keep Node and Git on PATH.

## Compatibility

Install from a stable path and use one mode at a time. Run `wfc lint agent install --mode codex` or substitute `claude`. Check definitions with `wfc lint agent status --mode codex`. Check the selected project with `wfc doctor --mode codex --json` or all registered targets with `wfc doctor --all`. The additive `identifier_hooks` object reports configuration, enabled, trust, version and action. Existing status and Git pre-commit remain independent.

## Known Limitations

Git working changes may include concurrent edits. The dictionary, supported syntax and exceptions remain unchanged. Parser failures signal incomplete coverage. Stop requests at most one correction. Doctor reads supported user settings locally. Unavailable evidence stays unknown and does not cause failure by itself. Check the exact commands in a fresh Codex session with `/hooks`. Review enabled state and trust independently. Claude trust is inapplicable.

## Migration

Keep a private backup of the original settings, pilot directory and verified v2.13.0 archive. A different owner path causes a conflict. Use the prior owner to remove only its own definitions, for example `node ~/.workflow-bundle/identifier-review/workflow-lint.js agent remove --mode codex`. Stop on edited or duplicate groups. Opt in explicitly from v2.14.0 and review changed commands before use. Handle Claude independently.

## Verification

The same archive passed 57 installed tests per Node version on macOS arm64 with Node 18.20.8 and 22.23.2. Each version passed four install and update scenarios and four rollback scenarios across Codex and Claude. The source suite passed 61 test files and the package audit. Native checks covered Codex hook discovery and Claude feedback using a local model fixture.

With 100 untracked files, PostToolUse p95 rose from 109 ms in the pilot to 163 ms in this build over 20 samples. Timing depends on the checkout and machine.

## Rollback

Before removing v2.14.0 use `wfc lint agent remove --mode codex` or `--mode claude`. Restore the previous CLI from workflow-bundle-2.13.0.tgz with SHA-256 `357aec5df99f3dfd8b800bb4bba0bb90cd0ce1121da7ddd29d305dbb7dfe7134`. Restore previous workflow integrations from their verified backup if updated. For a previous pilot, use its own `agent install` and check all three commands, trust, unrelated settings and pre-commit before retiring v2.14.0.

## Release Gates

QC approved technical completion and DevOps approved the release handoff. GitHub Releases distributes the verified archive. npm registry publication and rollout to user machines are separate.
