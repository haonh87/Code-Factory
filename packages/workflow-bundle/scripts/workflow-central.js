"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { version } = require("../package.json");
const { resolveRuntimeHome } = require("./workflow-bundle-utils");
const { getRuntimeContext, assertUpdateVersions } = require("./workflow-bundle-cli");
const { inspect, withIdentifierHooks, printIdentifierHooks } = require("./workflow-doctor");
const { diagnose } = require("./identifier-agent-config");
const { install, read, safe } = require("./workflow-project-context");
const { restore } = require("./workflow-repair");
const backup = require("./workflow-backup");

const store = require("./workflow-backup-store");
// Exact bytes of the ten skills and references updated by the naming policy.
// Both runtimes shipped these files in the verified v2.12.2 archive.
const previousSkillDigests = {
  "skills/code-scan-review/SKILL.md": "485cbf7af35a7dbe9c688ce66a1c525d66533f0f310ee6b0cc2b5b1fb5247c14",
  "skills/code-scan-review/SKILL.vi.md": "577bfa474a25181d4d16e6d58331129070732026ec4ef6ab645e4de9cbf74782",
  "skills/implementation/SKILL.md": "56c3da03a8d905fac477366eb6175fdf51c399811c1213602baaba535c808983",
  "skills/implementation/SKILL.vi.md": "32444b32ed32746eea4d9ba0153e423e6d6834d1311b10b914b47a7d1486e6d6",
  "skills/review-discipline/SKILL.md": "e777791d9a8567e51a42a339c1ac2cc1e7d9399bf6a8c971d7ac8f53041bd23f",
  "skills/review-discipline/SKILL.vi.md": "b053dd9829815c7c4c9d1871315a2a27174ee029b22c577551181448062ae805",
  "skills/codex-workflow-chain/SKILL.md": "40b1b8fb9df182bb01d326778ef418787457f4e94717e82a7faf1d6f19f8a25f",
  "skills/codex-workflow-chain/SKILL.vi.md": "c9aaa7060c76d5d9f9b4ed34d031e3b28887ffaaf8d817753b2db31b15838118",
  "skills/codex-workflow-chain/references/workflow-chain.md": "d2ec8666cfef9d05fd66481ee6f410c00d6fe46312ba53d1d536bb51531da8b9",
  "skills/codex-workflow-chain/references/workflow-chain.vi.md": "78c30022bbe3a7d8b750ba54203d326b4213f91a23963e432152d8de19797f12"
};
const modes = ["codex", "claude"];
const usage = [
  "wfc doctor|status --all",
  "wfc update|repair --all [--dry-run]",
  "wfc backup [--dry-run]",
  "wfc backup list|verify [--id ID]",
  "wfc backup prune --keep N [--days D] [--max-mb M] [--apply]",
  "wfc recovery status [--id ID]",
  "wfc recovery resume [--id ID] [--dry-run]",
  "wfc rollback (--id ID | --latest) [--dry-run]",
  "Options: [--mode claude|codex] [--runtime-home DIR (requires --mode)] [--json]",
].join("\n");

function options(action, argv) {
  const { values, tokens } = parseArgs({ args: argv, tokens: true, options: {
    keep: { type: "string" }, days: { type: "string" }, "max-mb": { type: "string" },
    latest: { type: "boolean" }, apply: { type: "boolean" },
    all: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean" },
    "dry-run": { type: "boolean" }, mode: { type: "string" },
    "runtime-home": { type: "string" }, id: { type: "string" },
  } });
  const allowed = {
    list: ["id"], verify: ["id"], "recovery-status": ["id"],
    prune: ["keep", "days", "max-mb", "apply", "dry-run"],
    rollback: ["id", "latest", "mode", "runtime-home", "dry-run"],
    resume: ["id", "mode", "runtime-home", "dry-run"],
    backup: ["mode", "runtime-home", "dry-run", "all"],
    doctor: ["mode", "runtime-home", "all"], status: ["mode", "runtime-home", "all"],
    update: ["mode", "runtime-home", "all", "dry-run"], repair: ["mode", "runtime-home", "all", "dry-run"],
  };
  if (values.help) return values;
  if (!Object.hasOwn(allowed, action) ||
      new Set(tokens.map(t => t.name)).size !== tokens.length ||
      Object.keys(values).some(k => k !== "json" && !allowed[action].includes(k)) ||
      ("mode" in values && !modes.includes(values.mode)) ||
      ("runtime-home" in values && (!values.mode || !values["runtime-home"].trim())) ||
      ("id" in values && !store.validId(values.id)) ||
      (["update", "repair", "doctor", "status"].includes(action) && !values.all) ||
      (action === "rollback" && !!values.id === !!values.latest) ||
      (action === "prune" && (!values.keep || (values.apply && values["dry-run"]) ||
        ["keep", "days", "max-mb"].some(k => k in values && !/^[1-9]\d{0,8}$/.test(values[k])))))
    throw new Error(usage);
  return values;
}

