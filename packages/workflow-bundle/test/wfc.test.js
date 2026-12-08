// Tests for the wfc CLI help surface.
//
// TD-02 / REQ-002 / AC-002: the published flow used to list "seal gates" immediately
// followed by "activate", with nothing in between - while activate additionally requires
// the host note to be finalized. Following the documented order therefore guaranteed a
// stale receipt. AC-002 requires the missing step to be documented, so it is pinned here
// rather than left as a claim in a note.
//
// Work item: approval-path-defects, task T4.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

let failures = 0;

function assert(condition, message) {
  if (!condition) {
    failures += 1;
    console.error(`  FAIL: ${message}`);
  } else {
    console.log(`  PASS: ${message}`);
  }
}

function helpText() {
  const wfc = path.join(__dirname, "..", "bin", "wfc.js");
  try {
    return execFileSync(process.execPath, [wfc, "help"], { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  } catch (e) {
    return `${e.stdout || ""}${e.stderr || ""}`;
  }
}

function testFinalizeStepIsDocumented() {
  console.log("\nAC-002: the flow documents finalizing the note before sealing");
  const text = helpText();

  assert(
    /finali[sz]e the gate host note/i.test(text),
    "the flow names a step for finalizing the gate host note"
  );
  assert(
    /spec_status/.test(text) && /status to non-draft/i.test(text),
    "the step names both fields that activate checks: status and spec_status"
  );
  assert(
    /content hash|stale/i.test(text),
    "the flow says why the order matters, not just what to do"
  );
}

function testFinalizeStepPrecedesSealing() {
  console.log("\nAC-002: the finalize step appears before the seal step, not after");
  const text = helpText();
  const finalizeAt = text.search(/finali[sz]e the gate host note/i);
  const sealAt = text.search(/seal required human gates/i);
  const activateAt = text.search(/work-item activate --work-item/);

  assert(finalizeAt >= 0 && sealAt >= 0 && activateAt >= 0, "all three flow steps are present");
  assert(
    finalizeAt >= 0 && sealAt >= 0 && finalizeAt < sealAt,
    `the finalize step comes before sealing (finalize@${finalizeAt}, seal@${sealAt})`
  );
  assert(
    sealAt >= 0 && activateAt >= 0 && sealAt < activateAt,
    "sealing still comes before activating"
  );
}

// D-C / REQ-003 / AC-003: approval-path-defects TD-02 documented the finalization
// requirement for the seal-then-activate call site as steps 7b/7c. `work-item verify`
// is a DIFFERENT call site with the same requirement, and it was left undocumented,
// so the operator meets "s07 implementation note must be reviewed or finalized before
// verification" as a surprise. Extends the pattern above rather than inventing one.
//
// Work item: worktree-and-closure-integrity, requirement REQ-003, task T4.
function testVerifyStageFinalizationIsDocumented() {
  console.log("\nAC-003: the flow documents the verify-stage finalization requirement");
  const text = helpText();
  const flowLines = text.split("\n").filter((line) => /^\s*\d+[a-z]?\./.test(line));
  const verifyLines = flowLines.filter((line) => /verify/i.test(line));

  assert(verifyLines.length > 0, "the documented flow includes a step for the verify transition");
  assert(
    verifyLines.some((line) => /s07/.test(line)),
    "the verify step names s07, so the operator knows WHICH note must be finalized"
  );
  assert(
    verifyLines.some((line) => /finali[sz]e|reviewed/i.test(line)),
    "the verify step names the finalize/reviewed requirement, not merely the word verify"
  );
}

function testVerifyStepFollowsActivate() {
  console.log("\nAC-003: the verify step sits after activate, matching the state machine");
  const text = helpText();
  const activateAt = text.search(/work-item activate --work-item/);
  const verifyAt = text.search(/work-item verify/);

  assert(verifyAt >= 0, "the flow names `wfc work-item verify`");
  assert(
    activateAt >= 0 && verifyAt >= 0 && activateAt < verifyAt,
    `activate is documented before verify (activate@${activateAt}, verify@${verifyAt})`
  );
}

function testApprovalRuleStillDocumented() {
  console.log("\nthe existing approval controls are still documented");
  const text = helpText();
  assert(/interactive TTY/i.test(text), "the TTY requirement is still stated");
  assert(
    /non-interactive approval is reserved/i.test(text),
    "the non-interactive restriction is still stated"
  );
}

function testTelemetryPrivacyAndPurgeAreDocumented() {
  console.log("\nCR-008 T7: telemetry help states opt-in, local retention and purge");
  const text = helpText();
  assert(/telemetry/i.test(text) && /opt-in/i.test(text), "help makes telemetry opt-in explicit");
  assert(/local-only/i.test(text), "help states that telemetry stays local-only");
  assert(/30\/90|30.*90/.test(text), "help states the raw/aggregate retention window");
  assert(/wfc telemetry purge/.test(text), "help exposes the purge command");
}

function testTelemetryPurgeRunsThroughWfc() {
  console.log("\nCR-008 T7: wfc telemetry purge reaches the retention implementation");
  const wfc = path.join(__dirname, "..", "bin", "wfc.js");
  const telemetryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "wfc-telemetry-purge-"));
  const expiredPath = path.join(telemetryRoot, "expired.json");
  try {
    fs.writeFileSync(
      expiredPath,
      `${JSON.stringify({ schema_version: 2, event_type: "materialize", retention_class: "raw", recorded_at: "2000-01-01T00:00:00.000Z" })}\n`,
      "utf8"
    );
    const output = execFileSync(
      process.execPath,
      [wfc, "telemetry", "purge", "--telemetry-out", telemetryRoot],
      { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }
    );
    assert(/deleted=1/.test(output), `purge reports one expired event deletion (got: ${output.trim()})`);
    assert(!fs.existsSync(expiredPath), "wfc purge removes the expired raw event");
  } catch (error) {
    assert(false, `wfc telemetry purge must succeed (got: ${String(error.stderr || error.message).trim()})`);
  } finally {
    fs.rmSync(telemetryRoot, { recursive: true, force: true });
  }
}

