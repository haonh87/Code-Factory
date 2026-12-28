"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { syntax } = require("./identifier-syntax");

const limit = 4 * 1024 * 1024;
const configName = ".wfc-lint.json";
const hookText = "#!/bin/sh\n# Managed by Code Factory: identifier language\nexec wfc lint --staged\n";

function repository(cwd) {
  function git(args, optional = false) {
    const result = spawnSync("git", args, {
      cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
    });
    if (optional && result.status === 1) return null;
    if (result.status !== 0) throw new Error("Git " + args[0] + " failed. Check the repository, revision and Git installation.");
    return result.stdout;
  }
  cwd = git(["rev-parse", "--show-toplevel"]).trimEnd();
  const records = args => git(args).split("\0").filter(Boolean);

  function hook(action) {
    if (!["status","install","remove"].includes(action)) throw new Error("Use lint hook status|install|remove");
    if (git(["config","--get","core.hooksPath"], true) !== null)
      throw new Error("Custom core.hooksPath. Add wfc lint --staged to the existing hook manually.");
    const dir = git(["rev-parse","--absolute-git-dir"]).trimEnd();
    const common = path.resolve(cwd, git(["rev-parse","--git-common-dir"]).trimEnd());
    if (fs.realpathSync(dir) !== fs.realpathSync(common))
      throw new Error("Linked worktree. Manage shared hooks from the main checkout.");
    const hooks = path.join(dir, "hooks"), file = path.join(hooks, "pre-commit");
    const stat = p => fs.lstatSync(p, { throwIfNoEntry: false });
    if (stat(hooks) && !stat(hooks).isDirectory()) throw new Error("Unsafe hooks directory");
    const current = stat(file);
    if (current && (!current.isFile() || current.size !== Buffer.byteLength(hookText) ||
        fs.readFileSync(file, "utf8") !== hookText))
      throw new Error("Existing pre-commit preserved. Add wfc lint --staged manually.");
    if (action === "install" && !current) {
      fs.mkdirSync(hooks, { recursive: true });
      fs.writeFileSync(file, hookText, { flag: "wx", mode: 0o755 });
    }
    if (action === "remove" && current) fs.unlinkSync(file);
    return { hook: stat(file) ? "installed" : "absent" };
  }

  // Read blobs by Git object ID. No shell interpolation, textconv or checkout.
  function blob(id) {
    if (Number(git(["cat-file","-s",id])) > limit) throw new Error("File exceeds 4 MiB");
    return git(["cat-file","blob",id]);
  }
  function working(file) {
    let current = cwd;
    const parts = file.split("/");
    for (const part of parts) {
      if (!part || part === "." || part === "..") throw new Error("Invalid file path");
      current = path.join(current, part);
      const stat = fs.lstatSync(current, {throwIfNoEntry:false});
      if (!stat || stat.isSymbolicLink()) return null;
    }
    const stat = fs.statSync(current);
    if (!stat.isFile()) return null;
    if (stat.size > limit) throw new Error("File exceeds 4 MiB");
    return fs.readFileSync(current,"utf8");
  }

  function scan(options) {
    const staged = options.staged;
    const ref = options.base || "HEAD";
    if (options.base !== undefined && !/^[a-fA-F0-9]{7,64}$/.test(options.base))
      throw new Error("--base requires a commit SHA");
    const base = options.emptyBase ? null : git(["rev-parse","--verify","--quiet",ref+"^{commit}"],true)?.trim();
    if (!base && options.base) throw new Error("Missing base commit. Fetch full history.");
    const tracked = new Map(), old = new Map(), changed = new Map();
    for (const record of records(["ls-files","--stage","-z"])) {
      const tab = record.indexOf("\t");
      const [mode, id, stage] = record.slice(0,tab).split(" ");
      if (stage !== "0") throw new Error("Resolve index conflicts before linting");
      if (mode.startsWith("100")) tracked.set(record.slice(tab+1), id);
    }
    if (base) {
      for (const record of records(["ls-tree","-rz",base])) {
        if (record.startsWith("100")) old.set(record.slice(record.indexOf("\t")+1), record.split("\t",1)[0].split(" ")[2]);
      }
      const delta = records(["diff","--no-ext-diff","--no-textconv","--name-status","-z",
        "--find-renames","--diff-filter=ACMRT",...(staged ? ["--cached"] : []),base,"--"]);
      for (let i=0; i<delta.length;) {
        const status = delta[i++], from = delta[i++];
        const file = /^[RC]/.test(status) ? delta[i++] : from;
        changed.set(file, status.startsWith("R") ? from : file);
      }
    } else for (const file of tracked.keys()) changed.set(file,file);
    if (!staged) for (const file of records(["ls-files","--others","--exclude-standard","-z"]))
      changed.set(file,file);
    const files = options.all ? new Set([...tracked.keys(),...changed.keys()]) : new Set(changed.keys());
    const read = file => staged ? (tracked.has(file) ? blob(tracked.get(file)) : null) : working(file);
    const config = read(configName);
    return { base: base || null, config, files: [...files].filter(file => file !== configName && syntax(file)).sort(),
      read, previous(file) {
        if (!changed.has(file)) return { unchanged: true };
        const before = changed.get(file);
        if (!old.has(before) || !syntax(before)) return {};
        return { file: before, source: blob(old.get(before)) };
      } };
  }
  return { hook, scan, root: cwd };
}

module.exports = { repository };