function physical(p) {
  if (typeof p !== "string" || !path.isAbsolute(p) || !fs.statSync(p).isDirectory())
    throw new Error("Expected an existing absolute directory");
  const real = fs.realpathSync(p);
  if (path.resolve(p) !== real || real === path.parse(real).root)
    throw new Error("Refusing a linked or filesystem root");
  return real;
}

function discover(args) {
  const runtimes = [], reports = [];
  for (const mode of args.mode ? [args.mode] : modes) {
    const home = resolveRuntimeHome({ mode, explicitRuntimeHome: args["runtime-home"], repoRoot: path.resolve(__dirname, "..") });
    const file = "." + mode + "-workflow-bundle.install-state.json";
    try {
      if (!args.mode && !fs.lstatSync(home, { throwIfNoEntry: false })) continue;
      physical(home);
      const bytes = read(home, file);
      if (!bytes && !args.mode) continue;
      if (!bytes) throw new Error("Missing registry");
      const state = JSON.parse(bytes);
      if (state?.runtime_mode !== mode || state.runtime_home !== home ||
          !["global", "both", "project"].includes(state.install_scope) ||
          !Array.isArray(state.project_targets) || !Array.isArray(state.managed_skills) ||
          typeof state.installed_bundle_version !== "string")
        throw new Error("Invalid registry or runtime identity");
      const roots = new Set();
      for (const target of state.project_targets) {
        const root = target?.project_root;
        try {
          const canonical = physical(root);
          if (canonical === home) throw new Error("Project overlaps runtime home");
          roots.add(canonical);
        } catch (error) {
          reports.push({ mode, project_root: typeof root === "string" ? root : null, status: "error",
            code: "WFC_ROOT_UNAVAILABLE", message: error.message });
        }
      }
      if (!state.project_targets.length && state.install_scope !== "global")
        throw new Error("Empty project registry");
      runtimes.push({ mode, home, file, state, bytes, roots: [...roots].sort() });
    } catch (error) {
      reports.push({ mode, runtime_home: home, status: "error", code: "WFC_REGISTRY_INVALID",
        message: error instanceof SyntaxError ? "Invalid registry JSON" : error.message });
    }
  }
  if (!runtimes.length && !reports.length) throw new Error("No registered installations found");
  return { runtimes, reports };
}

function report(action, runtime, root) {
  const { mode, home, state } = runtime;
  if (root) {
    const result = inspect(mode, root, { "runtime-home": home });
    if (action === "doctor") return result;
    return { mode, project_root: root, status: result.status, versions: result.versions,
      findings: result.checks.filter(c => c.action).map(c => c.code) };
  }
  const manifest = JSON.parse(read(home, "code-factory/install.json") || "null");
  const ok = manifest?.global === true && manifest.mode === mode &&
    manifest.bundle_version === version && state.installed_bundle_version === version &&
    backup.digest(read(home, "code-factory/policy.md")) === manifest.files?.["code-factory/policy.md"]?.installed_sha256;
  return { mode, runtime_home: home, status: ok ? "ok" : "error",
    versions: { cli: version, global: manifest?.bundle_version, registry: state.installed_bundle_version } };
}

