#!/usr/bin/env node

"use strict";

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const repoRoot = path.resolve(__dirname, "..", "..", "..");
const packageRoot = path.join(repoRoot, "packages", "workflow-bundle");
const candidateVersion = "2.12.3";
const candidateSkillCount = 48;
const rollbackVersion = "2.12.2";
const rollbackSkillCount = 48;
const retainedRollbackDigest = "6f778dd4d7d54871bb7d6f917fcf164f2c85200f00e002d88342068c54eab9ba";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function snapshot(filePath) {
  return {
    sha256: sha256(filePath),
    mode: fs.statSync(filePath).mode & 0o777
  };
}

function chmodTreeWritable(targetPath) {
  if (!fs.existsSync(targetPath)) return;
  const stat = fs.lstatSync(targetPath);
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    fs.chmodSync(targetPath, (stat.mode & 0o777) | 0o700);
    fs.readdirSync(targetPath).forEach((name) => chmodTreeWritable(path.join(targetPath, name)));
    return;
  }
  fs.chmodSync(targetPath, (stat.mode & 0o777) | 0o600);
}

function countSkills(root) {
  let count = 0;
  function walk(current) {
    fs.readdirSync(current, { withFileTypes: true }).forEach((entry) => {
      const target = path.join(current, entry.name);
      if (entry.isDirectory()) walk(target);
      if (entry.isFile() && entry.name === "SKILL.md") count += 1;
    });
  }
  walk(root);
  return count;
}

function installArtifact(tarballPath, installPrefix, cacheRoot) {
  const npmBin = process.platform === "win32" ? "npm.cmd" : "npm";
  execFileSync(
    npmBin,
    ["install", "--prefix", installPrefix, "--ignore-scripts", "--no-audit", "--no-fund", tarballPath],
    {
      cwd: path.dirname(installPrefix),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, npm_config_cache: cacheRoot, npm_config_update_notifier: "false" }
    }
  );
  return path.join(installPrefix, "node_modules", "workflow-bundle");
}

function assertArtifactIdentity(tarballPath, expectedDigest, label) {
  assert(path.isAbsolute(tarballPath), `${label} tarball path must be absolute`);
  assert(fs.existsSync(tarballPath), `${label} tarball missing: ${tarballPath}`);
  assert(/^[a-f0-9]{64}$/.test(expectedDigest), `${label} expected digest must be a lowercase SHA-256`);
  const actualDigest = sha256(tarballPath);
  assert(actualDigest === expectedDigest, `${label} digest mismatch: expected ${expectedDigest}, got ${actualDigest}`);
  return actualDigest;
}

function runSourcePreflight() {
  const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, "package.json"), "utf8"));
  assert(packageJson.version === candidateVersion, `source package version must be ${candidateVersion}, got ${packageJson.version}`);
  for (const mode of ["codex", "claude"]) {
    const skillsRoot = path.join(packageRoot, "runtime", mode, "skills");
    assert(countSkills(skillsRoot) === candidateSkillCount, `source ${mode} runtime must contain ${candidateSkillCount} skills`);
    assert(
      fs.existsSync(path.join(skillsRoot, "guardrails", "artifact-governance", "SKILL.vi.md")),
      `source ${mode} runtime must contain artifact-governance/SKILL.vi.md`
    );
  }
  const candidateProtocol = fs.readFileSync(path.join(packageRoot, "scripts", "work-item-protocol.js"), "utf8");
  const candidateProtocolUtils = fs.readFileSync(path.join(packageRoot, "scripts", "work-item-protocol-utils.js"), "utf8");
  assert(candidateProtocol.includes('"dispose-state"'), "source candidate must expose exact state disposition");
  assert(candidateProtocolUtils.includes("resolved_state_history"), "source candidate must preserve resolved-state history");
  assert(/^[a-f0-9]{64}$/.test(retainedRollbackDigest), `retained v${rollbackVersion} digest must be a lowercase SHA-256`);
  console.log(`OK: rollback source contract passed for v${candidateVersion} -> v${rollbackVersion}; exact artifacts are required only in exact-artifact mode`);
}

