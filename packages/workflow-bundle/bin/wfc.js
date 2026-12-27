#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const packageRoot = path.resolve(__dirname, "..");
const packageJson = require(path.join(packageRoot, "package.json"));
const configFileName = "workflow-bundle.config.json";
const legacyConfigFileName = "workflow-contracts.config.json";

const commandTable = {
  lint: { script: "workflow-lint.js", discoverConfig: false },
  validate: {
    script: "validate-workflow.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  naming: {
    script: "validate-workflow-artifact-names.js",
    useWorkflowRoot: true
  },
  governance: {
    script: "validate-workflow-governance.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  sdd: {
    script: "validate-workflow-sdd.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  change: {
    script: "validate-workflow-change.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  exec: {
    script: "validate-workflow-execution.js",
    useWorkflowRoot: true
  },
  plan: {
    script: "validate-workflow-planning.js",
    useWorkflowRoot: true
  },
  protocol: {
    script: "validate-work-item-protocol.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  fixtures: {
    script: "run-workflow-governance-fixtures.js",
    cwd: packageRoot
  },
  init: {
    script: "init-workflow-bundle.js"
  },
  smoke: {
    script: "run-workflow-authoring-smoke.js",
    cwd: packageRoot
  },
  "bundle-smoke": {
    script: "run-workflow-bundle-smoke.js",
    cwd: packageRoot
  },
  install: {
    script: "workflow-bundle-cli.js",
    injectArgs: ["install"]
  },
  update: {
    script: "workflow-bundle-cli.js",
    injectArgs: ["update"]
  },
  status: {
    script: "workflow-bundle-cli.js",
    injectArgs: ["status"]
  },
  repair: {
    script: "workflow-repair.js",
    discoverConfig: false
  },
  doctor: {
    script: "workflow-doctor.js",
    discoverConfig: false
  },
  skills: {
    script: "workflow-bundle-cli.js",
    injectArgs: ["skills"]
  },
  materialize: {
    script: "materialize-work-item.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  "change-item": {
    script: "change-item.js",
    useProjectRoot: true
  },
  "work-item": {
    script: "work-item-protocol.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  gate: {
    script: "workflow-gate-review.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  capability: {
    script: "workflow-capability-control.js",
    useProjectRoot: true,
    useWorkflowRoot: true
  },
  telemetry: {
    script: "workflow-telemetry.js",
    useProjectRoot: true
  },
  scaffold: {
    script: "scaffold-workflow.js",
    useProjectRoot: true,
    useWorkflowRoot: true,
    scaffoldWorkflow: true
  },
  "scaffold-step": {
    script: "scaffold-workflow.js",
    injectArgs: ["--single-step"],
    useProjectRoot: true,
    useWorkflowRoot: true,
    scaffoldWorkflow: true
  },
  "scaffold-change": {
    script: "scaffold-change-package.js",
    useProjectRoot: true,
    scaffoldChange: true
  },
  "version-bump": {
    script: "bump-version.js"
  },
  "cr-aggregate": {
    script: "cr-aggregate-reconcile.js",
    useProjectRoot: true
  }
};

const aliasTable = {
  check: "validate",
  execution: "exec",
  planning: "plan",
  workflow: "scaffold",
  step: "scaffold-step"
};

function findConfigFile(startDir, rootOnly = false) {
  let currentDir = path.resolve(startDir);

  while (true) {
    const bundleCandidate = path.join(currentDir, configFileName);
    if (fs.existsSync(bundleCandidate)) {
      return bundleCandidate;
    }

    const legacyCandidate = path.join(currentDir, legacyConfigFileName);
    if (fs.existsSync(legacyCandidate)) {
      return legacyCandidate;
    }

    if (rootOnly) {
      return null;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return null;
    }

    currentDir = parentDir;
  }
}

