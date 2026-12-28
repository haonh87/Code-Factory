"use strict";

const { parseArgs } = require("node:util");
const path = require("node:path");
const { repository } = require("./identifier-git");
const { inspect } = require("./identifier-syntax");

const usage = [
  "wfc lint [--changed | --staged | --all] [--base SHA] [--json] [--project-root PATH]",
  "wfc lint hook install|status|remove",
  "wfc lint agent install|status|remove --mode codex|claude  (user hooks for Git working trees)",
  "Default: working changes since HEAD including nonignored untracked files.",
  "Only new findings block. --all includes legacy findings. --staged uses the index.",
  "Exceptions: .wfc-lint.json with allow entries containing file, identifier and reason.",
].join("\n");

function exceptions(text) {
  if (text === null) return new Set();
  const invalid = new Error("Invalid .wfc-lint.json. Use exact file, identifier and nonempty reason in allow.");
  let config;
  try { config = JSON.parse(text); } catch { throw invalid; }
  if (!Array.isArray(config?.allow) || Object.keys(config).length !== 1) throw invalid;
  return new Set(config.allow.map(entry => {
    if (!entry || Object.keys(entry).length !== 3 ||
        typeof entry.file !== "string" || !entry.file || /[*?\\]/.test(entry.file) ||
        entry.file.split("/").some(part => !part || part === "." || part === "..") ||
        typeof entry.identifier !== "string" || !/^[A-Za-z_$][\w.$-]*$/.test(entry.identifier) ||
        typeof entry.reason !== "string" || !entry.reason.trim()) throw invalid;
    return entry.file + "\0" + entry.identifier;
  }));
}

function lint(snapshot, options = {}) {
  const allow = exceptions(snapshot.config);
  const findings = [], errors = [];
  let scanned = 0, excluded = 0, blocked = 0;
  for (const file of snapshot.files) {
    try {
      const source = snapshot.read(file);
      if (source === null) continue;
      const current = inspect(file, source);
      scanned++;
      if (!current.length) continue;
      const previous = snapshot.previous(file);
      // Compare counts per name, so moving a declaration or editing a value
      // does not turn an existing name into a new violation.
      const counts = new Map();
      if (previous.source !== undefined) {
        for (const {identifier} of inspect(previous.file, previous.source))
          counts.set(identifier, (counts.get(identifier) || 0) + 1);
      }
      for (const finding of current) {
        const id = finding.identifier;
        if (allow.has(file + "\0" + id)) { excluded++; continue; }
        const remaining = counts.get(id) || 0;
        const legacy = previous.unchanged || remaining > 0;
        if (remaining) counts.set(id, remaining - 1);
        if (legacy && !options.all) continue;
        if (!legacy) blocked++;
        findings.push({ ...finding, severity: legacy ? "legacy" : "block" });
      }
    } catch (e) {
      // Parser messages can contain source text, including secrets.
      errors.push({ file, message: e.message === "File exceeds 4 MiB" ? e.message : "Unable to read or parse file or baseline" });
    }
  }
  return { scanned, blocked, excluded, findings, errors };
}

function main(args) {
  let report;
  try {
    const { values, positionals, tokens } = parseArgs({args, tokens:true, allowPositionals:true, options:{
      changed:{type:"boolean"}, staged:{type:"boolean"}, all:{type:"boolean"}, json:{type:"boolean"},
      mode:{type:"string"}, help:{type:"boolean",short:"h"}, base:{type:"string"}, "project-root":{type:"string"},
    }});
    if (values.help) { console.log(usage); return; }
    if ([values.staged,values.changed,values.all].filter(Boolean).length > 1 ||
        (values.staged && values.base !== undefined)) throw new Error(usage);
    if (positionals[0] === "agent") {
      if (positionals.length !== 2 || tokens.filter(t => t.name === "mode").length !== 1 || Object.keys(values).some(k => !["mode","json"].includes(k)))
        throw new Error(usage);
      report = require("./identifier-agent-config").manage(values.mode, positionals[1]);
    } else if (values.mode !== undefined) {
      throw new Error(usage);
    } else if (positionals.length) {
      if (positionals.length !== 2 || positionals[0] !== "hook" || values.staged || values.all ||
          values.changed || values.base !== undefined) throw new Error(usage);
      report = repository(path.resolve(values["project-root"] || ".")).hook(positionals[1]);
    } else report = lint(repository(path.resolve(values["project-root"] || ".")).scan(values), values);
  } catch (e) {
    report = { errors: [{ message: e.code ? "Cannot run lint. Check arguments, files and permissions." : e.message }] };
  }
  process.exitCode = report.errors?.length ? 2 : report.blocked ? 1 : 0;
  if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else if (report.agent) {
    console.log(report.mode, report.agent, report.file);
    if (report.mode === "codex" && report.agent === "configured")
      console.log("Review and trust the three hooks in /hooks before use.");
  } else if (report.hook) console.log("pre-commit " + report.hook);
  else {
    for (const item of report.findings || [])
      console.log(JSON.stringify(item.file) + ":" + item.line, item.severity, item.identifier, "->", item.suggestion);
    for (const error of report.errors) console.error(error.file ? JSON.stringify(error.file) : "wfc lint", error.message);
    if (report.scanned !== undefined)
      console.log("Scanned",report.scanned,"files. Blocked",report.blocked,"Exempt",report.excluded,"Errors",report.errors.length);
  }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { lint };
