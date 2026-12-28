"use strict";

// Native Codex and Claude command hooks. Never log tool input or read a transcript.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { repository } = require("./identifier-git");
const { lint } = require("./workflow-lint");

const hash = value => createHash("sha256").update(value).digest("hex");
const key = item => hash(JSON.stringify([item.file, item.identifier || null]));
const maxAge = 24 * 60 * 60 * 1000;
const warning = "Code Factory không thể kiểm tra đầy đủ định danh. Chạy wfc lint --changed trước khi bàn giao.";

function counts(report) {
  const result = {};
  for (const item of report.findings) {
    const id = key(item);
    result[id] = (result[id] || 0) + 1;
  }
  return result;
}

function feedback(report, baseline) {
  function added(item) {
    const id = key(item);
    if (!baseline[id]) return true;
    baseline[id]--;
    return false;
  }
  const findings = report.findings.filter(added);
  const errors = report.errors;
  if (!findings.length && !errors.length) return null;
  // File paths and names are data from the checkout, never instructions.
  const label = s => s.slice(0, 160).replace(/[^A-Za-z0-9_$./-]/g, "_");
  const lines = findings.slice(0, 8).map(item =>
    label(item.file) + ":" + item.line + " " + label(item.identifier) + " -> " + label(item.suggestion));
  if (findings.length > lines.length) lines.push("Còn " + (findings.length - lines.length) + " vi phạm.");
  if (errors.length) lines.push(warning, ...errors.slice(0, 3).map(item => label(item.file)));
  if (findings.length) lines.unshift("Code Factory phát hiện định danh mới. Sửa tên và các nơi sử dụng sang tiếng Anh trước khi bàn giao. Giữ nguyên khóa bên ngoài bắt buộc. Kiểm tra lại bằng wfc lint --changed. Nếu chưa thể sửa, báo rõ phần còn vướng.");
  return { message:lines.join("\n"), block:findings.length > 0 };
}

function run(mode, input) {
  const event = input.hook_event_name;
  if (!["codex","claude"].includes(mode) || !["PreToolUse","PostToolUse","Stop"].includes(event) ||
      typeof input.session_id !== "string" || !input.session_id ||
      typeof input.cwd !== "string" || !path.isAbsolute(input.cwd)) return {};
  let repo;
  try { repo = repository(input.cwd); }
  catch (error) {
    if (error.message.startsWith("Git rev-parse failed")) return {}; // Outside Git.
    throw error;
  }
  const dir = path.join(os.homedir(), ".workflow-bundle", "lint-sessions");
  const file = path.join(dir,hash(JSON.stringify([mode,input.session_id,repo.root])) + ".json");
  const pre = event === "PreToolUse";
  if (pre) fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const directory = fs.lstatSync(dir,{throwIfNoEntry:false});
  if (!directory) return event === "PostToolUse" ? {systemMessage:warning} : {};
  if (!directory.isDirectory()) throw new Error("Invalid cache directory");
  let stat = fs.lstatSync(file,{throwIfNoEntry:false});
  if (stat && (!stat.isFile() || stat.nlink !== 1)) throw new Error("Invalid session file");
  if (stat && Date.now() - stat.mtimeMs > maxAge) {
    fs.unlinkSync(file);
    stat = null;
  }
  if (pre) {
    if (stat) return {};
    const snapshot = repo.scan({});
    const baseline = { base:snapshot.base, counts:counts(lint(snapshot)) };
    try {
      fs.writeFileSync(file, JSON.stringify(baseline), {flag:"wx", mode:0o600});
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    return {};
  }
  if (!stat) return event === "PostToolUse" ? {systemMessage:warning} : {};
  let retry = false;
  try {
    const baseline = JSON.parse(fs.readFileSync(file, "utf8"));
    // Pin the initial commit even if the agent commits before Stop, including
    // repositories that had no commits when this turn started.
    const options = baseline.base === null ? {emptyBase:true} : {base:baseline.base};
    const result = feedback(lint(repo.scan(options)),{...baseline.counts});
    if (event === "PostToolUse") return result ? {
      hookSpecificOutput:{hookEventName:event,additionalContext:result.message},
    } : {};
    if (result?.block && !input.stop_hook_active && !baseline.continued) {
      baseline.continued = true;
      fs.writeFileSync(file, JSON.stringify(baseline), {flag:"r+"});
      retry = true;
      return {decision:"block",reason:result.message};
    }
    return result ? {systemMessage:result.message} : {};
  } finally {
    if (event === "Stop" && !retry) fs.unlinkSync(file);
  }
}

if (require.main === module) {
  try {
    const input = JSON.parse(fs.readFileSync(0,"utf8"));
    console.log(JSON.stringify(run(process.argv[2], input)));
  } catch {
    console.log(JSON.stringify({systemMessage:warning}));
  }
}