// Enumerate packaged files within registered skills. Extra local files are
// deliberately outside the operation. Never replace a whole skill directory.
function runtimeFiles(ctx, state) {
  const paths = ctx.bundlePaths, files = new Map();
  const names = state.managed_skills;
  const manifest = path.basename(paths.managedSkillsManifestPath);
  const list = read(ctx.runtimeHome, manifest)?.toString().trim().split(/\r?\n/).filter(Boolean);
  if (!list || new Set(names).size !== names.length ||
      JSON.stringify([...names].sort()) !== JSON.stringify(list.sort()))
    throw new Error("Managed skill registry and manifest disagree");
  files.set(manifest, null);
  function walk(dir, prefix, excluded) {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      if (item.name === excluded) continue;
      const source = path.join(dir, item.name);
      const rel = prefix + "/" + item.name;
      if (item.isDirectory()) walk(source, rel, excluded);
      else if (item.isFile()) files.set(rel, fs.readFileSync(source));
      else throw new Error("Invalid packaged file " + rel);
    }
  }
  for (const name of names) {
    const source = ctx.availableSkills.find(s => s.name === name);
    if (!source || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) throw new Error("Unknown registered skill");
    walk(source.sourceDir, "skills/" + name);
  }
  if (paths.supportPoliciesSourceRoot && paths.supportPoliciesHome)
    walk(paths.supportPoliciesSourceRoot, path.relative(ctx.runtimeHome, paths.supportPoliciesHome).split(path.sep).join("/"), paths.globalAgentsFileName);
  return files;
}

function plan(runtime, action) {
  const { home, mode, file, state, roots, bytes } = runtime;
  const ctx = getRuntimeContext({ mode, "runtime-home": home, "repo-root": path.resolve(__dirname, "..") });
  const policy = fs.readFileSync(ctx.bundlePaths.globalAgentsSource);
  const globalInstalled = state.install_scope !== "project";
  if (action === "update") assertUpdateVersions(ctx, state, roots);
  const groups = [];
  for (const root of [...roots, home]) {
    const global = root === home;
    if (global && action === "repair") continue;
    const dir = global ? "code-factory/" : "." + mode + "/code-factory/";
    const lock = dir + "install.lock";
    if (fs.existsSync(safe(root, lock))) throw new Error("Installation locked at " + root);
    const allowed = new Set();
    let changes = [];
    if (!global || globalInstalled) {
      const rel = dir + "install.json";
      const entry = ctx.bundlePaths.projectAgentsFileName;
      for (const name of [entry, rel, dir + ".gitignore", dir + "policy.md"]) allowed.add(name);
      if (global) allowed.add(ctx.bundlePaths.globalAgentsFileName);
      else {
        allowed.add(dir + "context.cjs");
        if (mode === "claude") allowed.add(".claude/settings.json");
      }
      if (action !== "rollback") {
        const record = JSON.parse(read(root, rel) || "null");
        if (record?.mode !== mode || record.global !== global || record.schema_version !== 1)
          throw new Error("Missing or invalid installation at " + root);
        if (!global && record.history_companion)
          allowed.add(mode === "claude" ? ".mcp.json" : ".codex/config.toml");
        if (action === "update") {
          if (!global && mode === "claude" && JSON.parse(read(root, ".claude/settings.json") || "{}").disableAllHooks === true)
            throw new Error("Claude hooks disabled at " + root);
          if (!global && !read(root, "project-context/project-context.md"))
            throw new Error("Review missing project context at " + root);
          changes = install({ root, mode, global, entry, policy, planOnly: true,
            legacyEntry: global ? ctx.bundlePaths.globalAgentsFileName : undefined });
        } else if (action === "repair") {
          changes = restore(root, mode, true, true);
          allowed.clear();
          allowed.add(rel);
          allowed.add(dir + "context.cjs");
        }
      } else if (!global) allowed.add(mode === "claude" ? ".mcp.json" : ".codex/config.toml");
    }
    if (global) {
      allowed.add(file);
      for (const [rel, src] of runtimeFiles(ctx, state)) {
        allowed.add(rel);
        if (action !== "update" || !src) continue;
        const old = read(root, rel);
        if (old?.equals(src)) continue;
        if (old && (state.installed_bundle_version !== "2.12.2" ||
            previousSkillDigests[rel] !== backup.digest(old)))
          throw new Error("Review changed runtime file before update: " + rel);
        changes.push({ rel, old, value: src, mode: 0o644 });
      }
      if (action === "update" && state.installed_bundle_version !== version) {
        const next = { ...state, installed_bundle_version: version, repo_root: ctx.repoRoot, updated_at: new Date().toISOString() };
        changes.push({ rel: file, old: bytes, value: Buffer.from(JSON.stringify(next, null, 2) + "\n"), mode: 0o600 });
      }
    }
    for (const change of changes) if (!allowed.has(change.rel)) throw new Error("Unexpected write " + change.rel);
    groups.push({ root, mode, global, lock, allowed, changes });
  }
  return groups;
}

