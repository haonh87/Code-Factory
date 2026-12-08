# NotebookLM MCP

This thin Node launcher forwards stdio to the upstream `notebooklm-mcp` server.
NotebookLM remains an auxiliary document/research tool; workflow notes and approved
specifications remain the source of truth for project decisions. Upstream tools
can change notebooks, sources and sharing; use those operations only when requested.

## Requirements and reviewed dependency

- Node.js >=20, `uv`/`uvx` (verified with uv 0.11.32), and an existing local Python >=3.11.
- `uvx` in PATH or `NOTEBOOKLM_MCP_UVX_BIN` set to its executable path.
- Network access for explicit preparation and for actual NotebookLM service calls.
- Authentication through the upstream CLI when you choose to use an account.

The reviewed top-level wheel is `notebooklm-mcp-cli==0.11.5`, from
[PyPI 0.11.5](https://pypi.org/project/notebooklm-mcp-cli/0.11.5/).
Its immutable URL, filename and SHA-256 are defined together in [src/core.js](src/core.js):

```text
9d541cf718ef402cee7ff0e169294090bf5ae1d778163aeda913341e756444c9
```

This pins and verifies the top-level wheel only. Transitive Python dependencies
retain upstream version ranges and resolve during preparation; this is **not** a
fully locked dependency graph or a security certification of upstream code.
The local filesystem, `uvx`, Python and uv's prepared environment are trusted.
Pinning does not guarantee compatibility with NotebookLM's internal APIs.

## Register and prepare

No npm dependencies are required. Registration is configuration-only: it checks
Node/uvx and renders [codex-config.toml.template](codex-config.toml.template),
preserving unrelated config. It never downloads packages, prepares Python or logs in.

From the repository root, register using one of:

```bash
bash adapters/mcp/install-notebooklm.sh
# Optional: --repo-root PATH --codex-home PATH --uvx-bin PATH
```

```powershell
powershell -ExecutionPolicy Bypass -File adapters/mcp/install-notebooklm.ps1
# Optional: -RepoRoot PATH -CodexHome PATH -UvxBin PATH
```

Then explicitly prepare the reviewed artifact and Python dependencies:

```bash
node mcp/notebooklm/src/provision.js
```

The same Node command works in PowerShell. If you passed a custom uvx path to the
installer, set `NOTEBOOKLM_MCP_UVX_BIN` to that path in this terminal as well.
Preparation downloads only the exact wheel URL, limits the download to 8 MiB and
30 seconds, and allows at most three HTTPS redirects on `files.pythonhosted.org`.
It verifies SHA-256 before atomic cache publication or execution. A failed download
or digest mismatch leaves a previous valid artifact intact. It then runs the local
wheel's `notebooklm-mcp --help` through isolated uvx to acquire dependencies explicitly.
This executes upstream code; no login, private notebook operation or global tool
installation is performed. Python downloads are disabled; install Python separately.

The wheel lives at:

```text
<cache-base>/0.11.5/<sha256>/notebooklm_mcp_cli-0.11.5-py3-none-any.whl
```

The default cache base is `~/.cache/code-factory/notebooklm`; override with
`NOTEBOOKLM_MCP_CACHE_DIR`. Use the same override and uv cache settings in the MCP
host and preparation terminal. An override in your terminal is not automatically
added to the generated MCP config.

## Run and authenticate

```bash
node mcp/notebooklm/src/index.js
```

The launcher checks that the cached wheel is a regular, non-symlink file with the
reviewed hash, then executes this argv (the local path is one argument):

```text
uvx --offline --no-config --isolated --no-python-downloads --from <verified-local-wheel> notebooklm-mcp
```

Passthrough arguments, stdio, uvx override, child exit codes and signal diagnostics
are preserved. No shell interprets arguments. Missing/corrupt wheel or evicted uv
cache causes a nonzero exit with the explicit preparation command; there is no
online fallback. Re-run preparation after fixing tools/network or losing caches.
`--offline` controls uv package resolution, **not** NotebookLM service traffic.

Preparation prints a pinned local-wheel `nlm login` command. Run it yourself if
authentication is needed. Using the same printed command prefix, replace the final
`nlm login` with `nlm login --check` or `nlm doctor` for upstream diagnostics. These
are explicit upstream operations and may use the network. Do not use `nlm --version`
as a network-free smoke check: this upstream release checks for updates there.
Never put account cookies or tokens in the repository or test fixtures.

## Upgrade and rollback

To upgrade, review a specific wheel/version from PyPI, inspect its metadata and
compatibility, obtain its exact SHA-256, then update the single identity in
`src/core.js` through review. Run the regression suite and explicitly prepare that
identity before restarting MCP. Do not replace the pin with `latest` or an
unversioned package requirement.

Rollback restores a **previously reviewed** source identity and matching wheel,
then explicitly prepares that version. Retain previous reviewed artifacts as
needed. Returning to the legacy unpinned launcher is not a safe dependency rollback.
These operations do not migrate or rewrite your saved NotebookLM credentials.

## Verification

```bash
npm --prefix mcp/notebooklm run check
node --check mcp/notebooklm/src/provision.js
bash -n adapters/mcp/install-notebooklm.sh
```

Fixtures use temporary caches/config and synthetic wheels without authentication.
PowerShell installer fixtures run when `pwsh` is available and report a skip
otherwise; a POSIX pass does not establish native Windows compatibility.
