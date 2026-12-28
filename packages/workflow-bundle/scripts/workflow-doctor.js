"use strict";

// Inspect fixed, managed paths only. Never execute a project's helper or settings.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
const { parseCliArgs } = require("./workflow-validator-utils");
const { resolveRuntimeHome } = require("./workflow-bundle-utils");
const { read, safe, blockOf, hookEvents, managedHook, managedCommandCount } = require("./workflow-project-context");
const { diagnose, nativeHome } = require("./identifier-agent-config");
const { version } = require("../package.json");

const usage = "wfc doctor [--mode claude|codex] [--project-root PATH] [--runtime-home PATH] [--json]";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const modes = ["claude", "codex"];

function installedModes(root) {
  return modes.filter((mode) => {
    try {
      if (fs.existsSync(safe(root, "." + mode + "/code-factory"))) return true;
      if (mode !== "claude") return false;
      const settings = JSON.parse(read(root, ".claude/settings.json") || "{}");
      return hookEvents.some((event) => Array.isArray(settings?.hooks?.[event]) &&
        settings.hooks[event].some((group) => managedCommandCount(group, event)));
    } catch {
      return true; // Stop here and diagnose the unsafe path, never fall through to a parent.
    }
  });
}

function discoverRoot(cwd) {
  for (let root = cwd; ; root = path.dirname(root)) {
    if (installedModes(root).length ||
        fs.lstatSync(path.join(root, ".git"), { throwIfNoEntry: false })) return root;
    if (root === path.dirname(root)) return cwd;
  }
}

function nodeOnPath() {
  const name = process.platform === "win32" ? "node.exe" : "node";
  for (const dir of (process.env.PATH || "").split(path.delimiter)) {
    if (!dir) continue;
    const file = path.join(dir, name);
    try {
      fs.accessSync(file, fs.constants.X_OK);
      if (fs.statSync(file).isFile()) return fs.realpathSync(file);
    } catch { /* Try the next PATH directory without running any binary. */ }
  }
  return null;
}

