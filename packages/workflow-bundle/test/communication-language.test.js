const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { syncGlobalPolicy, syncProjectPolicy } = require("../scripts/workflow-bundle-utils");

const root = path.resolve(__dirname, "../../..");
const packageRoot = path.join(root, "packages/workflow-bundle");
const policyPath = path.join(root, "policies/codex/AGENTS.global.md");
const read = (file) => new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(file));
const policy = read(policyPath);

test("conversation language covers chat surfaces separately from English artifacts", () => {
  const section = policy.split("## Language And Encoding Policy\n")[1]?.split("\n## ")[0];
  assert.ok(section, "canonical policy must define communication language");
  assert.match(section, /communicat[^\n]*Vietnamese \(with diacritics\)/i);
  assert.match(section, /unless the user explicitly requests another language/i);
  for (const surface of ["questions", "explanations", "progress updates", "final responses", "permission"]) {
    assert.ok(section.includes(surface), `language rule must cover ${surface}`);
  }
  assert.match(section, /documentation and handoff reports to English/i);
  assert.match(section, /source material[^\n]*does not change/i);
  assert.match(section, /code, commands, identifiers and quotations/i);
});

test("identifier language is enforced in implementation and review", () => {
  const naming = policy.split("## Hard Rule: Code Identifier Language\n")[1]?.split("\n## ")[0];
  assert.ok(naming, "missing identifier policy");
  assert.match(naming, /English.*new or renamed identifiers/i);
  assert.match(naming, /never use unaccented Vietnamese/i);
  for (const term of ["variables", "environment variables", "functions", "mixed", "external contracts", "blocking"]) {
    assert.ok(naming.includes(term), "missing identifier rule for " + term);
  }
  for (const skill of ["implementation", "review-discipline", "code-scan-review"]) {
    const dir = path.join(root, "skills/delivery", skill);
    assert.match(read(path.join(dir, "SKILL.md")), /unaccented Vietnamese/i, skill);
    assert.match(read(path.join(dir, "SKILL.vi.md")), /tiếng Việt không dấu/, skill);
  }
});

test("canonical skills do not restore the old English conversation default", () => {
  const files = [policyPath, path.join(root, "skills/orchestration/codex-workflow-chain/references/workflow-chain.md")];
  function collect(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) collect(file);
      else if (entry.isFile() && entry.name === "SKILL.md") files.push(file);
    }
  }
  collect(path.join(root, "skills"));
  for (const file of files) {
    assert.doesNotMatch(read(file), /(?:Default to[^\n]*(?:communicating|communication)[^\n]*English|Communication with users:\s*English|Write in English by default)/i,
      `${path.relative(root, file)} must not set English as the conversation default`);
  }
});

test("Vietnamese backbone keeps saved-document language aligned with the policy", () => {
  const vi = read(path.join(root, "skills/orchestration/codex-workflow-chain/SKILL.vi.md"));
  const section = vi.split("## Quy Tắc Ngôn Ngữ Và Mã Hóa\n")[1]?.split("\n## ")[0];
  assert.match(section, /trao đổi[^\n]*tiếng Việt có dấu/);
  assert.match(section, /tài liệu và báo cáo[^\n]*tiếng Anh/);
  assert.match(section, /người dùng yêu cầu khác/);
});

for (const mode of ["codex", "claude"]) {
  for (const scope of ["global", "project"]) {
    test(`${mode}/${scope} installs Vietnamese instructions and preserves user preferences on update`, (t) => {
      const temp = fs.mkdtempSync(path.join(os.tmpdir(), "wfc-language-"));
      t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
      const manifest = JSON.parse(read(path.join(packageRoot, "workflow-bundle.manifest.json")));
      const config = manifest[mode];
      const runtimePolicy = path.join(packageRoot, config.globalAgentsSource);
      assert.equal(read(runtimePolicy), policy, `${mode} packaged policy must match canonical source`);
      const target = path.join(temp, "target");
      fs.mkdirSync(target);
      const entry = path.join(target, config.projectAgentsFileName);
      const preference = "# User preference\nTrao đổi bằng tiếng Việt có dấu; giữ nguyên tên kỹ thuật.\n\n";
      fs.writeFileSync(entry, preference);
      const install = (source) => scope === "global"
        ? syncGlobalPolicy({ globalAgentsSource: source, globalAgentsDest: path.join(target, config.globalAgentsFileName) })
        : syncProjectPolicy({ globalAgentsSource: source, projectRoot: target, projectAgentsFileName: config.projectAgentsFileName });
      const managedDir = scope === "global" ? "code-factory" : `.${mode}/code-factory`;
      const managedPolicy = path.join(target, managedDir, "policy.md");
      install(runtimePolicy);
      const installed = read(entry);
      assert.ok(installed.startsWith(preference));
      assert.match(installed, /Default to Vietnamese \(with diacritics\) for user communication/);
      assert.match(installed, /unless the user explicitly requests another language/);
      assert.ok(installed.includes(`${managedDir}/policy.md`));
      assert.match(installed, /English.*identifiers.*environment variables.*functions/i);
      assert.match(installed, /never use unaccented Vietnamese/i);
      assert.equal(read(managedPolicy), policy);

      // Exercise an actual policy update plus a user edit outside the managed block.
      const userEdit = "\nGhi chú riêng: giải thích ngắn gọn.\n";
      fs.appendFileSync(entry, userEdit);
      const nextPolicy = `${policy}\n<!-- language test: updated policy -->\n`;
      const nextSource = path.join(temp, "updated-policy.md");
      fs.writeFileSync(nextSource, nextPolicy);
      install(nextSource);
      assert.equal(read(managedPolicy), nextPolicy);
      assert.equal(read(entry), installed + userEdit);
      install(nextSource);
      assert.equal(read(entry), installed + userEdit, "repeated update must preserve preferences exactly");
    });
  }
}
