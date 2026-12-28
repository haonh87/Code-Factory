const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const frozenReleaseDigests = {
  "docs/releases/workflow-bundle-v2.13.0.md": "996e23dd276aaf2673602aa0008027de6b688ec56160714d4613483ef40f5104",
  "docs/releases/workflow-bundle-v2.12.3.md": "bda4368506102c8ee17a32c8b7a0daa057d4e5dbd6e862d0bbf0930dd8e0785e",
  "docs/releases/workflow-bundle-v2.12.2.md": "1ed7ef28e0162369acefd13322ac20d3b31f5358ff0a823df005393e25c052b3",
  "docs/releases/workflow-bundle-v2.12.1.md": "ba02776daf2d9a62cb20cdbe7eba150c35381e6350fd3287b7ae6e873e89e430",
  "docs/releases/workflow-bundle-v2.12.0.md": "40199aac4ab0981224432bb097201a092a81d5ab3fe4cc7adee92edfc2e7df70",
  "docs/releases/workflow-bundle-v2.11.4.md": "e00489776a8f2471dc9df5b8328a6c042506b1b3ca6e392aa4972b73a5591bb6",
  "docs/releases/workflow-bundle-v2.11.3.md": "98db133511a80bea0a6fc9e59290602b1dd56f0c5027218bf065849dec901db6",
  "docs/releases/workflow-bundle-v2.11.2.md": "c10ae30df67b8567788fcb69546065b55c7482d87dc60443ddcf4f0b834dfacf",
  "docs/releases/workflow-bundle-v2.11.1.md": "38fe6d3925f6bb516909104d5c71494ba1bcda8117810303c7e28d540142e67f",
  "docs/releases/workflow-bundle-v2.11.0.md": "a25547342ad4164c621efeb8ebfdf4c7ecf19f3faddf184fbad6745e0e5a3824",
  "docs/releases/workflow-bundle-v2.10.2.md": "463293b51f36ba7c7d44c88e2684610e5c4be2c4d2445547f23ceb438493d5da",
  "docs/releases/workflow-bundle-v2.10.1.md": "d691c574d12d8f133c8cf15864391d08fb59845bd94ce98533d47d2edadfd6b4",
  "docs/releases/workflow-bundle-v2.10.0.md": "c4241cf0e1d2d1d9c75422bbb1a0662cd6fdf7094ebd8a02b7a518fd9058fb9a",
  "docs/releases/workflow-bundle-v2.9.0.md": "278938de73365469e03003f5cc970a41954ece9f804b254e7f57ff1c04e5103b",
  "docs/releases/workflow-bundle-v2.8.0.md": "613910778e8574d5a21e9d6164016d3272a6914f6e45f46d175025408fd8c57d",
  "docs/releases/workflow-bundle-v2.7.0.md": "868646449c2ee8c8e53dcc9dbb31f4ca6a3ff2bac5456b6272541aad32da36ce",
  "docs/releases/workflow-bundle-v2.6.4.md": "32f2ba37279141ae0e8aae8ca7e53414481ae4d7bbd06adb5c133475f99843b4",
  "docs/releases/workflow-bundle-v2.6.3.md": "de44ac6adf73f775b4f1507c5bc2028aa6cf815a931c70c0386f87ff015349af",
  "docs/releases/workflow-bundle-v2.6.2.md": "761a67c18b894f398d2b4c17d0b80d6a9fc7ab1e7fff250494212d1a5bc67769",
  "docs/releases/workflow-bundle-v2.6.1.md": "e5fd05b23ce86184309429e5ad7228cb618c008da215ed96424aff0e59bd6d2d",
  "docs/releases/workflow-bundle-v2.6.0.md": "12e2e49d61d7145a71e12eaf6c2c82e7fcdc46d349ce16716daa9b858dc45151",
  "docs/releases/workflow-bundle-v2.5.0.md": "ff383e19db45d43888627c46a332aba85f24aca45eb3edb6e4d3f1cae7b3da4d",
  "docs/releases/workflow-bundle-v2.4.0.md": "2b84621cccae1e0126287d9de48fa425dada7fd833b92d722fac33e2c15755a5",
  "docs/releases/workflow-bundle-v2.3.2.md": "476b3804e3fb901feb0ede4f817c31475072b1c578de4bdeab8c2d2a10fed98d",
  "docs/releases/workflow-bundle-v2.3.1.md": "8017d38477643d0a9e5eece0299c9595653cc67128ed6505e0ca2cd0d6c1d050",
  "docs/releases/workflow-bundle-v2.3.0.md": "299b4cedd5fcb0fbd9fdf3dd97f17f057e279e6f7904fcf6ef4f617e7185f9a5",
  "docs/releases/workflow-bundle-v2.2.1.md": "a9dccebb33a2b8e63516c59afd98d8f7fb8ec0a2281cb9a2c9aba63f0edccee1",
  "docs/releases/workflow-bundle-v2.2.0.md": "887b53947eba084b8ed17dae326d8c4be21238f80bb22a9a0b2b5266db1da97e",
  "docs/releases/workflow-bundle-v2.0.2.md": "3bad363ef358875311dd67bb29e95704cc88f7458e3903abe2cbf7bf10bc27a4",
  "docs/releases/workflow-bundle-v2.0.1.md": "fc4bb384e41db5588db47bcd76eb81c4ff82ada9e3344dfe22bb7a3093b11a9e",
  "docs/releases/workflow-bundle-v2.0.0.md": "2305427a8a6aea5e54c046ac3951fcc8a5b93ac5c2201d548b2b8e7d94e317c8"
};
const installerDigests = {
  "adapters/codex/install-codex-workflow.sh": "20e54a10ef2e3fdadda39623913dd3bec8367a1249bc4207eef35e82a4438ce5",
  "adapters/codex/install-codex-workflow.ps1": "859c41118ae1a9c3e8d0bf6154e7d00083a999dae08eb81b0eb60f818f475afa"
};
for(const [p,h] of Object.entries({...frozenReleaseDigests,...installerDigests}))assert.equal(sha(p),h,'Historical/installer drift: '+p);
for(const p of ['workflow-bundle.manifest.json','packages/workflow-bundle/workflow-bundle.manifest.json'])assert.equal(JSON.parse(read(p)).bundleVersion,'2.14.0');
assert.equal(JSON.parse(read('packages/workflow-bundle/package.json')).version,'2.14.0');
assert(read('packages/workflow-bundle/bin/wfc.js').includes('Public v2.13.0 Flow:'));
const docs=['README.md','README.vi.md','packages/workflow-bundle/README.md','packages/workflow-bundle/README.vi.md','.claude/CLAUDE.md','docs/publish-surface.md','docs/publish-surface.vi.md','docs/workflow-docs-map.md','docs/workflow-docs-map.vi.md','docs/workflow-bundle-quickstart.md','docs/workflow-bundle-quickstart.vi.md'];
for(const p of docs){
 const s=read(p);assert(s.includes('v2.10.2'),p+' release identity');
 assert(!s.includes('prepared release candidate is `workflow-bundle v2.8.0`'),p+' stale candidate');
 assert(!s.includes('prepared for the `v2.8.0` release candidate'),p+' stale package candidate');
}
for(const p of ['README.md','packages/workflow-bundle/README.md']){
 const s=read(p);assert(s.includes('48 skills'));assert(s.includes('SEC-01'));assert(s.includes('SEC-02'));assert(s.includes('CF-023'));assert(s.includes('npm registry publication is separate'));
}
for(const mode of ['codex','claude']){
 const runtime=path.join(root,'packages/workflow-bundle/runtime',mode,'skills');
 const files=[];const walk=d=>fs.readdirSync(d,{withFileTypes:true}).forEach(e=>e.isDirectory()?walk(path.join(d,e.name)):e.name==='SKILL.md'&&files.push(path.join(d,e.name)));walk(runtime);assert.equal(files.length,48);
 assert(fs.existsSync(path.join(runtime,'architecture/diagram-design-presentation-adapter/SKILL.md')));
}
const note=read('docs/releases/workflow-bundle-v2.9.0.md');
for(const term of ['task_contract_version: 1','A1','A2','48 managed skills','SEC-01','SEC-02','CF-023','## Compatibility','## Known Limitations','## Verification','## Rollback','## Release Gates','397108e725d22111f328fd5d7bc5765090d7f5e441eb3256860b1a3e579e0d1f'])assert(note.includes(term),'Release record missing '+term);
assert(!/\bTODO\b|\bTBD\b/.test(note));
console.log('PASS: v2.14.0 candidate and v2.9.0 release record, 48-skill inventory, source/package boundaries and immutable history/installers.');

for (const p of ["README.md", "README.vi.md", "packages/workflow-bundle/README.md", "packages/workflow-bundle/README.vi.md"]) assert(read(p).includes("2.14.0"), p + " candidate identity");
for (const p of ["packages/workflow-bundle/README.md","packages/workflow-bundle/README.vi.md","docs/releases/workflow-bundle-v2.14.0.md"]) {
  for (const term of ["wfc lint agent install","identifier_hooks","identifier-review/workflow-lint.js agent remove","/hooks","v2.13.0"])
    assert(read(p).includes(term),p + " missing " + term);
}