function loadConfig(args) {
  const explicitRoot = getLastOptionValue(args, "project-root");
  if (explicitRoot !== null && (typeof explicitRoot !== "string" || !explicitRoot.trim())) {
    console.error("ERROR: --project-root requires a path.");
    process.exit(1);
  }
  // Explicit project identity bounds discovery itself, not just forwarded defaults.
  const searchRoot = explicitRoot === null ? process.cwd() : path.resolve(process.cwd(), explicitRoot);
  const configPath = findConfigFile(searchRoot, explicitRoot !== null);
  const baseDir = configPath ? path.dirname(configPath) : searchRoot;

  if (!configPath) {
    return { baseDir, configPath: "", values: {} };
  }

  try {
    const raw = fs.readFileSync(configPath, "utf8");
    const values = JSON.parse(raw);

    if (!values || typeof values !== "object" || Array.isArray(values)) {
      throw new Error("Config root must be a JSON object.");
    }

    const resolvedProjectRoot = resolveConfigPath(baseDir, values.projectRoot, ".");
    const expectedBundlePath = path.join(resolvedProjectRoot, configFileName);
    const expectedLegacyPath = path.join(resolvedProjectRoot, legacyConfigFileName);
    const resolvedConfigPath = path.resolve(configPath);

    if (resolvedConfigPath !== expectedBundlePath && resolvedConfigPath !== expectedLegacyPath) {
      throw new Error(
        `Workflow bundle config must live at the declared project root. ` +
          `Expected '${expectedBundlePath}' or '${expectedLegacyPath}', got '${resolvedConfigPath}'.`
      );
    }

    return { baseDir, configPath: resolvedConfigPath, values };
  } catch (error) {
    console.error(`ERROR: failed to read ${configPath}: ${error.message}`);
    process.exit(1);
  }
}

function hasOption(args, optionName) {
  return args.includes(`--${optionName}`);
}

function getLastOptionValue(args, optionName) {
  const flag = `--${optionName}`;
  let value = null;

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] !== flag) {
      continue;
    }

    const next = args[index + 1];
    if (!next || next.startsWith("--")) {
      value = true;
      continue;
    }

    value = next;
    index += 1;
  }

  return value;
}

function resolveConfigPath(baseDir, rawValue, fallbackValue) {
  const value = rawValue || fallbackValue;
  return path.resolve(baseDir, value);
}

function applyDefaultArgs(command, forwardedArgs, config) {
  const args = [...(command.injectArgs || []), ...forwardedArgs];
  const explicitProjectRoot = getLastOptionValue(args, "project-root");
  const explicitWorkflowRoot = getLastOptionValue(args, "workflow-root");
  const projectRoot =
    typeof explicitProjectRoot === "string" && explicitProjectRoot.length > 0
      ? path.resolve(process.cwd(), explicitProjectRoot)
      : resolveConfigPath(config.baseDir, config.values.projectRoot, ".");
  const workflowRootBase =
    typeof explicitProjectRoot === "string" &&
    explicitProjectRoot.length > 0 &&
    (explicitWorkflowRoot == null || explicitWorkflowRoot === true)
      ? path.join(projectRoot, "work-items")
      : resolveConfigPath(config.baseDir, config.values.workflowRoot, path.join(projectRoot, "work-items"));

  if (command.useProjectRoot && !hasOption(args, "project-root")) {
    args.push("--project-root", projectRoot);
  }

  if (command.useWorkflowRoot && !hasOption(args, "workflow-root")) {
    if (command.scaffoldWorkflow) {
      const workItem = getLastOptionValue(args, "work-item");
      if (typeof workItem === "string" && workItem.length > 0) {
        args.push("--workflow-root", path.join(workflowRootBase, workItem));
      }
    } else {
      args.push("--workflow-root", workflowRootBase);
    }
  }

  if (command.scaffoldChange && !hasOption(args, "change-root")) {
    const changeId = getLastOptionValue(args, "change-id");
    if (typeof changeId === "string" && changeId.length > 0) {
      args.push("--change-root", path.join(projectRoot, "changes", changeId));
    }
  }

  return args;
}

