// Run the existing rollback scenarios with only the immutable baseline identity
// changed in memory. Preserve their original assertions and canonical test bytes.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const original = process.argv[2];
let source = fs.readFileSync(original, 'utf8');
for (const [before, after] of [
  ['const rollbackVersion = "2.10.2";', 'const rollbackVersion = "2.11.0";'],
  ['const retainedRollbackDigest = "b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0";',
   'const retainedRollbackDigest = "3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e";']
]) {
  if (source.split(before).length !== 2) throw new Error('Baseline substitution must match exactly once');
  source = source.replace(before, after);
}
console.log('Additional 2.11.0 baseline qualification: two identity constants changed in memory; existing scenario/assertion code unchanged.');
const fixture = new Module(original, module);
fixture.filename = original;
fixture.paths = Module._nodeModulePaths(path.dirname(original));
fixture._compile(source, original);
