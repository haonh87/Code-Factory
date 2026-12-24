"use strict";
// Installed as context.cjs: builtin-only, portable, no network and no transcript execution.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const hash = (b) => crypto.createHash("sha256").update(b).digest("hex");
function serializeBriefing(out, hook = false) {
  const briefing = JSON.stringify(out);
  return hook
    ? JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "SessionStart",
          additionalContext: briefing,
        },
      })
    : briefing;
}
function boundHookBriefing(out) {
  // Claude limits additionalContext characters separately from transport bytes.
  // UTF-16 length is conservative for astral characters. Reduce structured data,
  // never slice serialized JSON, and keep the selected canonical state last.
  const exceedsBudget = () =>
    JSON.stringify(out).length > 10000 ||
    Buffer.byteLength(serializeBriefing(out, true)) > 16384;
  if (!exceedsBudget()) return;
  out.truncated = true;
  out.sources = [];
  if (!exceedsBudget()) return;
  if (out.project_context) {
    out.project_context = {
      path: out.project_context.path,
      sha256: out.project_context.sha256,
      text: "Read source; context budget exceeded",
    };
  }
  if (!exceedsBudget()) return;
  if (out.selected_work_item) {
    out.work_items = out.work_items.filter((x) => x.slug === out.selected_work_item);
  }
  if (!exceedsBudget()) return;
  for (const item of out.work_items) {
    for (const field of ["blockers", "next_actions", "reported_status", "current_step", "reported_approval_status"]) {
      if (Buffer.byteLength(JSON.stringify(item[field])) > 1024) {
        item[field] = "Read source: not fully rendered";
      }
    }
    if (item.handoff && Buffer.byteLength(item.handoff.text) > 512) {
      item.handoff.text = "[truncated: read owning note]";
    }
  }
  if (!exceedsBudget()) return;
  // Git output and cache diagnostics are hints, not canonical work-item state.
  out.branch = "Read source: not fully rendered";
  if (out.warnings.length) out.warnings = ["Diagnostics truncated; read canonical sources."];
  if (!exceedsBudget()) return;
  out.work_items = [];
  out.status = "context_budget_exceeded";
  out.warnings = [
    "Too many items for bounded briefing; select one and read canonical sources.",
  ];
  if (exceedsBudget()) throw new Error("[WFC_CONTEXT_LIMIT] Project identity exceeds hook context budget");
}
function contained(root, relative) {
  if (
    typeof relative !== "string" ||
    path.isAbsolute(relative) ||
    relative.split(/[\\/]/).includes("..")
  )
    throw new Error("[WFC_CONTEXT_OUTSIDE] Context path must stay inside the project");
  let p = root;
  for (const part of relative.split("/").filter(Boolean)) {
    p = path.join(p, part);
    try {
      const st = fs.lstatSync(p);
      if (
        st.isSymbolicLink() ||
        (!st.isFile() && !st.isDirectory()) ||
        (st.isFile() && st.nlink !== 1)
      )
        throw new Error("[WFC_CONTEXT_LINK] Refusing linked context path: " + relative);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  return p;
}
function read(root, relative) {
  const file = contained(root, relative);
  if (!fs.existsSync(file)) return null;
  const st = fs.statSync(file);
  if (!st.isFile() || st.size > 2 * 1024 * 1024)
    throw new Error("[WFC_CONTEXT_SOURCE] Invalid or oversized context source: " + relative);
  const bytes = fs.readFileSync(file);
  return { path: relative, sha256: hash(bytes), text: bytes.toString("utf8") };
}
function git(root) {
  try {
    return execFileSync(
      "git",
      ["rev-parse", "--show-toplevel", "--abbrev-ref", "HEAD", "HEAD"],
      {
        cwd: root,
        encoding: "utf8",
        timeout: 1500,
        stdio: ["ignore", "pipe", "ignore"],
      },
    ).trim();
  } catch {
    return "unavailable";
  }
}
function render({ projectRoot, workItem, cacheDir, sessionId = "default", hook = false }) {
  const root = fs.realpathSync(projectRoot);
  if (workItem && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(workItem))
    throw new Error("[WFC_ITEM_INVALID] Invalid work-item selection");
  const sources = [];
  const track = (rel) => {
    const s = read(root, rel);
    if (s) sources.push({ path: s.path, sha256: s.sha256 });
    return s;
  };
  const context = track("project-context/project-context.md"),
    readme = track("README.md");
  const out = {
    schema_version: 1,
    project_root: root,
    status: context ? "context_available" : "context_missing",
    approval_verification: "not_verified_by_briefing",
    history: {
      status: "not_checked",
      action:
        "Use project-scoped companion status; no indexing is performed by startup",
    },
    project_context: context,
    readme: readme ? { path: readme.path, sha256: readme.sha256 } : null,
    selected_work_item: null,
    work_items: [],
    warnings: [],
    truncated: false,
  };
  const workRoot = contained(root, "work-items");
  if (fs.existsSync(workRoot)) {
    const entries = fs.readdirSync(workRoot, { withFileTypes: true });
    if (entries.length > 1000)
      throw new Error("[WFC_ITEM_LIMIT] Too many work items; scope the project");
    for (const entry of entries) {
      if (
        !entry.isDirectory() ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)
      )
        continue;
      const rel =
        "work-items/" +
        entry.name +
        "/" +
        entry.name +
        ".work-item-report.json";
      const source = track(rel);
      if (!source) continue;
      let report;
      try {
        report = JSON.parse(source.text);
        if (!report || typeof report !== "object" || Array.isArray(report)) throw new Error();
      } catch {
        throw new Error("[WFC_REPORT_INVALID] Malformed canonical report: " + rel);
      }
      if (report.work_item_slug !== entry.name)
        throw new Error("[WFC_REPORT_OWNER] Canonical report owner mismatch: " + rel);
      if (
        ![
          "PROPOSED",
          "READY_TO_MATERIALIZE",
          "ACTIVE",
          "BLOCKED",
          "MATERIALIZED",
          "VERIFIED",
          "READY_FOR_REVIEW",
        ].includes(report.protocol_status) &&
        entry.name !== workItem
      )
        continue;
      const step = report.current_step;
      let handoff = null;
      if (/^s0[1-8]$/.test(step || "")) {
        const dir = path.dirname(contained(root, rel));
        const names = fs
          .readdirSync(dir)
          .filter(
            (n) =>
              n.startsWith(entry.name + "." + step + ".") && n.endsWith(".md"),
          );
        if (names.length > 1)
          throw new Error("[WFC_NOTE_AMBIGUOUS] Ambiguous owning step note: " + rel);
        if (names.length) {
          const note = track("work-items/" + entry.name + "/" + names[0]);
          const match = note.text.match(
            /^## Session Handoff\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m,
          );
          handoff = {
            path: note.path,
            sha256: note.sha256,
            text: match
              ? match[1].trim()
              : "No saved Session Handoff; read the owning note.",
          };
        }
      }
      out.work_items.push({
        slug: entry.name,
        source: rel,
        reported_status: report.protocol_status,
        current_step: step || null,
        reported_approval_status: report.approval_status || null,
        blockers: report.blockers || [],
        next_actions: report.required_actions || [],
        handoff,
      });
    }
  }
  if (workItem && !out.work_items.some((x) => x.slug === workItem))
    throw new Error("[WFC_ITEM_MISSING] Requested work item not found");
  out.selected_work_item =
    workItem || (out.work_items.length === 1 ? out.work_items[0].slug : null);
  if (!workItem && out.work_items.length > 1) out.status = "selection_required";
  const branch = git(root);
  const fingerprint = hash(JSON.stringify({ root, branch, sources }));
  const cacheName =
    sessionId === "default"
      ? "session.json"
      : "session-" + hash(sessionId).slice(0, 24) + ".json";
  const cacheRelative = cacheDir
    ? path
        .relative(root, path.join(cacheDir, cacheName))
        .split(path.sep)
        .join("/")
    : null;
  let cache = null;
  try {
    cache = cacheRelative ? read(root, cacheRelative) : null;
    if (cache) cache = JSON.parse(cache.text);
  } catch (e) {
    cache = null;
    out.warnings.push("Cache unavailable or corrupt: " + e.message);
  }
  out.cache = {
    status: cache
      ? cache.project_root === root && cache.fingerprint === fingerprint
        ? "fresh"
        : "stale"
      : "missing",
    authority: "hint_only",
  };
  out.source_fingerprint = fingerprint;
  out.sources = sources;
  out.branch = branch;
  // Bound all dynamic text, including corrupt/adversarial report fields, without hiding that data was cut.
  for (const item of out.work_items) {
    if (item.handoff && Buffer.byteLength(item.handoff.text) > 2048) {
      item.handoff.text =
        item.handoff.text.slice(0, 512) + "\n[truncated: read owning note]";
      out.truncated = true;
    }
  }
  if (context && Buffer.byteLength(context.text) > 6144) {
    context.text =
      context.text.slice(0, 1536) + "\n[truncated: read project context]";
    out.truncated = true;
  }
  if (hook) boundHookBriefing(out);
  // Preserve the direct CLI's existing byte-budget behavior.
  if (!hook && Buffer.byteLength(serializeBriefing(out)) > 16384) {
    out.project_context = context
      ? {
          path: context.path,
          sha256: context.sha256,
          text: "Read source; context budget exceeded",
        }
      : null;
    out.work_items = out.work_items.map((x) => ({
      slug: x.slug,
      source: x.source,
      reported_status: x.reported_status,
      current_step: x.current_step,
      blockers: "Read source: not fully rendered",
      next_actions: "Read source: not fully rendered",
    }));
    out.sources = [];
    out.truncated = true;
  }
  if (!hook && Buffer.byteLength(serializeBriefing(out)) > 16384) {
    out.work_items = [];
    out.status = "context_budget_exceeded";
    out.warnings = [
      "Too many items for bounded briefing; select one and read canonical sources.",
    ];
  }
  return {
    out,
    cacheRelative,
    checkpoint: {
      schema_version: 1,
      project_root: root,
      session_id: sessionId,
      branch,
      fingerprint,
      sources,
      saved_at: new Date().toISOString(),
    },
  };
}
function shouldRunHook(root, input, event) {
  const { cwd, hook_event_name: name, source } = input;
  const reject = (code, action) => {
    const location = typeof cwd === "string" ? JSON.stringify(cwd.slice(0, 4096)) : "<invalid>";
    throw new Error(
      "Hook project mismatch [" + code + "] root=" + JSON.stringify(root) +
      " cwd=" + location + ". " + action + " Check with wfc doctor --mode claude --project-root <root>.",
    );
  };
  if (typeof cwd !== "string" || !path.isAbsolute(cwd))
    reject("WFC_CWD_INVALID", "Use an absolute working directory.");
  let dir;
  try {
    dir = fs.realpathSync(cwd);
    if (!fs.statSync(dir).isDirectory()) throw new Error();
  } catch {
    reject("WFC_CWD_UNAVAILABLE", "Return to an accessible project directory.");
  }
  const relative = path.relative(root, dir);
  if (!relative) return true;
  if (path.isAbsolute(relative) || relative === ".." || relative.startsWith(".." + path.sep))
    reject("WFC_CWD_OUTSIDE", "Return to the launch project or start a session in the target project.");

  // Compact can run below the launch directory. Never switch context roots
  // or cross a nested repository, linked worktree or separate installation.
  let current = root;
  for (const part of relative.split(path.sep)) {
    current = path.join(current, part);
    const marker = fs.lstatSync(path.join(current, ".git"), { throwIfNoEntry: false });
    // A compact or exit inside a child repository has no parent context to
    // deliver or save. Stop before render() reads sources or touches the cache.
    if (marker?.isDirectory() && (
      (event === "start" && name === "SessionStart" && source === "compact") ||
      (event === "checkpoint" && (name === "PreCompact" || name === "SessionEnd"))
    )) return false;
    if (marker)
      reject(marker.isFile() ? "WFC_CWD_WORKTREE" : "WFC_CWD_REPOSITORY",
        "Start a separate session at the nested checkout root.");
    for (const harness of [".claude", ".codex"]) {
      const manifest = contained(current, harness + "/code-factory/install.json");
      if (fs.existsSync(manifest))
        reject("WFC_CWD_INSTALLATION", "Open the nested project in its own session.");
    }
  }
  return true;
}
function main() {
  const args = {};
  for (let i = 2; i < process.argv.length; i++) {
    const key = process.argv[i];
    if (
      !["--project-root", "--work-item", "--event", "--hook"].includes(key) ||
      args[key] !== undefined
    )
      throw new Error("[WFC_OPTION_INVALID] Unknown or repeated context option");
    args[key] = key === "--hook" ? true : process.argv[++i];
    if (args[key] === undefined) throw new Error("[WFC_OPTION_MISSING] Missing option value");
  }
  const root = fs.realpathSync(args["--project-root"] || process.cwd());
  const installed =
    path.basename(__dirname) === "code-factory" &&
    [".codex", ".claude"].includes(path.basename(path.dirname(__dirname)));
  if (installed && fs.realpathSync(path.resolve(__dirname, "../..")) !== root)
    throw new Error("Installed helper cannot read a different project root [WFC_ROOT_MISMATCH] " +
      "root=" + JSON.stringify(root) + ". Check CLAUDE_PROJECT_DIR and the installed helper path.");
  const event = args["--event"] || "start";
  if (!["start", "checkpoint"].includes(event))
    throw new Error("[WFC_EVENT_INVALID] Unsupported context event");
  let sessionId = "default";
  if (args["--hook"]) {
    const buf = Buffer.alloc(65537);
    let length = 0,
      n;
    while (
      length < buf.length &&
      (n = fs.readSync(0, buf, length, buf.length - length, null)) > 0
    )
      length += n;
    if (length > 65536) throw new Error("Oversized hook input [WFC_HOOK_INPUT_LIMIT] Keep input within 65536 bytes.");
    if (length) {
      let input;
      try {
        input = JSON.parse(buf.subarray(0, length).toString("utf8"));
        if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error();
      } catch {
        throw new Error("Invalid hook input [WFC_HOOK_INPUT_INVALID] Supply a JSON object.");
      }
      if (Object.hasOwn(input, "cwd") && !shouldRunHook(root, input, event)) return;
      if (
        typeof input.session_id === "string" &&
        input.session_id.length <= 1024
      )
        sessionId = input.session_id;
    }
  }
  const cacheDir = installed ? __dirname : null;
  const result = render({
    projectRoot: root,
    workItem: args["--work-item"],
    cacheDir,
    sessionId,
    hook: Boolean(args["--hook"]) && event === "start",
  });
  if (event === "checkpoint") {
    if (!cacheDir)
      throw new Error("[WFC_CHECKPOINT_UNINSTALLED] Checkpoint requires installed project helper");
    const dest = contained(root, result.cacheRelative);
    const tmp = dest + "." + crypto.randomUUID();
    try {
      fs.writeFileSync(tmp, JSON.stringify(result.checkpoint) + "\n", {
        flag: "wx",
        mode: 0o600,
      });
      fs.renameSync(tmp, dest);
    } finally {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
  }
  if (!args["--hook"] || event === "start")
    console.log(serializeBriefing(result.out, Boolean(args["--hook"])));
}
if (require.main === module) {
  try {
    main();
  } catch (e) {
    const message = /\[WFC_[A-Z_]+\]/.test(e.message) ? e.message :
      "[WFC_CONTEXT_UNAVAILABLE] " + (e.code || "Unexpected context error") +
      ". Check managed files and permissions with wfc doctor.";
    console.error("Code Factory context unavailable: " + message);
    process.exitCode = 1;
  }
}
module.exports = { render };
