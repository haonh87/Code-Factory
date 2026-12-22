"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { parseArgs } = require("node:util");
const { safe, read } = require("./workflow-project-context");
const { version } = require("../package.json");

const usage = "wfc repair --mode claude|codex --project-root PATH [--dry-run]";
// Only ship the reviewed helper. Neither the project nor its manifest chooses
// the source file. Refresh this pin when the packaged helper changes.
const expected = "997ac01dd9f34bff346f843aab81b07171b5e3c7e05b3330c254ab9e890c87ea";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

function restore(root, mode, dryRun, planOnly = false) {
  const dir = "." + mode + "/code-factory/";
  const rel = dir + "context.cjs";
  const source = fs.readFileSync(path.join(__dirname, "workflow-session-context.js"));
  if (sha(source) !== expected) throw new Error("Helper checksum mismatch. Reinstall the verified CLI archive.");
  function check() {
    const raw = read(root, dir + "install.json");
    if (!raw) throw new Error("Missing project manifest. Review local files before a project-scoped wfc install.");
    const state = JSON.parse(raw);
    const file = state?.files?.[rel];
    if (state?.schema_version !== 1 || state.mode !== mode || state.global !== false ||
        state.bundle_version !== version || file?.kind !== "owned" || file.installed_sha256 !== expected)
      throw new Error("Project manifest does not match this package. Review wfc doctor before updating.");
    const bytes = read(root, rel);
    if (bytes && sha(bytes) !== expected) throw new Error("Refusing to overwrite a modified helper.");
    return bytes !== null;
  }
  if (check()) return planOnly ? [] : "Helper already matches";
  const lock = safe(root, dir + "install.lock");
  if (fs.existsSync(lock)) throw new Error("Installation locked. Check the current update.");
  if (planOnly) return [{ rel, old: null, value: source, mode: 0o644 }];
  if (dryRun) return "Would restore " + rel;
  const fd = fs.openSync(lock, "wx", 0o600);
  try {
    if (check()) return "Helper already matches";
    const target = safe(root, rel);
    // Exclusive creation protects concurrent user edits, including a new link.
    fs.writeFileSync(target, source, { flag: "wx", mode: 0o644 });
    if (sha(read(root, rel)) !== expected) throw new Error("Restored bytes failed verification.");
    return "Restored " + rel;
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

function main() {
  let args;
  try {
    args = parseArgs({ options: {
      mode: { type: "string", multiple: true },
      "project-root": { type: "string", multiple: true },
      "dry-run": { type: "boolean" },
      help: { type: "boolean" },
    } }).values;
    if (args.help) return console.log(usage);
    if (args.mode?.length !== 1 || !["claude", "codex"].includes(args.mode[0]) ||
        args["project-root"]?.length !== 1 || !args["project-root"][0].trim()) throw new Error();
  } catch {
    console.error(usage);
    process.exitCode = 2;
    return;
  }
  try {
    const root = fs.realpathSync(args["project-root"][0]);
    console.log(restore(root, args.mode[0], args["dry-run"]));
  } catch (error) {
    console.error("WFC_REPAIR_REFUSED: " + (error instanceof SyntaxError ? "Invalid project manifest." : error.message));
    process.exitCode = 1;
  }
}
module.exports = { restore };
if (require.main === module) main();