function printHelp() {
  console.log(
    [
      `wfc v${packageJson.version}`,
      "",
      "Workflow bundle CLI",
      "",
      "Usage:",
      "  wfc [validate] [--workflow-root <path>] [--project-root <path>]",
      "  wfc <command> [args]",
      "",
      "Commands:",
      "  validate        Validate workflow naming + governance",
      "  lint            Check identifier language in Git changes or manage an opt-in pre-commit hook",
      "  naming          Validate workflow artifact naming",
      "  governance      Validate workflow governance",
      "  sdd             Validate SDD workflow bundle contracts",
      "  change          Validate change-layer contracts",
      "  exec            Validate execution-layer contracts",
      "  plan            Validate planning-track contracts",
      "  protocol        Validate work-item protocol + approval gate",
      "  fixtures        Run package governance fixtures",
      "  init            Create minimal workflow-bundle baseline in a repo",
      "  smoke           Run scaffold -> validate smoke suite",
      "  bundle-smoke    Run install/update workflow bundle smoke suite",
      "  install         Install the published workflow bundle into Codex or Claude Code home/project",
      "  update          Update installed workflow bundle from current package bundle",
      "  status          Show installed workflow bundle status",
      "  backup          Snapshot registered installations before a change",
      "  rollback        Restore a recorded backup by ID or latest write after checking for edits",
      "  recovery        Inspect or resume interrupted writes",
      "  repair          Restore a missing project helper from this verified package",
      "  doctor          Inspect local versions, Node, managed files and Claude hooks (read-only)",
      "  skills          List/add/remove managed workflow skills",
      "  materialize     Propose or scaffold a work item from a raw request",
      "  change-item     Manage human approval for change packages",
      "  cr-aggregate    Reconcile CR aggregate coverage + atomic ACCEPTED spec bump",
      "  work-item       Manage work-item approval and protocol lifecycle",
      "  gate            Manage trusted human approval receipts for workflow gates",
      "  capability      Sync or inspect capability-control write guards",
      "  telemetry       Purge opt-in, local-only adaptive telemetry",
      "  scaffold        Scaffold workflow notes",
      "  scaffold-step   Scaffold a single workflow step",
      "  scaffold-change Scaffold a change package",
      "  version         Print version",
      "  version bump    Bump bundle version across all files",
      "  help            Show this help",
      "",
      "Public v2.13.0 Flow:",
      "  1. wfc install --mode codex --scope global",
      "  2. wfc init",
      "  3. choose one:",
      "     - manual: wfc scaffold --work-item <work-item-slug>",
      "     - agentic: wfc materialize --request \"<raw-request>\" --auto-scaffold",
      "  4. if agentic flow created a change package: wfc change-item approve --change-id <CHANGE-ID> --reviewed-by <role>",
      "  5. wfc work-item list",
      "  6. wfc work-item status --work-item <work-item-slug>",
      "  7. if the work item came from agentic flow: wfc work-item approve --work-item <work-item-slug> --reviewed-by <role>",
      "  7b. record the human review in the gate host note: fill gate_reviews.<gate>_reviewed_by AND _reviewed_at",
      "  7c. finalize the gate host note BEFORE sealing: set status to non-draft, and spec_status to approved|frozen for the spec gate",
      "      a receipt is bound to the note's content hash, so finalizing after sealing leaves every receipt stale;",
      "      sealing an unfinalized note is refused, and the refusal restates this order",
      "  8. seal required human gates: wfc gate approve --work-item <work-item-slug> --gate <spec|dor|approach|task_plan> --reviewed-by <role>",
      "  8b. seal applicable authoring gates in one journaled batch: wfc gate approve-ready-bundle --work-item <work-item-slug> (reviewers read from gate_reviews)",
      "      use reject-ready-bundle to record an atomic rejection and return the item to readiness rework",
      "  9. if the work item came from agentic flow: wfc work-item activate --work-item <work-item-slug> --step s07 --write-root <path>",
      "  9b. finalize the s07 implementation note BEFORE verifying: set its status to non-draft, or record its review",
      "      wfc work-item verify applies the same finalization requirement as activate, at a different transition;",
      "      an unfinalized s07 note is refused with 's07 implementation note must be reviewed or finalized before verification'",
      "  9c. wfc work-item verify --work-item <work-item-slug>",
      "  9d. seal applicable terminal gates in one journaled batch: wfc gate approve-closeout-bundle --work-item <work-item-slug>",
      "      maintenance may require only DoD; configured UAT, Release and Business Acceptance authority is preserved",
      " 10. wfc",
      " 11. wfc sdd | wfc change | wfc plan",
      " 12. if the work item uses execution metadata/artifacts: wfc exec",
      " 13. if the work item uses protocol approval flow: wfc protocol",
      " 14. inspect capability guard if needed: wfc capability status",
      "",
      "Approval Rule:",
      "  - approve commands stay on CLI, but must be run by a human in an interactive TTY",
      "  - normal mode rejects --approval-passphrase and WORKFLOW_BUNDLE_APPROVAL_PASSPHRASE",
      "  - non-interactive approval is reserved for smoke/test fixtures only",
      "",
      "Telemetry Privacy:",
      "  - telemetry is disabled by default and requires explicit opt-in (--telemetry true or CF_TELEMETRY=on)",
      "  - events are local-only, allowlisted, pseudonymous, and have no remote exporter",
      "  - raw events expire after 30 days; aggregate events expire after 90 days",
      "  - purge expired local data: wfc telemetry purge [--telemetry-out <local-dir>]",
      "",
      "Bundle Management:",
      "  - wfc install --mode codex|claude --scope global|project|both",
      "  - wfc update --mode codex|claude",
      "  - wfc status --mode codex|claude",
      "  - wfc doctor|status --all [--mode codex|claude] [--json]",
      "  - wfc update|repair --all [--mode codex|claude] [--dry-run] [--json]",
      "  - wfc backup [--mode codex|claude] [--dry-run] [--json]",
      "  - wfc backup list|verify [--id ID] [--json]",
      "  - wfc backup prune --keep N [--days D] [--max-mb M] [--apply]",
      "  - wfc rollback (--id ID | --latest) [--dry-run] [--json]",
      "  - wfc recovery status|resume [--id ID] [--dry-run] [--json]",
      "  - wfc repair --mode codex|claude --project-root PATH [--dry-run]",
      "  - wfc doctor [--mode codex|claude] [--project-root PATH] [--runtime-home PATH] [--json]",
      "  - wfc skills list|add|remove --mode codex|claude",
      "",
      "Bundle CLI Recommended Usage:",
      "  - interactive terminal:",
      "    - install: run 'wfc install'; CLI prompts for mode and scope",
      "    - update/status/skills: may omit --mode; CLI prompts for mode",
      "  - automation/CI/scripts:",
      "    - always pass --mode explicitly",
      "    - for install, also pass --scope explicitly",
      "",
      `Config: optional ${configFileName} at the project root; CLI discovers that root by searching upward from cwd.`,
      `Legacy config still accepted: ${legacyConfigFileName}.`,
      "Defaults: projectRoot='.' and workflowRoot='work-items'.",
      "Requirements: Node >= 18, npm >= 9, writable ~/.codex or ~/.claude for install/update/skills."
    ].join("\n")
  );
}

