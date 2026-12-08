# GitLab MCP

This MCP server covers the phase 1 local workflow for an existing GitLab repository:

1. `inspect_repository`
2. `pull_current_branch`
3. `push_current_branch`

It is intentionally small. It does not create repositories, open merge requests, manage CI/CD, or replace a full GitLab platform MCP.

## Scope

- Existing repository only
- GitLab lane only
- Self-hosted host default: `gitlab.ggg.com.vn`
- SSH-first workflow
- Pull is always `--ff-only`

## Guardrails

- Only works inside `GITLAB_ALLOWED_ROOT`
- Fails fast if the current branch has no upstream
- Fails fast if `pull_current_branch` sees a dirty working tree
- Validates the effective fetch URL for pull and every effective push URL for push
- Allows only HTTPS and SSH URLs with an exact, case-insensitive `GITLAB_HOST` match
- Does not force push, rewrite history, merge, or rebase
- Does not change the existing `github-push` lane

## Standard Runtime Note

The workflow lane treats `zereight/gitlab-mcp` as the GitLab standard reference. This package is the thin local wrapper for the approved phase 1 repo workflow in this repository.

## Environment

| Variable | Required | Purpose |
|---|---|---|
| `GITLAB_ALLOWED_ROOT` | Recommended | Limits which repositories can be touched |
| `GITLAB_HOST` | Optional | Expected GitLab host, default `gitlab.ggg.com.vn` |

## Install

```bash
cd mcp/gitlab
npm install
```

Or use the installer:

```bash
bash adapters/mcp/install-gitlab.sh
```

The installer:

- installs dependencies for `mcp/gitlab`
- renders `codex-config.toml.template` into `~/.codex/config.toml`
- sets `GITLAB_ALLOWED_ROOT` to the parent of the current repository by default
- keeps the managed block separate from the existing `github-push` MCP

Override the defaults if needed:

```bash
bash adapters/mcp/install-gitlab.sh --allowed-root "$HOME/Documents/workspaces" --gitlab-host "gitlab.ggg.com.vn"
```

PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File adapters/mcp/install-gitlab.ps1
```

## Run

```bash
cd mcp/gitlab
node src/index.js
```

## Codex Config Template

The committed template is `codex-config.toml.template`. The installer renders machine-local values into `~/.codex/config.toml`.

```toml
[mcp_servers.{{SERVER_NAME}}]
command = "node"
args = ["{{ENTRY_POINT}}"]
cwd = "{{MCP_ROOT}}"
env = { GITLAB_ALLOWED_ROOT = "{{ALLOWED_ROOT}}", GITLAB_HOST = "{{GITLAB_HOST}}" }
```

## Tool List

### `inspect_repository`

Input:

```json
{
  "repoPath": "/workspace/demo"
}
```

Returns repository status, current branch, tracked upstream, remotes, and GitLab
remote policy metadata. `gitLabRemote.directions.fetch` and `.push` each expose
`effectiveUrls`, `resolved` and `hostMatchesExpected`. The existing top-level
`hostMatchesExpected` is true only when both directions pass. Its legacy selected
URL fields describe fetch; operation results describe the requested direction.
An unresolved URL is reported as invalid, without starting a transfer.

### `pull_current_branch`

Input:

```json
{
  "repoPath": "/workspace/demo"
}
```

Behavior:

- requires a clean working tree
- requires an upstream on the current branch
- checks the first effective fetch URL, independently of push URLs
- runs `git pull --ff-only`

### `push_current_branch`

Input:

```json
{
  "repoPath": "/workspace/demo",
  "dryRun": false
}
```

Behavior:

- requires an upstream on the current branch
- pushes `HEAD` to the tracked upstream branch
- supports `dryRun`
- checks every effective push URL before starting even a dry run

## Direction-specific endpoint policy

The wrapper asks Git for its resolved URLs using `remote get-url` for fetch and
`remote get-url --push --all` for push. Git applies `insteadOf`, `pushInsteadOf`
and remote URL fallback rules. The wrapper does not reimplement those rules or
use `remote -v` display data as authorization. With several remote URLs, Git
fetches from the first; absent explicit push URLs, all remote URLs are push
targets. With several explicit push URLs, every target must pass before any
push is started. One disallowed or unresolved target rejects the whole operation.

Because `get-url` prints one URL per line, the wrapper first reads configured
source URLs and rewrite records with NUL framing. Whitespace/control ambiguity
in those records is rejected, including ambiguous rewrite rules even when unused
by this particular remote. Git's final line terminator is removed without trimming
the URL. Percent-encoded hostnames are rejected rather than normalized into an
allowed hostname; encoded path/userinfo values remain supported.

For example, an allowed fetch URL plus a disallowed push URL permits pull but
rejects push. An allowed push URL cannot authorize pull from a disallowed fetch
URL. This applies equally to `dryRun`. `branch.<name>.pushRemote` and
`remote.pushDefault` do not select another target: this tool retains its explicit
tracked-upstream remote and branch contract.

Supported forms are `https://host/group/repo.git`, `ssh://git@host/group/repo.git`
and `[user@]host:group/repo.git`. A hostname suffix is not an exact match.
Local/file URLs, HTTP, git://, custom helper transports, malformed URLs and raw
whitespace/control/backslash ambiguities fail closed. This intentionally rejects
some schemes previously accepted by the generic URL parser. Remote/ref operands
are passed after `--`; the wrapper does not evaluate them as shell commands.

