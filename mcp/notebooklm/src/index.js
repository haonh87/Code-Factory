import { pathToFileURL } from "node:url";
import { buildLaunchSpec, buildProvisionMessage, PIN, resolveWheelPath, runUpstream, verifyWheel } from "./core.js";

export async function launchUpstreamServer({ env = process.env, args = [], artifact = PIN, spawnImpl } = {}) {
  await verifyWheel(resolveWheelPath(env, artifact), artifact);
  return runUpstream(buildLaunchSpec(env, args, { artifact }), env, spawnImpl);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = await launchUpstreamServer({ args: process.argv.slice(2) });
    if (process.exitCode !== 0) process.stderr.write(`${buildProvisionMessage()}\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