function resolveCommand(input) {
  if (!input || input.startsWith("--")) {
    return {
      name: "validate",
      args: input ? process.argv.slice(2) : []
    };
  }

  if (input === "help" || input === "--help" || input === "-h") {
    return { name: "help", args: [] };
  }

  if (input === "version" || input === "--version" || input === "-v") {
    const subCommand = process.argv[3];
    if (subCommand === "bump") {
      return { name: "version-bump", args: process.argv.slice(4) };
    }
    return { name: "version", args: [] };
  }

  const normalized = aliasTable[input] || input;
  return {
    name: normalized,
    args: process.argv.slice(3)
  };
}

function run() {
  const resolved = resolveCommand(process.argv[2]);

  if (resolved.name === "help") {
    printHelp();
    return;
  }

  if (resolved.name === "version") {
    console.log(packageJson.version);
    return;
  }

  // Route bulk operations before config discovery and interactive mode selection.
  const bulk = ["backup", "rollback", "recovery"].includes(resolved.name) ||
    (["status", "doctor", "update", "repair"].includes(resolved.name) &&
      resolved.args.some(a => /^--all(?:=|$)/.test(a) ||
        (resolved.name === "update" && /^--dry-run(?:=|$)/.test(a))));
  if (bulk) {
    require("../scripts/workflow-central").main(resolved.name, resolved.args);
    return;
  }
  const command = commandTable[resolved.name];
  if (!command) {
    console.error(`ERROR: unknown command '${process.argv[2]}'. Use 'wfc help' for usage.`);
    process.exit(1);
  }

  // Diagnostics must work even when project configuration cannot be parsed.
  const scriptArgs = command.discoverConfig === false
    ? resolved.args
    : applyDefaultArgs(command, resolved.args, loadConfig(resolved.args));
  const scriptPath = path.join(packageRoot, "scripts", command.script);

  try {
    execFileSync(process.execPath, [scriptPath, ...scriptArgs], {
      cwd: command.cwd || process.cwd(),
      stdio: "inherit"
    });
  } catch (error) {
    if (typeof error.status === "number") {
      process.exit(error.status);
    }

    console.error(`ERROR: failed to run ${path.basename(scriptPath)}: ${error.message}`);
    process.exit(1);
  }
}

run();