Endpoint validation checks the configured URL hostname after Git rewriting. It
does not constrain DNS, SSH host aliases/configuration, proxies, HTTP redirects,
hooks or all Git configuration effects. The Git binary and repository config
remain trusted; configuration must not be changed concurrently with operations.
The check and transfer are not atomic against hostile same-user config writers.
Operation authentication diagnostics name the selected direction and endpoint
count instead of appending an unrelated URL from the opposite direction. Git's
own original error is retained; callers should still treat Git diagnostics and
returned remote metadata as potentially sensitive.

## Verification

Run `npm --prefix mcp/gitlab test` and `npm --prefix mcp/gitlab run check` from the
repository root. Endpoint tests use real Git URL resolution in temporary
repositories, with system/global config and credentials isolated. Pull/push
processes in those tests are intercepted and never reach a remote; a file-only
transport environment adds a second guard. Existing local bare-repository tests
also use file-only transport. Host user config and real credentials are not used.

The local-fetch/allowed-push fixture now expects denial; it previously depended
on SEC-005. A separate intercepted regression checks the ff-only failure message.
Containment tests are unchanged. Results identify the platform actually tested;
macOS tests do not establish native Windows parity or live GitLab compatibility.

## Suggested Flow

1. `inspect_repository`
2. `pull_current_branch`
3. `push_current_branch`

## Physical path boundary

Configured roots must exist and resolve to directories. Paths are checked against the
configured root and its canonical location; symlinks inside the root are accepted only
when their physical targets remain inside it. Returned path fields may use canonical
spellings. Missing roots, invalid inputs, dangling/cyclic links, non-directory ancestors
and filesystem errors fail closed. Segment-aware checks allow names such as `..notes`.

GitLab operations require an existing repository directory and recheck its physical path
before each Git invocation. This server does not create missing repositories.

These checks assume administrator-controlled configuration, trusted Git/cass binaries and
filesystem directories that are not concurrently replaced by a hostile local process.
Revalidation reduces stale checks; it does not provide atomic confinement. Hard links,
repository hooks/configuration, external `.git` metadata and remote-host policy are
separate boundaries. No live rollout is implied by this change.

Containment tests use temporary fixtures and stub child processes. Local Git positive
controls isolate configuration, credentials and network transports. Directory fixtures
select junctions on Windows, but native Windows validation must run before Windows rollout;
macOS results are not Windows evidence.
