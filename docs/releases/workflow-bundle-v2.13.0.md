---
language: en
---

# Workflow Bundle v2.13.0

`wfc lint` checks the English naming rule introduced in v2.12.3. It reports the file, line, identifier and a suggested replacement. It leaves the source untouched. A new GitHub Actions job checks changes in Code Factory. Pre-commit checks in other repositories remain opt-in.

## Check new identifiers

Run `wfc lint` or `wfc lint --changed` from a Git checkout to compare working files with HEAD, including nonignored untracked files. Use `--staged` for the exact Git index, including staged exceptions. Use `--all` to also list legacy findings. For CI, fetch the base commit and use `wfc lint --changed --base "$BASE_SHA"`. Add `--json` for structured results. Exit codes are 0 for clean or legacy only, 1 for new matches and 2 for execution errors.

The offline dictionary flags known Vietnamese phrases in ASCII names, including mixed names. Suggestions require review. Counts are compared per file and name, following Git-detected renames. The checker parses JS, TS, JSX, TSX, JSON and JSONC with Babel. It recognizes common declarations in Python and SQL DDL and keys in .env samples, YAML, TOML, INI and properties files. Those readers cover a subset of each format. Unsupported extensions and symlinks are skipped. Supported files over 4 MiB and Babel parse failures produce errors. Keep reviewing names that the dictionary misses.

For a fixed external key, map it to English internally. If needed, commit an exact exception in `.wfc-lint.json` at the Git root.

```json
{"allow":[{"file":"src/partner.ts","identifier":"maKhachHang","reason":"Partner wire contract"}]}
```

To opt in per repository, ensure Git can find `wfc` on PATH and run `wfc lint hook install`. Inspect with `wfc lint hook status` or undo with `wfc lint hook remove`. Manage shared hooks from the main checkout. With an existing hook or custom `core.hooksPath`, integrate `wfc lint --staged` manually and propagate its exit status.

## Upgrade from v2.12.3

Download [workflow-bundle-2.13.0.tgz and SHA256SUMS](https://github.com/haonh87/Code-Factory/releases/tag/v2.13.0) into a separate directory. Verify SHA-256 `357aec5df99f3dfd8b800bb4bba0bb90cd0ce1121da7ddd29d305dbb7dfe7134`. Repeat in each environment where the CLI runs, including WSL if applicable.

```sh
shasum -a 256 -c SHA256SUMS
npm install --global --ignore-scripts ./workflow-bundle-2.13.0.tgz
wfc update --all --dry-run
```

Review the targets, then run `wfc update --all`, `wfc doctor --all` and `wfc backup verify`. Keep the backup ID. The update preserves the existing Codex and Claude naming policy.

## GitHub Actions example

Save the following as `.github/workflows/identifier-language.yml` in a repository that wants PR checks. The job uses the verified release archive and reads the full Git history to compare against the PR base.

```yaml
name: Identifier language
on: pull_request
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version: "22"
      - name: Install verified CLI
        working-directory: ${{ runner.temp }}
        run: |
          curl -fsSLO https://github.com/haonh87/Code-Factory/releases/download/v2.13.0/workflow-bundle-2.13.0.tgz
          echo '357aec5df99f3dfd8b800bb4bba0bb90cd0ce1121da7ddd29d305dbb7dfe7134  workflow-bundle-2.13.0.tgz' | sha256sum -c -
          npm install --global --ignore-scripts ./workflow-bundle-2.13.0.tgz
      - name: Check new identifiers
        env:
          BASE_SHA: ${{ github.event.pull_request.base.sha }}
        run: wfc lint --changed --base "$BASE_SHA"
```

## Rollback

Remove any optional hook with `wfc lint hook remove` before downgrading. Revert manually added hook or workflow lines separately. Preview `wfc rollback --id "$ID" --dry-run` with the backup ID. Review the file list before repeating without `--dry-run`. Restore the CLI separately from the [v2.12.3 archive](https://github.com/haonh87/Code-Factory/releases/tag/v2.12.3) with SHA-256 `9df8592e037e6e14d3008205ddff6789544756e8413ae3b9ef609b5010b53553`.