function runRollbackTransition({ candidatePackageRoot, rollbackPackageRoot, tempRoot, mode, scope }) {
  const scenarioRoot = path.join(fs.realpathSync(tempRoot), `${mode}-${scope}`);
  const runtimeHome = path.join(scenarioRoot, `.${mode}`);
  const projectRoot = path.join(scenarioRoot, "project");
  const homeFlag = mode === "codex" ? "--codex-home" : "--claude-home";
  const statePrefix = mode === "codex" ? ".codex" : ".claude";
  const markerPath = path.join(runtimeHome, "unmanaged.rollback.keep");
  fs.mkdirSync(runtimeHome, { recursive: true });
  fs.writeFileSync(markerPath, `${mode}-unmanaged-rollback\n`, "utf8");
  fs.chmodSync(markerPath, 0o440);
  const unmanagedPaths = [markerPath];
  if (scope === "project") {
    fs.mkdirSync(projectRoot, { recursive: true });
    const projectMarker = path.join(projectRoot, "unmanaged.rollback.keep");
    fs.writeFileSync(projectMarker, `${mode}-project-unmanaged-rollback\n`, "utf8");
    fs.chmodSync(projectMarker, 0o440);
    unmanagedPaths.push(projectMarker);
  }
  const before = unmanagedPaths.map(snapshot);
  const installArgs = ["install", "--mode", mode, homeFlag, runtimeHome, "--scope", scope];
  if (scope === "project") installArgs.push("--project-root", projectRoot);

  const candidateBin=path.join(candidatePackageRoot,'bin','wfc.js');
  execFileSync(process.execPath,[path.join(rollbackPackageRoot,'bin','wfc.js'),...installArgs],{cwd:rollbackPackageRoot,stdio:'pipe'});
  assert(countSkills(path.join(runtimeHome,'skills'))===rollbackSkillCount,'Start from exact published baseline');
  const integrationRoot = scope === 'project' ? projectRoot : runtimeHome;
  const legacyEntry = scope === 'project' ? (mode === 'codex' ? 'AGENTS.md' : 'CLAUDE.md') : (mode === 'codex' ? 'AGENTS.global.md' : 'CLAUDE.md');
  const legacyBytes = fs.readFileSync(path.join(integrationRoot,legacyEntry));

  // Validate bulk upgrade separately before exercising the single-runtime path.
  const bulk = (...args) => execFileSync(process.execPath,
    [candidateBin, ...args, "--mode", mode, "--runtime-home", runtimeHome, "--json"],
    { cwd: scenarioRoot, env: { ...process.env, HOME: scenarioRoot, USERPROFILE: scenarioRoot }, encoding: "utf8" });
  const skill = path.join(runtimeHome, "skills", "implementation", "SKILL.md");
  const original = fs.readFileSync(skill);
  fs.appendFileSync(skill, "\nLocal instructions\n");
  require("node:assert/strict").throws(() => bulk("update", "--all"),
    error => error.status === 1 && error.stdout.includes("Review changed runtime file"));
  assert(fs.readFileSync(skill, "utf8").endsWith("Local instructions\n"), "Preserve local skill edits");
  fs.writeFileSync(skill, original);
  const upgraded = JSON.parse(bulk("update", "--all"));
  assert(fs.readFileSync(skill, "utf8").includes("unaccented Vietnamese"), "Install the naming rule");
  assert(fs.readFileSync(path.join(integrationRoot, legacyEntry), "utf8").includes("unaccented Vietnamese"),
    "Install the rule in the native instruction file");
  bulk("rollback", "--id", upgraded.backup_id);
  assert(fs.readFileSync(skill).equals(original), "Restore exact skill bytes");
  assert(fs.readFileSync(path.join(integrationRoot, legacyEntry)).equals(legacyBytes), "Restore native instructions");

  execFileSync(process.execPath,[candidateBin,'update','--mode',mode,homeFlag,runtimeHome],{cwd:candidatePackageRoot,stdio:'pipe'});
  assert(countSkills(path.join(runtimeHome,'skills'))===rollbackSkillCount,'Update preserves existing selected skills');
  const nativeEntry = mode === 'codex' ? 'AGENTS.md' : 'CLAUDE.md';
  assert(fs.statSync(path.join(integrationRoot,nativeEntry)).size < 8192, 'Known legacy policy migrates into a bounded native entrypoint');
  const integration = require(path.join(candidatePackageRoot,'scripts','workflow-project-context.js'));
  const lifecycleDir = scope === 'project' ? path.join(integrationRoot,'.'+mode,'code-factory') : path.join(integrationRoot,'code-factory');
  const integrationBefore = snapshot(path.join(lifecycleDir,'install.json'));
  execFileSync(process.execPath,[candidateBin,'update','--mode',mode,homeFlag,runtimeHome],{cwd:candidatePackageRoot,stdio:'pipe'});
  assert(JSON.stringify(snapshot(path.join(lifecycleDir,'install.json'))) === JSON.stringify(integrationBefore),'Repeat update is byte-idempotent');

  const maintenanceSkills = ['bug-triage', 'log-investigation', 'metric-correlation', 'root-cause-analysis', 'evidence-handoff'];
  let selectedCount = rollbackSkillCount;
  for (const action of ['remove', 'add']) {
    for (const skill of maintenanceSkills) {
      execFileSync(process.execPath, [candidateBin, 'skills', action, '--mode', mode, homeFlag, runtimeHome, '--skill', skill], {cwd: candidatePackageRoot, stdio: 'pipe'});
      selectedCount += action === 'add' ? 1 : -1;
      assert(fs.existsSync(path.join(runtimeHome, 'skills', skill)) === (action === 'add'), `Explicit ${skill} enable/disable`);
      assert(countSkills(path.join(runtimeHome, 'skills')) === selectedCount, 'Enable/disable inventory');
    }
  }


  execFileSync(process.execPath, [path.join(candidatePackageRoot, "bin", "wfc.js"), ...installArgs], {
    cwd: candidatePackageRoot,
    stdio: "pipe",
    encoding: "utf8"
  });

  const statePath = path.join(runtimeHome, `${statePrefix}-workflow-bundle.install-state.json`);
  const candidateState = JSON.parse(fs.readFileSync(statePath, "utf8"));
  assert(candidateState.installed_bundle_version === candidateVersion, `${mode}/${scope}: candidate install must start at ${candidateVersion}`);
  assert(countSkills(path.join(runtimeHome, "skills")) === candidateSkillCount, `${mode}/${scope}: candidate must install ${candidateSkillCount} skills`);
  assert(fs.existsSync(path.join(runtimeHome, "skills", "artifact-governance", "SKILL.md")), `${mode}/${scope}: candidate must contain artifact-governance before rollback`);
  assert(
    fs.existsSync(path.join(runtimeHome, "skills", "sa", "references", "design-readiness-checklist.md")),
    `${mode}/${scope}: candidate must retain the v2.6.1 SA design-readiness reference before rollback`
  );
  const candidateSmoke = fs.readFileSync(
    path.join(candidatePackageRoot, "scripts", "run-workflow-authoring-smoke.js"),
    "utf8"
  );
  assert(
    candidateSmoke.includes("legacy-scaffold-approval-bootstraps-report"),
    `${mode}/${scope}: candidate must retain the v2.6.1 bootstrap smoke contract`
  );
  assert(
    fs.existsSync(path.join(candidatePackageRoot, "scripts", "workflow-adaptive-governance.js")),
    `${mode}/${scope}: candidate must retain the adaptive-governance runtime`
  );
  const candidateProtocol = fs.readFileSync(path.join(candidatePackageRoot, "scripts", "work-item-protocol.js"), "utf8");
  const candidateProtocolUtils = fs.readFileSync(path.join(candidatePackageRoot, "scripts", "work-item-protocol-utils.js"), "utf8");
  assert(candidateProtocol.includes('"dispose-state"'), `${mode}/${scope}: candidate must expose exact state disposition`);
  assert(candidateProtocolUtils.includes("resolved_state_history"), `${mode}/${scope}: candidate must preserve resolved-state history`);

  integration.rollback(integrationRoot,mode,scope === 'global');
  assert(fs.readFileSync(path.join(integrationRoot,legacyEntry)).equals(legacyBytes),'Integration restoration recovers exact published baseline bytes');
  execFileSync(process.execPath, [path.join(rollbackPackageRoot, "bin", "wfc.js"), ...installArgs], {
    cwd: rollbackPackageRoot,
    stdio: "pipe",
    encoding: "utf8"
  });

  const after = unmanagedPaths.map(snapshot);
  assert(JSON.stringify(after) === JSON.stringify(before), `${mode}/${scope}: unmanaged rollback marker changed`);
  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  assert(state.installed_bundle_version === rollbackVersion, `${mode}/${scope}: expected installed version ${rollbackVersion}`);
  const skillCount = countSkills(path.join(runtimeHome, "skills"));
  assert(skillCount === rollbackSkillCount, `${mode}/${scope}: expected ${rollbackSkillCount} rollback skills, got ${skillCount}`);
  assert(fs.existsSync(path.join(runtimeHome, "skills", "artifact-governance", "SKILL.md")), `${mode}/${scope}: rollback must retain v2.6.1 artifact-governance`);
  assert(
    fs.existsSync(path.join(runtimeHome, "skills", "sa", "references", "design-readiness-checklist.md")),
    `${mode}/${scope}: rollback must retain the v2.6.1 SA design-readiness reference`
  );
  const rollbackSmoke = fs.readFileSync(
    path.join(rollbackPackageRoot, "scripts", "run-workflow-authoring-smoke.js"),
    "utf8"
  );
  assert(
    rollbackSmoke.includes("legacy-scaffold-approval-bootstraps-report"),
    `${mode}/${scope}: rollback must retain the legacy-scaffold bootstrap smoke contract`
  );
  assert(
    fs.existsSync(path.join(rollbackPackageRoot, "scripts", "workflow-adaptive-governance.js")),
    `${mode}/${scope}: rollback must retain the v2.6.3 adaptive-governance runtime`
  );
  assert(fs.readFileSync(path.join(rollbackPackageRoot, "scripts", "materialize-work-item.js"), "utf8").includes("resume-proposal"), `${mode}/${scope}: rollback must retain 2.6.4 proposal recovery`);
  assert(fs.existsSync(path.join(runtimeHome, 'skills', 'diagram-design-presentation-adapter')), `${mode}/${scope}: rollback retains the v2.7.0 adapter`);
  for (const skill of maintenanceSkills) {
    assert(fs.existsSync(path.join(runtimeHome, 'skills', skill)), `${mode}/${scope}: rollback must retain ${skill}`);
  }
  const rollbackProtocol = fs.readFileSync(path.join(rollbackPackageRoot, "scripts", "work-item-protocol.js"), "utf8");
  const rollbackProtocolUtils = fs.readFileSync(path.join(rollbackPackageRoot, "scripts", "work-item-protocol-utils.js"), "utf8");
  assert(rollbackProtocol.includes('"dispose-state"'), `${mode}/${scope}: rollback must retain v2.6.3 exact state disposition`);
  assert(rollbackProtocolUtils.includes("resolved_state_history"), `${mode}/${scope}: rollback must retain v2.6.3 resolved-state history`);
  return { mode, scope, installedVersion: state.installed_bundle_version, skillCount, unmanaged: after };
}

