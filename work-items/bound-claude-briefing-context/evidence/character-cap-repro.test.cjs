const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const child = path.resolve(__dirname, '../../..');
const {render} = require(path.join(child, 'packages/workflow-bundle/scripts/workflow-session-context.js'));

test('Claude additionalContext stays within 10000 characters with many canonical source references', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-m10-character-cap-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  fs.mkdirSync(path.join(root, 'project-context'));
  fs.writeFileSync(path.join(root, 'project-context/project-context.md'), '# Project\nPurpose: synthetic character-cap regression.\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Synthetic fixture\n');
  const active = path.join(root, 'work-items/repair');
  fs.mkdirSync(active, {recursive: true});
  fs.writeFileSync(path.join(active, 'repair.work-item-report.json'), JSON.stringify({work_item_slug:'repair', protocol_status:'ACTIVE', current_step:'s07', approval_status:'APPROVED', blockers:['Do not proceed before QC'], required_actions:['Run focused regression']}));
  fs.writeFileSync(path.join(active, 'repair.s07.implementation.md'), '# Work\n## Session Handoff\nPreserve decision D17 and canonical source.\n');
  for (let i=0; i<60; i++) {
    const slug='closed-'+String(i).padStart(3,'0');
    const dir=path.join(root,'work-items',slug); fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir,slug+'.work-item-report.json'),JSON.stringify({work_item_slug:slug,protocol_status:'DONE',current_step:'s08'}));
  }
  const out=render({projectRoot:root,workItem:'repair',hook:true}).out;
  const context=JSON.stringify(out);
  const envelope=JSON.stringify({hookSpecificOutput:{hookEventName:'SessionStart',additionalContext:context}});
  const found={context,out,bytes:Buffer.byteLength(envelope),reports:60};
  assert.ok(found.bytes<=16384, 'Existing outer byte budget must still pass');
  const selected=found.out.work_items.find(x=>x.slug==='repair');
  assert.ok(selected);
  assert.equal(selected.current_step,'s07');
  console.log(JSON.stringify({context_chars:found.context.length,envelope_bytes:found.bytes,terminal_reports:found.reports,truncated:found.out.truncated}));
  assert.ok(found.context.length<=10000, 'Character budget violation: valid JSON exceeds the Claude additionalContext cap');
});

