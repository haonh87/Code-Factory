---
language: en
---

# Workflow bundle v2.11.2

[GitHub Release](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.2) · [Source fix](https://github.com/haonh87/Code-Factory/pull/33)

## Compatibility

Claude Code can compact a session while its working directory is below the launch root. The helper keeps the original project root for context and checkpoint files. It rejects unrelated directories, links that resolve outside the root, nested Git repositories, linked worktrees and separately managed installations. Existing context size limits and the 48 skills per harness are unchanged.

## Upgrade

Download `workflow-bundle-2.11.2.tgz` and `SHA256SUMS` from the same GitHub Release. The expected SHA-256 is `f5a4834300c99689c9e2dab8d0d31de351b016d3d7802064110e401e9fe7813b`. Verify it before installing. Run these commands in the download directory and replace the project path with the actual root.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global ./workflow-bundle-2.11.2.tgz
wfc update --mode claude --scope both --project-root /absolute/project/path
```

Repeat the last step for each managed project. Use `--mode codex` for Codex installations. Open a fresh Claude session after updating. Installing the CLI alone leaves existing hooks unchanged.

## Verification

The fix reproduced on the previous helper and passed the lifecycle suite after the change. Claude Code 2.1.353 executed a real manual compact in a synthetic project subdirectory. PreCompact, SessionStart (compact) and SessionEnd returned zero and Claude accepted the briefing. The retained package passed global and project installation and update checks for both harnesses on Node 18.20.8 and 22.23.2. Both environments also passed the restore matrix using the v2.11.1 archive.

## Rollback

The v2.11.1 package SHA-256 is `9bbb8fb8f8c5c2fbb33fcf9291e2c5f8477f3f8b03d274202fa7a4d6ae9aedaf`. Keep the integration backup and any user edits. For a deliberate rollback install the verified previous CLI archive, then use explicit `wfc install` for the affected scopes. Ordinary update refuses downgrades. The previous version requires the working directory to equal the project root at compaction.

## Known limitations

The real compaction check covered macOS. Full native Windows compaction was not exercised. The optional session search companion remains unchanged.