function runExactRollback(candidateTarball, candidateDigest, rollbackTarball, rollbackDigest) {
  const actualCandidateDigest = assertArtifactIdentity(candidateTarball, candidateDigest, `v${candidateVersion} candidate`);
  assert(rollbackDigest === retainedRollbackDigest, `v${rollbackVersion} rollback digest must equal the retained immutable digest ${retainedRollbackDigest}`);
  const actualRollbackDigest = assertArtifactIdentity(rollbackTarball, rollbackDigest, `v${rollbackVersion} rollback`);
  console.log(`Running exact v${candidateVersion} -> v${rollbackVersion} rollback transition smoke...\n`);
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "workflow-bundle-v2.6.4-rollback-"));
  try {
    const cacheRoot = path.join(tempRoot, "npm-cache");
    const candidatePackageRoot = installArtifact(candidateTarball, path.join(tempRoot, "candidate-package"), cacheRoot);
    const rollbackPackageRoot = installArtifact(rollbackTarball, path.join(tempRoot, "rollback-package"), cacheRoot);
    const candidatePackage = JSON.parse(fs.readFileSync(path.join(candidatePackageRoot, "package.json"), "utf8"));
    const rollbackPackage = JSON.parse(fs.readFileSync(path.join(rollbackPackageRoot, "package.json"), "utf8"));
    assert(candidatePackage.version === candidateVersion, `candidate package version must be ${candidateVersion}`);
    assert(rollbackPackage.version === rollbackVersion, `rollback package version must be ${rollbackVersion}`);

    const results = [];
    for (const mode of ["codex", "claude"]) {
      for (const scope of ["global", "project"]) {
        results.push(runRollbackTransition({ candidatePackageRoot, rollbackPackageRoot, tempRoot, mode, scope }));
      }
    }
    results.forEach((result) => {
      console.log(`  PASS: ${result.mode}/${result.scope} installed_version=${result.installedVersion}, managed_skills=${result.skillCount}, unmanaged_markers=${result.unmanaged.length}`);
    });
    console.log(`  PASS: candidate_sha256=${actualCandidateDigest}`);
    console.log(`  PASS: rollback_sha256=${actualRollbackDigest}`);
    console.log("\nOK: release-rollback-smoke.test.js passed");
  } finally {
    chmodTreeWritable(tempRoot);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

const candidateTarball = process.env.WORKFLOW_BUNDLE_CANDIDATE_TARBALL;
if (candidateTarball) {
  const rollbackTarball = process.env.WORKFLOW_BUNDLE_ROLLBACK_TARBALL || "";
  runExactRollback(
    candidateTarball,
    process.env.WORKFLOW_BUNDLE_CANDIDATE_SHA256 || "",
    rollbackTarball,
    process.env.WORKFLOW_BUNDLE_ROLLBACK_SHA256 || ""
  );
} else {
  runSourcePreflight();
}