function execute(action, args) {
  if (["list", "verify", "recovery-status", "prune"].includes(action)) return store.query(action, args);
  if (action === "resume" || args.latest) args.id = store.select(action, args);
  const { runtimes, reports } = discover(args);
  const dry = !!args["dry-run"];
  if (["doctor", "status"].includes(action)) {
    for (const runtime of runtimes) {
      const hooks = action === "doctor" ? diagnose(runtime.mode, runtime.home, version) : null;
      for (const root of runtime.roots.length ? runtime.roots : runtime.state.install_scope === "global" ? [null] : []) {
        try {
          const target = report(action, runtime, root);
          reports.push(hooks ? withIdentifierHooks(target, hooks) : target);
        }
        catch { reports.push({ mode: runtime.mode, project_root: root, status: "error", code: "WFC_INSPECTION_FAILED" }); }
      }
    }
    return { reports, failed: reports.filter(r => r.status !== "ok").length };
  }
  if (reports.length) return { reports, failed: reports.length };
  const groups = [];
  for (const runtime of runtimes) {
    try { groups.push(...plan(runtime, action === "resume" ? "rollback" : action)); }
    catch (error) {
      throw new Error(runtime.mode + " preflight: " + (error instanceof SyntaxError ? "Invalid installation JSON" : error.message));
    }
  }
  return backup.run(action, groups, dry, args.id);
}

function main(action, argv) {
  let args;
  try {
    if (action === "backup" && argv.length && !argv[0].startsWith("-")) {
      action = argv.shift();
      if (!["list", "verify", "prune"].includes(action)) throw new Error(usage);
    } else if (action === "recovery" && !argv.includes("--help")) {
      const verb = argv.shift();
      if (!["status", "resume"].includes(verb)) throw new Error(usage);
      action = verb === "resume" ? "resume" : "recovery-status";
    }
    args = options(action, argv);
  }
  catch {
    if (argv.includes("--json")) console.log(JSON.stringify({ status: "error", code: "WFC_INPUT", usage }));
    else console.error(usage);
    process.exitCode = 2;
    return;
  }
  if (args.help) return console.log(usage);
  let result;
  try { result = execute(action, args); }
  catch (error) { result = { failed: 1, message: error instanceof SyntaxError ? "Invalid backup metadata or journal" : error.message, backup_id: error.backupId, undo_id: error.undoId }; }
  result.status = result.failed ? "error" : "ok";
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else {
    for (const b of result.backups || [])
      console.log(b.id, b.state, b.action || "", b.created || "", b.bytes ?? "", b.resumable ? "resumable" : "");
    if (result.pending) console.log("pending=" + result.pending.length);
    for (const candidate of result.candidates || []) console.log(result.dry_run ? "would prune" : "pruned", candidate);
    if (result.total_bytes !== undefined) console.log("bytes=" + result.total_bytes, "remaining=" + (result.remaining_bytes ?? result.total_bytes));
    for (const r of result.reports || []) {
      console.log(r.mode, r.status, JSON.stringify(r.project_root || r.runtime_home), JSON.stringify(r.versions || {}));
      if (r.identifier_hooks) printIdentifierHooks(r.identifier_hooks);
      if (r.message) console.log(r.message);
      for (const c of r.checks || []) if (c.action) console.log(c.code, c.message, c.action);
    }
    for (const c of result.changes || []) console.log(c.mode, c.operation, JSON.stringify(path.join(c.root, c.file)));
    if (result.message) console.error(result.message);
    if (result.undo_id) console.log("undo_id=" + result.undo_id);
    if (result.backup_id) console.log("backup_id=" + result.backup_id);
    console.log(action, result.status, result.dry_run ? "preview" : "", "targets=" + (result.reports?.length ?? result.backups?.length ?? result.targets ?? 0),
      "changes=" + (result.changes?.length || 0), "failed=" + (result.failed || 0));
  }
  if (result.failed) process.exitCode = 1;
}
module.exports = { main };
