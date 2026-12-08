const fs = require("fs");
const path = require("path");

function isWithin(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

// A static reference-file boundary, not atomic confinement against hostile
// filesystem writers. Metadata is inspected; this helper never reads content.
function resolveContainedReferenceFile(projectRoot, reference) {
  if (typeof projectRoot !== "string" || !projectRoot || projectRoot.includes("\0") ||
      typeof reference !== "string" || !reference || reference.includes("\0")) {
    return { ok: false, reason: "invalid" };
  }
  try {
    const root = path.resolve(projectRoot);
    const physicalRoot = fs.realpathSync(root);
    if (!fs.statSync(physicalRoot).isDirectory()) return { ok: false, reason: "invalid" };
    const candidate = path.resolve(root, reference);
    if (!isWithin(root, candidate) && !isWithin(physicalRoot, candidate)) {
      return { ok: false, reason: "outside" };
    }
    const physical = fs.realpathSync(candidate);
    if (!isWithin(physicalRoot, physical)) return { ok: false, reason: "outside" };
    if (!fs.statSync(physical).isFile()) return { ok: false, reason: "non-file" };
    return { ok: true, path: physical };
  } catch (error) {
    return { ok: false, reason: ["ENOENT", "ENOTDIR"].includes(error.code) ? "missing" : "invalid" };
  }
}

module.exports = { resolveContainedReferenceFile };
