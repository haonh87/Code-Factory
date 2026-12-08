import { spawn } from "node:child_process";
import path from "node:path";
import { realpathSync, statSync } from "node:fs";

function getAllowedRoot() {
  return path.resolve(process.env.GITLAB_ALLOWED_ROOT ?? process.cwd());
}

function getExpectedGitLabHost() {
  return String(process.env.GITLAB_HOST ?? "gitlab.ggg.com.vn").trim().toLowerCase();
}

function normalizeGitPath(value) {
  return value.replace(/\\/g, "/");
}

function isPathInside(childPath, parentPath) {
  const relative = path.relative(parentPath, childPath);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

// Administrative roots and filesystem writers are trusted. These checks are not
// atomic confinement against a process concurrently replacing directories.
export function resolveRepoPath(repoPath, allowedRoot = getAllowedRoot()) {
  try {
    if (typeof allowedRoot !== "string" || !allowedRoot || allowedRoot.includes("\0")) throw new Error();
    const root = path.resolve(allowedRoot);
    const physicalRoot = realpathSync(root);
    if (!statSync(physicalRoot).isDirectory()) throw new Error();
    const input = repoPath === undefined ? root : repoPath;
    if (typeof input !== "string" || !input || input.includes("\0")) throw new Error();
    const candidate = path.resolve(input);
    if (!isPathInside(candidate, root) && !isPathInside(candidate, physicalRoot)) throw new Error();
    const physical = realpathSync(candidate);
    if (!isPathInside(physical, physicalRoot) || !statSync(physical).isDirectory()) throw new Error();
    return physical;
  } catch {
    throw new Error("Repository path must resolve to a directory inside allowed root");
  }
}

async function runCommand(command, args, options = {}) {
  const {
    cwd,
    env,
    allowedExitCodes = [0],
    trimStdout = true,
  } = options;

  return await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        ...env,
      },
      shell: false,
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(error);
    });

    child.on("close", (code) => {
      const result = {
        code: code ?? -1,
        stdout: trimStdout ? stdout.trim() : stdout,
        stderr: stderr.trim(),
      };

      if (!allowedExitCodes.includes(result.code)) {
        reject(new Error(result.stderr || result.stdout || `Command failed with exit code ${result.code}`));
        return;
      }

      resolve(result);
    });
  });
}

async function runGit(args, repoPath, options = {}) {
  const resolvedRepoPath = resolveRepoPath(repoPath);

  return await runCommand(
    "git",
    [
      "-C",
      resolvedRepoPath,
      "-c",
      `safe.directory=${normalizeGitPath(resolvedRepoPath)}`,
      ...args,
    ],
    options,
  );
}

async function isGitRepository(repoPath) {
  const resolvedRepoPath = resolveRepoPath(repoPath);
  const result = await runGit(
    ["rev-parse", "--is-inside-work-tree"],
    resolvedRepoPath,
    { allowedExitCodes: [0, 128] },
  );

  return result.code === 0 && result.stdout === "true";
}

async function ensureRepository(repoPath) {
  const resolvedRepoPath = resolveRepoPath(repoPath);

  if (!await isGitRepository(resolvedRepoPath)) {
    throw new Error(`No Git repository found at ${resolvedRepoPath}`);
  }

  return resolvedRepoPath;
}

function parseBranchSummary(line) {
  const summary = line.startsWith("## ") ? line.slice(3) : "";
  const branchToken = summary.split(" ")[0] ?? "";

  return {
    summary,
    branch: branchToken.split("...")[0] ?? "",
  };
}

export function parseGitStatusPorcelain(output) {
  const lines = output
    .split(/\r?\n/)
    .filter(Boolean);

  const branchLine = lines[0]?.startsWith("## ") ? lines.shift() : "";
  const branchSummary = parseBranchSummary(branchLine ?? "");
  const staged = [];
  const unstaged = [];
  const untracked = [];

  for (const line of lines) {
    const status = line.slice(0, 2);
    const filePath = line.slice(3);

    if (status === "??") {
      untracked.push(filePath);
      continue;
    }

    if (status[0] && status[0] !== " ") {
      staged.push(filePath);
    }

    if (status[1] && status[1] !== " ") {
      unstaged.push(filePath);
    }
  }

  return {
    branch: branchSummary.branch,
    branchSummary: branchSummary.summary,
    staged,
    unstaged,
    untracked,
    clean: staged.length === 0 && unstaged.length === 0 && untracked.length === 0,
  };
}

