# MCP installer configuration updates

The `install-github-push`, `install-gitlab`, `install-notebooklm` and
`install-session-search` scripts share a local Node updater for `config.toml`.
Existing command-line options remain available through each script's help.
Keep `lib/` beside the scripts when copying an adapter; copying one script alone
is no longer sufficient. Node.js >=20 is required by these MCP integrations.

Paths and environment values are encoded as TOML strings. Quotes, backslashes,
control characters and Unicode cannot create extra tables or settings. Both
shells pass data through process environment variables without evaluating it as
shell code. PowerShell restores the caller's previous variables after the call.
PowerShell paths use their native separators; the updater escapes Windows
backslashes as TOML data. POSIX backslashes remain literal filename characters.

The updater parses the existing document and candidate before replacement.
It changes the selected `[mcp_servers.<name>]` table and its descendant sections,
preserving the source slices outside those sections. Unrelated comments,
multiline strings, integers and timestamp precision are retained. Running the
same installer again is byte-idempotent. Existing legacy managed comments may
remain; the updater does not remove arbitrary comment lines from the document.

Configuration updates fail without replacing the original when input is invalid
UTF-8/TOML, the target is a symlink/non-regular file, or the update cannot be proven
to preserve unrelated values. Use explicit server tables if an inline/root-dotted
target definition is rejected. Resource bounds are 256 KiB per document/template,
128 header-like candidate lines and parser depth 100. Header-looking lines inside
multiline strings count toward the limit but are not treated as table boundaries.
If a limit is exceeded, reduce or normalize the config and retry; no lossy fallback
is attempted. Diagnostics do not print parser source excerpts from private config.

Publication uses an exclusive temporary file in the destination directory and
rename after validation. Existing permission bits are preserved; a new file uses
0600. Failure cleans the updater's temporary file. An observed concurrent change
is rejected, but the final byte/type recheck is not a lock against hostile
same-user writers. Filesystem ACLs, extended attributes, hard-link identity and
power-loss durability beyond file fsync/rename are not preserved or guaranteed.
Install only when other config writers are idle.

The parser is vendored, pinned and licensed in [lib/vendor/README.md](lib/vendor/README.md).
No parser is downloaded at installation time. The GitHub, GitLab and Session
Search adapters retain their existing `npm install` step; dependency acquisition
can therefore occur before a config error is reported. NotebookLM remains
configuration-only and prints its explicit pinned package preparation command.
This change does not provision packages, log in or contact upstream MCP services
on behalf of the NotebookLM installer.

Run isolated checks from the repository root:

```sh
node --test adapters/mcp/test/*.test.cjs
npm --prefix mcp/notebooklm test
```

Tests use temporary homes/repositories and stub installer dependencies. Python
3.11+ `tomllib` is an independent test oracle, not an installer prerequisite.
Install `pwsh` or place a portable runtime on PATH to execute PowerShell fixtures.
The recorded development run used Node 26.5.0, Python 3.14.6 and PowerShell 7.6.10
on macOS arm64. Native Windows/Windows PowerShell 5.1 is not covered by that run;
its platform result must be reported separately. The NotebookLM provisioning
regression also uses a synthetic dependency and a temporary loopback index.
