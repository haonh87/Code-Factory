const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { validateWorkflowSdd } = require('../scripts/validate-workflow-sdd');
const { validateWorkflowChange } = require('../scripts/validate-workflow-change');
const { REQUIRED_CHANGE_PACKAGE_FILES } = require('../scripts/workflow-change-definitions');

const card = `---
spec_type: SPEC_CARD
spec_status: draft
spec_version: "1.0"
---
## Requirements
\`\`\`yaml
requirements:
  - id: REQ-001
    provenance: BASELINE
    description: Synthetic requirement
\`\`\`
## Acceptance Criteria
\`\`\`yaml
acceptance_criteria:
  - id: AC-001
    requirement: REQ-001
    description: Synthetic criterion
\`\`\`
## Spec Freeze
\`\`\`yaml
status: draft
authority: ba
\`\`\`
`;
function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
function snapshot(dir) {
  const result = {};
  function visit(current) {
    for (const name of fs.readdirSync(current).sort()) {
      const file = path.join(current, name), key = path.relative(dir, file), stat = fs.lstatSync(file);
      if (stat.isSymbolicLink()) result[key] = ['link', fs.readlinkSync(file)];
      else if (stat.isDirectory()) { result[key] = ['dir']; visit(file); }
      else if (stat.isFile()) result[key] = ['file', fs.readFileSync(file).toString('base64')];
      else result[key] = ['special', stat.mode];
    }
  }
  visit(dir); return result;
}
function fixture(t, surface, kind) {
  const isChange = surface.startsWith('delta');
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sec006-')));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'project'), outside = path.join(temp, 'project-extra');
  const spec = surface === 'card' ? card : `---\nspec_type: ${surface.toUpperCase()}\nspec_status: draft\n---\nBRD-001 SRS-FR-001\n`;
  write(path.join(root, 'spec.md'), spec); write(path.join(outside, 'secret.md'), spec);
  write(path.join(temp, 'parent.md'), spec);
  write(path.join(root, 'brd.md'), '---\nspec_type: BRD\nspec_status: draft\n---\nBRD-001\n');
  write(path.join(root, 'srs.md'), '---\nspec_type: SRS\nspec_status: draft\n---\nSRS-FR-001\n');
  let ref = 'spec.md', denied = false, deniedTarget = '', projectRoot = root;
  if (kind === 'sibling-relative') { ref = '../project-extra/secret.md'; denied = true; deniedTarget = path.join(outside, 'secret.md'); }
  if (kind === 'sibling-absolute') { ref = path.join(outside, 'secret.md'); denied = true; deniedTarget = ref; }
  if (kind === 'parent') { ref = '../parent.md'; denied = true; deniedTarget = path.join(temp, 'parent.md'); }
  if (kind === 'parent-absolute') { ref = path.join(temp, 'parent.md'); denied = true; deniedTarget = ref; }
  if (kind === 'external-file-link') { fs.symlinkSync(path.join(outside, 'secret.md'), path.join(root, 'link.md'), 'file'); ref = 'link.md'; denied = true; deniedTarget = path.join(outside, 'secret.md'); }
  if (kind === 'external-directory-link') { fs.symlinkSync(outside, path.join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir'); ref = 'link/secret.md'; denied = true; deniedTarget = path.join(outside, 'secret.md'); }
  if (kind === 'internal-link') { fs.symlinkSync(path.join(root, 'spec.md'), path.join(root, 'link.md'), 'file'); ref = 'link.md'; }
  if (kind === 'internal-directory-link') {
    write(path.join(root, 'nested', 'spec.md'), spec);
    fs.symlinkSync(path.join(root, 'nested'), path.join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir');
    ref = 'link/spec.md';
  }
  if (kind === 'external-alias-inward') {
    const alias = path.join(temp, 'outside-alias');
    fs.symlinkSync(root, alias, process.platform === 'win32' ? 'junction' : 'dir');
    ref = path.join(alias, 'spec.md'); denied = true; deniedTarget = path.join(root, 'spec.md');
  }
  if (kind === 'symlink-loop') {
    fs.symlinkSync('loop.md', path.join(root, 'loop.md'), 'file');
    ref = 'loop.md'; denied = true;
  }
  if (kind === 'missing') { ref = 'missing.md'; denied = true; }
  if (kind === 'dangling') { fs.symlinkSync(path.join(temp, 'absent.md'), path.join(root, 'link.md'), 'file'); ref = 'link.md'; denied = true; }
  if (kind === 'directory') { fs.mkdirSync(path.join(root, 'directory')); ref = 'directory'; denied = true; deniedTarget = path.join(root, 'directory'); }
  if (kind === 'fifo') {
    ref = 'pipe'; denied = true; deniedTarget = path.join(root, ref);
    const made = spawnSync('mkfifo', [deniedTarget], { encoding: 'utf8' });
    assert.equal(made.status, 0, made.error?.message || made.stderr);
  }
  if (kind === 'nul') { ref = 'bad\0ref'; denied = true; }
  if (kind === 'absolute') ref = path.join(root, 'spec.md');
  if (kind === 'dot-segments') ref = 'nested/../spec.md';
  if (kind === 'dot-prefixed-name') { ref = '..spec.md'; write(path.join(root, ref), spec); }
  if (kind === 'relative-root') projectRoot = path.relative(process.cwd(), root);
  if (['root-alias', 'root-alias-physical-ref', 'root-alias-absolute-ref'].includes(kind)) {
    projectRoot = path.join(temp, 'root-alias');
    fs.symlinkSync(root, projectRoot, process.platform === 'win32' ? 'junction' : 'dir');
    if (kind === 'root-alias-physical-ref') ref = path.join(root, 'spec.md');
    if (kind === 'root-alias-absolute-ref') ref = path.join(projectRoot, 'spec.md');
  }
  const workflowRoot = path.join(root, 'work-items', 'probe');
  let fields;
  if (surface === 'delta-compact') {
    write(path.join(root, 'changes', 'CR-001', 'request.md'), '---\ncr_id: CR-001\ncr_profile: compact\ncr_status: DRAFT\ndecision_owner: agent\napproval_status: PENDING_REVIEW\nreview_required: true\nlinked_work_items: []\n---\n');
    fields = `cr_id: CR-001\ncr_status: DRAFT\nspec_delta_refs:\n  - '${ref}'`;
  } else if (isChange) {
    for (const file of REQUIRED_CHANGE_PACKAGE_FILES) write(path.join(root, 'changes', 'CHANGE-001', file), '---\nchange_id: CHANGE-001\nchange_status: draft\ndecision_owner: agent\napproval_status: PENDING_REVIEW\nreview_required: true\nlinked_work_items: []\n---\n');
    fields = `change_id: CHANGE-001\nchange_status: draft\narchive_status: not_ready\nspec_delta_refs:\n  - '${ref}'`;
  } else {
    fields = `sdd_mode: ${surface === 'card' ? 'light' : 'strict'}\nspec_status: draft\nspec_refs:\n`;
    fields += surface === 'card' ? `  card: '${ref}'` : `  brd: '${surface === 'brd' ? ref : 'brd.md'}'\n  srs: '${surface === 'srs' ? ref : 'srs.md'}'`;
  }
  write(path.join(workflowRoot, 'probe.s01.restate.md'), `---\nartifact_family: workflow-step\nartifact_role: primary\n${fields}\n---\n`);
  return { temp, projectRoot, workflowRoot, denied, deniedTarget, isChange };
}

for (const surface of ['card', 'brd', 'srs', 'delta', 'delta-compact']) {
  for (const kind of ['valid', 'sibling-relative', 'sibling-absolute', 'parent', 'parent-absolute', 'external-file-link', 'external-directory-link', 'internal-link', 'internal-directory-link', 'external-alias-inward', 'symlink-loop', 'missing', 'dangling', 'directory', 'fifo', 'nul', 'absolute', 'dot-segments', 'dot-prefixed-name', 'relative-root', 'root-alias', 'root-alias-physical-ref', 'root-alias-absolute-ref']) {
    test(`${surface}: ${kind}`, (t) => {
      if (kind === 'fifo' && process.platform === 'win32') {
        t.skip('POSIX FIFO fixture; native Windows special-file coverage is separate');
        return;
      }
      const f = fixture(t, surface, kind), before = snapshot(f.temp);
      const read = fs.readFileSync, writes = {}, forbidden = ['writeFileSync', 'appendFileSync', 'renameSync', 'unlinkSync', 'rmSync', 'mkdirSync'];
      let deniedReads = 0, result, thrown;
      fs.readFileSync = function(file, ...args) {
        if (f.deniedTarget && typeof file === 'string') {
          let resolved; try { resolved = fs.realpathSync(file); } catch {}
          if (resolved === fs.realpathSync(f.deniedTarget)) deniedReads++;
        }
        return read.call(this, file, ...args);
      };
      for (const name of forbidden) { writes[name] = fs[name]; fs[name] = () => { throw new Error(`Validator attempted ${name}`); }; }
      try { result = (f.isChange ? validateWorkflowChange : validateWorkflowSdd)(f); }
      catch (error) { thrown = error; }
      finally { fs.readFileSync = read; Object.assign(fs, writes); }
      assert.deepEqual(snapshot(f.temp), before, 'validator must not change fixture tree');
      assert.equal(deniedReads, 0, 'denied target content was read');
      assert.ifError(thrown);
      assert.equal(result.validatedCount, 1, 'fixture must exercise the reference validator');
      assert.equal(result.ok, !f.denied, JSON.stringify(result.errors));
      if (f.denied) assert.match(result.errors.join('\n'), f.isChange ? /spec_delta_ref/ : /spec_refs|referenced spec/);
      if (kind === 'missing') assert.match(result.errors.join('\n'), f.isChange ? /Missing spec_delta_ref/ : /Missing referenced spec/);
    });
  }
}

for (const surface of ['card', 'brd', 'srs', 'delta', 'delta-compact']) {
  test(`${surface}: metadata failure is structured`, (t) => {
    const f = fixture(t, surface, 'valid'), realpath = fs.realpathSync;
    fs.realpathSync = function(file, ...args) {
      if (file === path.join(f.projectRoot, 'spec.md')) {
        throw Object.assign(new Error('synthetic private metadata diagnostic'), { code: 'EACCES' });
      }
      return realpath.call(this, file, ...args);
    };
    let result;
    try { result = (f.isChange ? validateWorkflowChange : validateWorkflowSdd)(f); }
    finally { fs.realpathSync = realpath; }
    assert.equal(result.ok, false);
    assert.doesNotMatch(result.errors.join('\n'), /synthetic private/);
  });
}

test('helper fails closed on malformed roots and references', () => {
  const { resolveContainedReferenceFile } = require('../scripts/workflow-reference-path');
  for (const root of [null, undefined, '', 7, 'bad\0root']) {
    assert.deepEqual(resolveContainedReferenceFile(root, 'spec.md'), { ok: false, reason: 'invalid' });
  }
  for (const ref of [null, undefined, '', 7, 'bad\0ref']) {
    assert.deepEqual(resolveContainedReferenceFile(process.cwd(), ref), { ok: false, reason: 'invalid' });
  }
});