export function parseGitRemotes(output) {
  const lines = output
    .split(/\r?\n/)
    .filter(Boolean);

  const remotes = Object.create(null);

  for (const line of lines) {
    const match = line.match(/^(\S+)\s+(\S+)\s+\((fetch|push)\)$/);

    if (!match) {
      continue;
    }

    const [, name, url, type] = match;

    remotes[name] ??= {};
    remotes[name][type] = url;
  }

  return remotes;
}

export function parseGitLabRemote(remoteUrl, expectedHost = getExpectedGitLabHost()) {
  if (!remoteUrl) return null;
  const normalizedExpectedHost = String(expectedHost).trim().toLowerCase();
  const rejected = { url: remoteUrl, protocol: "unknown", host: "", ownerPath: "", hostMatchesExpected: false };
  // URL parsers can silently remove controls or normalize backslashes. Reject
  // those inputs before parsing, and never interpret a URL scheme as an SCP user.
  if (typeof remoteUrl !== "string" || /[\s\u0000-\u001f\u007f\\]/u.test(remoteUrl)) return rejected;
  try {
    let protocol, host, ownerPath;
    if (remoteUrl.includes("://")) {
      const parsed = new URL(remoteUrl);
      if (!["https:", "ssh:"].includes(parsed.protocol)) return rejected;
      const authority = remoteUrl.split("://")[1].split(/[/?#]/)[0];
      const hostPort = authority.slice(authority.lastIndexOf("@") + 1);
      if (authority.endsWith(":") || hostPort.includes("%")) return rejected;
      protocol = parsed.protocol.slice(0, -1);
      host = parsed.hostname.toLowerCase();
      ownerPath = parsed.pathname.replace(/^\/+/, "");
    } else {
      const match = remoteUrl.match(/^(?:[^\s/:@]+@)?(?<host>\[[0-9a-f:]+\]|[a-z0-9.-]+):(?!:)(?<ownerPath>.+)$/i);
      if (!match?.groups) return rejected;
      protocol = "ssh-scp";
      host = match.groups.host.toLowerCase();
      ownerPath = match.groups.ownerPath.replace(/^\/+/, "");
    }
    return { url: remoteUrl, protocol, host, ownerPath,
      hostMatchesExpected: Boolean(host && ownerPath && normalizedExpectedHost && host === normalizedExpectedHost) };
  } catch {
    return rejected;
  }
}

async function getCurrentBranch(repoPath) {
  const result = await runGit(["branch", "--show-current"], repoPath);

  if (!result.stdout) {
    throw new Error("Cannot determine current branch. Checkout a branch before using the GitLab MCP.");
  }

  return result.stdout;
}

async function getUpstreamInfo(repoPath, branch) {
  const remoteResult = await runGit(
    ["config", "--get", `branch.${branch}.remote`],
    repoPath,
    { allowedExitCodes: [0, 1] },
  );
  const mergeResult = await runGit(
    ["config", "--get", `branch.${branch}.merge`],
    repoPath,
    { allowedExitCodes: [0, 1] },
  );

  if (!remoteResult.stdout || !mergeResult.stdout) {
    return null;
  }

  const mergeRef = mergeResult.stdout;

  return {
    remoteName: remoteResult.stdout,
    mergeRef,
    branch: mergeRef.startsWith("refs/heads/") ? mergeRef.slice("refs/heads/".length) : mergeRef,
  };
}

async function readNullConfig(repoPath, args) {
  const result = await runGit(["config", "--null", ...args], repoPath,
    { allowedExitCodes: [0, 1], trimStdout: false });
  if (result.code === 1) return [];
  if (!result.stdout.endsWith("\0")) throw new Error("Cannot resolve unambiguous endpoint configuration.");
  return result.stdout.slice(0, -1).split("\0");
}

async function ensureUnambiguousEndpointConfig(repoPath, remoteName, direction) {
  // get-url is line-delimited, so a newline inside one configured URL must not
  // masquerade as two URLs. Read source values with NUL framing before resolving.
  let urls = direction === "push"
    ? await readNullConfig(repoPath, ["--get-all", `remote.${remoteName}.pushurl`]) : [];
  if (urls.length === 0) urls = await readNullConfig(repoPath, ["--get-all", `remote.${remoteName}.url`]);
  const selected = direction === "fetch" ? urls.slice(0, 1) : urls;
  const ambiguous = /[\s\u0000-\u001f\u007f]/u;
  if (selected.some(url => ambiguous.test(url))) throw new Error("Ambiguous endpoint configuration.");
  // A rewrite base can introduce the same ambiguity. Git emits key\nvalue\0;
  // reject malformed records rather than trying to reconstruct a rewritten URL.
  const rewrites = await readNullConfig(repoPath, ["--get-regexp", "^url\\..*\\.(insteadof|pushinsteadof)$"]);
  for (const record of rewrites) {
    const parts = record.split("\n");
    if (parts.length !== 2 || parts.some(part => ambiguous.test(part))) throw new Error("Ambiguous URL rewrite configuration.");
  }
}

async function resolveRemoteDetails(repoPath, remotes, remoteName, direction) {
  const args = ["remote", "get-url"];
  if (direction === "push") args.push("--push", "--all");
  args.push("--", remoteName);
  let effectiveUrls = [], resolved = false;
  try {
    await ensureUnambiguousEndpointConfig(repoPath, remoteName, direction);
    // Git owns insteadOf/pushInsteadOf and fallback semantics. remote -v remains
    // display data only; it must never authorize an operation.
    const result = await runGit(args, repoPath, { trimStdout: false });
    // Remove only Git's final line terminator, never URL whitespace.
    const output = result.stdout.replace(/\r?\n$/, "");
    effectiveUrls = output ? output.split(/\r?\n/) : [];
    resolved = effectiveUrls.length > 0 && (direction === "push" || effectiveUrls.length === 1);
  } catch { /* Inspection can report unresolved endpoints; transfers fail closed. */ }
  const endpoints = effectiveUrls.map(url => parseGitLabRemote(url));
  const first = endpoints[0];
  return {
    remoteName,
    fetchUrl: direction === "fetch" ? (effectiveUrls[0] ?? "") : (remotes[remoteName]?.fetch ?? ""),
    pushUrl: direction === "push" ? (effectiveUrls[0] ?? "") : (remotes[remoteName]?.push ?? ""),
    selectedDirection: direction,
    selectedUrl: effectiveUrls[0] ?? "",
    effectiveUrls,
    resolved,
    protocol: first?.protocol ?? "unknown",
    host: first?.host ?? "",
    ownerPath: first?.ownerPath ?? "",
    hostMatchesExpected: resolved && endpoints.every(endpoint => endpoint?.hostMatchesExpected === true),
  };
}

async function inspectRemoteDetails(repository) {
  if (!repository.upstream) return null;
  const { repoPath, remotes, upstream } = repository;
  const fetch = await resolveRemoteDetails(repoPath, remotes, upstream.remoteName, "fetch");
  const push = await resolveRemoteDetails(repoPath, remotes, upstream.remoteName, "push");
  return { ...fetch, pushUrl: push.pushUrl,
    hostMatchesExpected: fetch.hostMatchesExpected && push.hostMatchesExpected,
    directions: { fetch, push } };
}

function formatAuthOrHostError(message, remoteDetails) {
  if (!message) {
    return null;
  }

  if (!/Permission denied|Authentication failed|Could not read from remote repository|Could not resolve hostname|access rights/i.test(message)) {
    return null;
  }

  return [
    `GitLab ${remoteDetails.selectedDirection} authentication or reachability failed for remote '${remoteDetails.remoteName}'.`,
    `Expected host: ${getExpectedGitLabHost()}.`,
    `Validated ${remoteDetails.effectiveUrls.length} ${remoteDetails.selectedDirection} endpoint(s).`,
    `Original error: ${message}`,
  ].join(" ");
}

function ensureGitLabRemote(remoteDetails) {
  if (!remoteDetails) {
    throw new Error("Cannot resolve tracked remote details for the current branch.");
  }

  if (!remoteDetails.hostMatchesExpected) {
    throw new Error(
      `Tracked remote '${remoteDetails.remoteName}' has an unresolved or disallowed ${remoteDetails.selectedDirection} endpoint; every selected HTTPS/SSH URL must match expected GitLab host '${getExpectedGitLabHost()}'.`,
    );
  }
}

async function loadRepositoryState(repoPath) {
  const resolvedRepoPath = await ensureRepository(repoPath);
  const statusResult = await runGit(
    ["status", "--short", "--branch", "--porcelain=v1", "--untracked-files=all"],
    resolvedRepoPath,
  );
  const remotesResult = await runGit(["remote", "-v"], resolvedRepoPath);
  const status = parseGitStatusPorcelain(statusResult.stdout);
  const branch = status.branch || await getCurrentBranch(resolvedRepoPath);
  const upstream = branch ? await getUpstreamInfo(resolvedRepoPath, branch) : null;
  const remotes = parseGitRemotes(remotesResult.stdout);

  return {
    repoPath: resolvedRepoPath,
    branch,
    upstream,
    remotes,
    ...status,
  };
}

export async function inspectRepository(repoPath) {
  const repository = await loadRepositoryState(repoPath);
  const gitLabRemote = await inspectRemoteDetails(repository);

  return {
    allowedRoot: getAllowedRoot(),
    expectedGitLabHost: getExpectedGitLabHost(),
    repoPath: repository.repoPath,
    branch: repository.branch,
    branchSummary: repository.branchSummary,
    staged: repository.staged,
    unstaged: repository.unstaged,
    untracked: repository.untracked,
    clean: repository.clean,
    remotes: repository.remotes,
    upstream: repository.upstream,
    gitLabRemote,
  };
}

export async function pullCurrentBranch(repoPath) {
  const repository = await loadRepositoryState(repoPath);

  if (!repository.clean) {
    throw new Error("Working tree must be clean before pull_current_branch. Commit or stash changes first.");
  }

  if (!repository.upstream) {
    throw new Error(`Current branch '${repository.branch}' does not have an upstream configured.`);
  }

  const gitLabRemote = await resolveRemoteDetails(repository.repoPath, repository.remotes, repository.upstream.remoteName, "fetch");
  ensureGitLabRemote(gitLabRemote);

  try {
    const result = await runGit(
      ["pull", "--ff-only", "--", repository.upstream.remoteName, repository.upstream.branch],
      repository.repoPath,
      {
        env: {
          GIT_TERMINAL_PROMPT: "0",
        },
      },
    );

    return {
      repoPath: repository.repoPath,
      branch: repository.branch,
      upstream: repository.upstream,
      gitLabRemote,
      output: result.stdout || result.stderr || "Pull completed.",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const authError = formatAuthOrHostError(message, gitLabRemote);

    if (authError) {
      throw new Error(authError);
    }

    if (/fast-forward|Not possible to fast-forward/i.test(message)) {
      throw new Error(
        `Fast-forward only pull failed for '${repository.branch}' because the local branch is not a fast-forward of '${repository.upstream.remoteName}/${repository.upstream.branch}'.`,
      );
    }

    throw new Error(message);
  }
}

export async function pushCurrentBranch(repoPath, options = {}) {
  const {
    dryRun = false,
  } = options;
  const repository = await loadRepositoryState(repoPath);

  if (!repository.upstream) {
    throw new Error(`Current branch '${repository.branch}' does not have an upstream configured.`);
  }

  const gitLabRemote = await resolveRemoteDetails(repository.repoPath, repository.remotes, repository.upstream.remoteName, "push");
  ensureGitLabRemote(gitLabRemote);

  try {
    const args = ["push"];

    if (dryRun) {
      args.push("--dry-run");
    }

    args.push("--", repository.upstream.remoteName, `HEAD:${repository.upstream.branch}`);

    const result = await runGit(args, repository.repoPath, {
      env: {
        GIT_TERMINAL_PROMPT: "0",
      },
    });

    return {
      repoPath: repository.repoPath,
      branch: repository.branch,
      upstream: repository.upstream,
      gitLabRemote,
      dryRun,
      output: result.stdout || result.stderr || "Push completed.",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const authError = formatAuthOrHostError(message, gitLabRemote);

    if (authError) {
      throw new Error(authError);
    }

    throw new Error(message);
  }
}
