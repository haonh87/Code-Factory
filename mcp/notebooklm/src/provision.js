import { mkdtemp, mkdir, writeFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildLaunchSpec, buildProvisionMessage, formatCommand, MAX_WHEEL_BYTES, PIN, resolveWheelPath, runUpstream, verifyWheel } from "./core.js";

function checkedUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "files.pythonhosted.org" || url.port || url.username || url.password) {
    throw new Error("Wheel acquisition permits only HTTPS on files.pythonhosted.org without credentials or alternate ports.");
  }
  return url;
}

export async function downloadWheel(url, { fetchImpl = globalThis.fetch, maxBytes = MAX_WHEEL_BYTES, timeoutMs = 30_000 } = {}) {
  const signal = AbortSignal.timeout(timeoutMs);
  let target = checkedUrl(url);
  for (let redirects = 0; ; redirects++) {
    signal.throwIfAborted();
    const response = await fetchImpl(target.href, { redirect: "manual", signal });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      if (redirects >= 3) throw new Error("Wheel download exceeded three redirects.");
      const location = response.headers.get("location");
      if (!location) throw new Error("Wheel redirect has no location.");
      target = checkedUrl(new URL(location, target));
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Wheel download failed with HTTP ${response.status}.`);
    }
    if (!response.body) throw new Error("Wheel download returned no body.");
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      signal.throwIfAborted();
      size += chunk.length;
      if (size > maxBytes) throw new Error(`Wheel download exceeds ${maxBytes} bytes.`);
      chunks.push(Buffer.from(chunk));
    }
    signal.throwIfAborted();
    return Buffer.concat(chunks, size);
  }
}

export async function provision({ env = process.env, artifact = PIN, download = downloadWheel, spawnImpl, log = (text) => process.stderr.write(`${text}\n`) } = {}) {
  const file = resolveWheelPath(env, artifact);
  // Acquisition is explicit; failure leaves any previous reviewed bytes intact.
  const bytes = await download(artifact.url);
  if (bytes.length > MAX_WHEEL_BYTES) throw new Error("Wheel exceeds 8 MiB.");
  await mkdir(path.dirname(file), { recursive: true });
  const staging = await mkdtemp(path.join(path.dirname(file), ".provision-"));
  try {
    const temporary = path.join(staging, artifact.filename);
    await writeFile(temporary, bytes, { flag: "wx", mode: 0o600 });
    await verifyWheel(temporary, artifact);
    await rename(temporary, file);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  await verifyWheel(file, artifact);
  log(`Verified NotebookLM ${artifact.version}, SHA-256 ${artifact.sha256}. Preparing dependencies explicitly.`);
  const spec = buildLaunchSpec(env, ["--help"], { artifact, offline: false });
  const code = await runUpstream(spec, env, spawnImpl);
  if (code !== 0) {
    log(`Dependency preparation failed (exit ${code}). Check uvx, local Python >=3.11 and network access.\n${buildProvisionMessage()}`);
    return code;
  }
  log("Preparation completed. Normal MCP startup resolves packages offline. Cache eviction requires preparation again.");
  const loginArgs = ["--offline", "--no-config", "--isolated", "--no-python-downloads", "--from", file, "nlm", "login"];
  log(`If authentication is needed, run explicitly with the same settings:\n${formatCommand(spec.command, loginArgs)}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = await provision();
  } catch (error) {
    process.stderr.write(`NotebookLM preparation failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
