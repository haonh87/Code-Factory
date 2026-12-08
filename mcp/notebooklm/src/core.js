import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

export const DEFAULT_UVX_BIN = "uvx";
export const MAX_WHEEL_BYTES = 8 * 1024 * 1024;
export const PIN = Object.freeze({
  version: "0.11.5",
  filename: "notebooklm_mcp_cli-0.11.5-py3-none-any.whl",
  url: "https://files.pythonhosted.org/packages/a5/fe/76c93a07d3081a8f20ad611d80cebb6ad5e9f0df95fa750c70dd1d6dc58d/notebooklm_mcp_cli-0.11.5-py3-none-any.whl",
  sha256: "9d541cf718ef402cee7ff0e169294090bf5ae1d778163aeda913341e756444c9",
});

export function resolveUvxBin(env = process.env) {
  return env.NOTEBOOKLM_MCP_UVX_BIN?.trim() || DEFAULT_UVX_BIN;
}

export function resolveWheelPath(env = process.env, artifact = PIN) {
  const base = env.NOTEBOOKLM_MCP_CACHE_DIR?.trim() || path.join(homedir(), ".cache", "code-factory", "notebooklm");
  return path.resolve(base, artifact.version, artifact.sha256, artifact.filename);
}

export function formatCommand(command, args, shell = process.platform === "win32" ? "powershell" : "posix") {
  const quote = (value) => "'" + String(value).replaceAll("'", shell === "powershell" ? "''" : "'\"'\"'") + "'";
  return (shell === "powershell" ? "& " : "") + [command, ...args].map(quote).join(" ");
}

export function buildProvisionMessage() {
  const command = formatCommand("node", [fileURLToPath(new URL("./provision.js", import.meta.url))]);
  return `Prepare the reviewed NotebookLM package explicitly: ${command}\nUse the same cache and uvx settings for preparation and launch.`;
}

export async function verifyWheel(file, artifact = PIN) {
  let handle;
  try {
    const entry = await lstat(file);
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("wheel must be a regular non-symlink file");
    handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > MAX_WHEEL_BYTES) throw new Error("wheel must be a regular file of at most 8 MiB");
    const bytes = await handle.readFile();
    if (bytes.length > MAX_WHEEL_BYTES || createHash("sha256").update(bytes).digest("hex") !== artifact.sha256) {
      throw new Error("wheel SHA-256 does not match the reviewed artifact");
    }
    return file;
  } catch (error) {
    throw new Error(`NotebookLM package unavailable: ${error.message}\n${buildProvisionMessage()}`, { cause: error });
  } finally {
    await handle?.close();
  }
}

export function buildNotebookLmArgs(passthroughArgs = [], wheelPath = resolveWheelPath(), { offline = true } = {}) {
  return [
    ...(offline ? ["--offline"] : []),
    "--no-config", "--isolated", "--no-python-downloads", "--from", wheelPath,
    "notebooklm-mcp", ...passthroughArgs,
  ];
}

export function buildLaunchSpec(env = process.env, passthroughArgs = [], { artifact = PIN, offline = true } = {}) {
  return { command: resolveUvxBin(env), args: buildNotebookLmArgs(passthroughArgs, resolveWheelPath(env, artifact), { offline }) };
}

export function buildMissingUvxMessage(command) {
  return [
    `NotebookLM MCP launcher could not find '${command}'.`,
    "Install uv/uvx first, then rerun the NotebookLM MCP.",
    "Or set NOTEBOOKLM_MCP_UVX_BIN to the full path of your uvx executable.",
    buildProvisionMessage(),
  ].join("\n");
}

export function runUpstream(spec, env = process.env, spawnImpl = spawn) {
  return new Promise((resolve, reject) => {
    const child = spawnImpl(spec.command, spec.args, { stdio: "inherit", env, shell: false, windowsHide: true });
    child.on("error", (error) => reject(error?.code === "ENOENT" ? new Error(buildMissingUvxMessage(spec.command)) : error));
    child.on("close", (code, signal) => {
      if (signal) reject(new Error(`NotebookLM MCP upstream process exited from signal ${signal}`));
      else resolve(code ?? 0);
    });
  });
}