// A5 ENV-002: an explicit root must be selected before looking for configuration.
function testProjectRootConfigBoundary() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "wfc-config-boundary-")));
  const project = path.join(root, "project");
  const nested = path.join(project, "nested");
  const other = path.join(root, "other");
  const cli = path.join(__dirname, "..", "bin", "wfc.js");
  const legacy = "workflow-contracts.config.json";
  const current = "workflow-bundle.config.json";
  for (const dir of [nested, other, path.join(project, "work-items"), path.join(other, "work-items")]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  function run(cwd, args = [], preload = []) {
    try {
      return { status: 0, text: execFileSync(process.execPath, [...preload, cli, "naming", ...args],
        { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }) };
    } catch (error) {
      return { status: error.status, text: `${error.stdout || ""}${error.stderr || ""}` };
    }
  }
  function succeeds(result, label) {
    assert(result.status === 0 && /validated/.test(result.text), `${label}: ${result.text.trim()}`);
  }
  try {
    fs.writeFileSync(path.join(root, legacy), "malformed ancestor");
    succeeds(run(nested, ["--project-root", project]), "explicit root ignores malformed ancestor");
    succeeds(run(other, ["--project-root", "../project"]), "relative explicit root is resolved from cwd");
    fs.writeFileSync(path.join(other, current), "malformed unrelated cwd config");
    succeeds(run(other, ["--project-root", project]), "explicit root ignores unrelated cwd config");
    succeeds(run(other, ["--project-root", other, "--project-root", project]), "last root option wins before config discovery");

    // Deny even the existence probe, independently of OS permissions or test user privileges.
    const deny = path.join(root, "deny-ancestor.cjs");
    fs.writeFileSync(deny, `const fs=require('fs'), path=require('path');
const denied=${JSON.stringify([path.join(root, current), path.join(root, legacy)])};
const exists=fs.existsSync; fs.existsSync=function(p){
 if(denied.includes(path.resolve(String(p)))) { const e=new Error('denied ancestor config probe'); e.code='EPERM'; throw e; }
 return exists.apply(this,arguments);
};`);
    succeeds(run(nested, ["--project-root", project], ["--require", deny]), "explicit root never probes denied ancestor");
    const implicitDenied = run(nested, [], ["--require", deny]);
    assert(implicitDenied.status !== 0 && /denied ancestor config probe/.test(implicitDenied.text),
      "denied-parent fixture actually detects implicit ancestor discovery");

    fs.writeFileSync(path.join(project, legacy), "malformed local");
    const invalidLocal = run(other, ["--project-root", project]);
    assert(invalidLocal.status !== 0 && invalidLocal.text.includes(path.join(project, legacy)),
      "explicit root still rejects its own malformed config");
    fs.writeFileSync(path.join(project, current), '{"projectRoot":"."}');
    succeeds(run(other, ["--project-root", project]), "root-local current config takes precedence over malformed legacy");
    succeeds(run(nested), "implicit root discovers nearest local current config");
    fs.writeFileSync(path.join(project, current), '{"projectRoot":".."}');
    assert(/must live at the declared project root/.test(run(nested, ["--project-root", project]).text),
      "explicit root preserves local declared-root consistency checks");
    fs.rmSync(path.join(project, current));
    fs.writeFileSync(path.join(project, legacy), '{"projectRoot":".","workflowRoot":"custom-notes"}');
    fs.mkdirSync(path.join(project, "custom-notes"));
    const implicit = run(nested);
    succeeds(implicit, "implicit nearest legacy config remains supported");
    assert(implicit.text.includes(path.join(project, "custom-notes")), "implicit config workflowRoot still applies");
    succeeds(run(other, ["--project-root", project]), "explicit root reads local legacy config");
    for (const args of [["--project-root"], ["--project-root", ""], ["--project-root", project, "--project-root"]]) {
      const missing = run(project, args);
      assert(missing.status !== 0 && /--project-root requires a path/.test(missing.text),
        `missing root value is diagnosed before reading config: ${JSON.stringify(args)}`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

console.log("Running wfc CLI help tests...");
testFinalizeStepIsDocumented();
testFinalizeStepPrecedesSealing();
testVerifyStageFinalizationIsDocumented();
testVerifyStepFollowsActivate();
testApprovalRuleStillDocumented();
testTelemetryPrivacyAndPurgeAreDocumented();
testTelemetryPurgeRunsThroughWfc();
testProjectRootConfigBoundary();

if (failures > 0) {
  console.error(`\n${failures} assertion(s) failed in wfc.test.js`);
  process.exit(1);
}
console.log("\nAll wfc CLI help tests passed.");