function inspect(mode, root, args) {
  const home = resolveRuntimeHome({
    mode, explicitRuntimeHome: args["runtime-home"],
    explicitClaudeHome: args["claude-home"], explicitCodexHome: args["codex-home"],
    repoRoot: path.resolve(__dirname, ".."),
  });
  const checks = [];
  const versions = { cli: version, global: null, project: null };
  const fail = (code, message, action) => checks.push({ code, message, action });
  const node = { version: process.version, executable: process.execPath, path: nodeOnPath() };
  if (Number(process.versions.node.split(".")[0]) < 18)
    fail("WFC_NODE_VERSION", "Node.js is too old.", "Install Node.js 18 or newer.");
  if (mode === "claude" && !node.path)
    fail("WFC_NODE_PATH", "The current PATH cannot resolve node.", "Add Node.js to the Claude launch environment and restart Claude.");
  const review = "Review local changes and restore the managed file before updating.";
  const entry = mode === "claude" ? "CLAUDE.md" : "AGENTS.md";
  let registry;
  try {
    const bytes = read(home, "." + mode + "-workflow-bundle.install-state.json");
    if (bytes) {
      registry = JSON.parse(bytes);
      if (typeof registry.installed_bundle_version !== "string") throw new Error();
      if (registry.installed_bundle_version !== version)
        fail("WFC_REGISTRY_VERSION", "The recorded installation and CLI versions differ.",
          "Check the active CLI path and runtime home before updating.");
    }
  } catch {
    fail("WFC_REGISTRY_INVALID", "Unreadable installation registry.", review);
  }
  let projectManifest;
  for (const scope of ["global", "project"]) {
    const global = scope === "global";
    const base = global ? home : root;
    const dir = global ? "code-factory/" : "." + mode + "/code-factory/";
    const code = "WFC_" + scope.toUpperCase();
    const retry = "Check the " + scope + " installation and run wfc update --mode " + mode +
      " --scope " + scope + (global ? "." : " --project-root <project-root>.");
    let manifest;
    try {
      const bytes = read(base, dir + "install.json");
      if (!bytes) {
        if (global && registry?.install_scope === "project") continue;
        fail(code + "_MISSING", "Missing " + scope + " installation.", "Check the selected path or install this scope using wfc install.");
        continue;
      }
      manifest = JSON.parse(bytes);
      if (manifest.mode !== mode || manifest.global !== global || manifest.schema_version !== 1 ||
          !manifest.files || typeof manifest.files !== "object" || Array.isArray(manifest.files) ||
          typeof manifest.bundle_version !== "string" || !/^\d+\.\d+\.\d+$/.test(manifest.bundle_version))
        throw new Error("Invalid manifest");
    } catch {
      fail(code + "_INVALID", "Invalid or unreadable " + scope + " manifest.", review);
      continue;
    }
    if (!global) projectManifest = manifest;
    versions[scope] = manifest.bundle_version;
    if (manifest.bundle_version !== version)
      fail(code + "_VERSION", "CLI and " + scope + " versions differ.", "Align the CLI with the latest installed version. " + retry);
    try {
      const block = blockOf(read(base, entry)?.toString() || "");
      if (!block || sha(block) !== manifest.files[entry]?.block_sha256)
        fail(code + "_INSTRUCTIONS", "Managed block missing or changed in " + scope + " " + entry, review);
      if (!global && mode === "codex" && read(root, "AGENTS.override.md")?.length)
        fail("WFC_PROJECT_OVERRIDE", "AGENTS.override.md shadows AGENTS.md.", "Review instruction precedence in this project.");
    } catch {
      fail(code + "_INSTRUCTIONS", "Unreadable " + scope + " instructions.", review);
    }

    for (const file of global ? ["policy.md"] : ["policy.md", "context.cjs"]) {
      const rel = dir + file;
      const key = file === "context.cjs" ? "WFC_HELPER" : code + "_POLICY";
      try {
        const bytes = read(base, rel);
        if (!bytes) fail(key + "_MISSING", "Missing " + scope + " " + file,
          key === "WFC_HELPER" && manifest.bundle_version === version
            ? "Run wfc repair --mode " + mode + " --project-root <project-root>." : retry);
        else if (sha(bytes) !== manifest.files[rel]?.installed_sha256)
          fail(key + "_MODIFIED", "Changed " + scope + " " + file, review);
      } catch {
        fail(key + "_INVALID", "Unsafe or unreadable " + scope + " " + file, review);
      }
    }
  }
  // Missing manifests must not hide orphaned settings or missing helpers.
  if (!projectManifest) {
    try {
      if (!read(root, "." + mode + "/code-factory/context.cjs"))
        fail("WFC_HELPER_MISSING", "Missing project context.cjs.", "Review the missing or invalid manifest before installation.");
    } catch {
      fail("WFC_HELPER_INVALID", "Unsafe or unreadable project helper.", review);
    }
  }
  const installed = [versions.global, versions.project, registry?.installed_bundle_version].filter(Boolean);
  if (new Set(installed).size > 1)
    fail("WFC_RUNTIME_DRIFT", "Registered, global or project versions disagree.",
      "Check the active CLI and preview wfc update --all --dry-run.");
  if (mode === "claude") {
    try {
      const settings = JSON.parse(read(root, ".claude/settings.json") || "{}");
      const broken = hookEvents.filter((event) => {
        const expected = managedHook(event);
        const groups = settings.hooks?.[event];
        const count = Array.isArray(groups)
          ? groups.reduce((n, group) => n + managedCommandCount(group, event), 0) : 0;
        const stale = Array.isArray(groups) && groups.some(group => Array.isArray(group?.hooks) &&
          group.hooks.some(h => typeof h?.command === "string" &&
            /code-factory[\\/]context\.cjs/.test(h.command) && h.command !== expected.hooks[0].command));
        if (stale) fail("WFC_HOOK_STALE", "Old or checkout-specific " + event + " command.",
          "Review the checkout root and update this project's Claude settings.");
        if (count > 1) fail("WFC_HOOK_DUPLICATE", "Duplicate " + event + " commands.",
          "Review the managed groups in .claude/settings.json before reinstalling.");
        return stale || count !== 1 || !isDeepStrictEqual(projectManifest?.hooks?.[event], expected) ||
          !Array.isArray(groups) || groups.filter((group) => isDeepStrictEqual(group, expected)).length !== 1;
      });
      if (settings.disableAllHooks === true)
        fail("WFC_HOOKS_DISABLED", "Project hooks are disabled.", "Review disableAllHooks in .claude/settings.json.");
      if (broken.length)
        fail("WFC_HOOK_CONFLICT", "Missing, duplicate or changed hooks: " + broken.join(", "),
          "Review .claude/settings.json and keep one managed command per event.");
      if (!broken.length && !settings.disableAllHooks)
        checks.push({ code: "WFC_HOOKS_OK", message: "Managed Claude hooks are configured." });
    } catch {
      fail("WFC_SETTINGS_INVALID", "Invalid or unreadable Claude settings.", "Check .claude/settings.json and its permissions.");
    }
  }
  const status = checks.some((c) => c.action) ? "error" : "ok";
  return { status, mode, project_root: root, cwd: process.cwd(), runtime_home: home, versions, node, checks };
}

// Apply the optional check only to doctor. Shared inspection also serves status.
function withIdentifierHooks(report, verdict) {
  const hooks = {...verdict};
  if (report.mode === "claude" && ["configured","partial"].includes(hooks.configuration) &&
      report.checks?.some(check => check.code === "WFC_HOOKS_DISABLED")) {
    hooks.enabled = "disabled";
    hooks.action = [hooks.action,"Review disableAllHooks in project settings."].filter(Boolean).join(" ");
  }
  const failed = ["invalid","conflict","partial"].includes(hooks.configuration) ||
    hooks.enabled === "disabled" || hooks.trust === "untrusted" || hooks.version === "mismatch";
  return {...report, status:failed ? "error" : report.status, identifier_hooks:hooks};
}

function printIdentifierHooks(hooks) {
  console.log("identifier_hooks", "configuration=" + hooks.configuration, "enabled=" + hooks.enabled,
    "trust=" + hooks.trust, "version=" + hooks.version, hooks.action || "");
}

function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help) return console.log(usage);
  const paths = ["project-root", "runtime-home", "claude-home", "codex-home"];
  if (Object.keys(args).some((key) => ![...paths, "mode", "json"].includes(key)) ||
      paths.some((key) => key in args && (typeof args[key] !== "string" || !args[key].trim())) ||
      ("mode" in args && !modes.includes(args.mode))) throw new Error(usage);
  const root = args["project-root"] ? fs.realpathSync(args["project-root"]) : discoverRoot(process.cwd());
  if (!fs.statSync(root).isDirectory()) throw new Error(usage);
  const selected = args.mode ? [args.mode] : installedModes(root);
  const reports = (selected.length ? selected : ["codex"]).map((mode) => {
    const report = inspect(mode, root, args);
    const explicit = args["runtime-home"] || args[mode + "-home"];
    return withIdentifierHooks(report, diagnose(mode, explicit ? report.runtime_home : nativeHome(mode), version));
  });
  if (args.json) console.log(JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2));
  else for (const r of reports) {
    console.log(r.mode + " " + r.status.toUpperCase() + " | root=" + JSON.stringify(root) + " cwd=" + JSON.stringify(r.cwd));
    console.log("Node " + r.node.version + " | CLI " + version + " | global " + (r.versions.global || "-") +
      " | project " + (r.versions.project || "-"));
    printIdentifierHooks(r.identifier_hooks);
    for (const c of r.checks) console.log(c.code + " " + c.message + (c.action ? " " + c.action : ""));
  }
  if (reports.some((r) => r.status === "error")) process.exitCode = 1;
}
module.exports = { inspect, withIdentifierHooks, printIdentifierHooks };
if (require.main === module) try { main(); } catch {
  const code = "WFC_DOCTOR_INPUT";
  const message = "Check the directory and arguments. " + usage;
  if (process.argv.includes("--json")) console.log(JSON.stringify({ status: "error", code, message }));
  else console.error(code + " " + message);
  process.exitCode = 2;
}
