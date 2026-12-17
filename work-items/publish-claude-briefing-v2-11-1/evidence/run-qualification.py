"""Qualify pinned Git exports and the single retained archive in temporary homes."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json, os, subprocess, sys

E = Path(__file__).resolve().parent
R = E.parents[2]
q = json.loads((E / 'qualification-environments.json').read_text())
a = json.loads((E / 'candidate-artifact.json').read_text())
mode = sys.argv[1]
assert mode in ['node18', 'node22']
config = q['environments'][mode]
env = os.environ.copy()
env['PATH'] = str(Path(config['node']).parent) + os.pathsep + env['PATH']
env['npm_config_cache'] = str(Path(q['source_archive']).parent / (mode + '-npm-cache'))
for key in ['WORKFLOW_BUNDLE_CANDIDATE_TARBALL', 'WORKFLOW_BUNDLE_CANDIDATE_SHA256',
            'WORKFLOW_BUNDLE_ROLLBACK_TARBALL', 'WORKFLOW_BUNDLE_ROLLBACK_SHA256']:
    env.pop(key, None)
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert sha(a['artifact']) == a['sha256']
rows = []

def run(name, argv, extra=None):
    current = dict(env, **(extra or {}))
    log = E / (mode + '-' + name + '.log')
    started = datetime.now(timezone.utc).isoformat()
    with log.open('w') as out:
        result = subprocess.run(argv, cwd=config['root'], env=current, stdout=out, stderr=subprocess.STDOUT)
    rows.append({'name': name, 'argv': argv, 'cwd': config['root'], 'node': config['node'],
                 'started_at': started, 'finished_at': datetime.now(timezone.utc).isoformat(),
                 'exit_code': result.returncode, 'log': log.name, 'log_sha256': sha(log),
                 'candidate_sha256': a['sha256'] if extra else None})
    (E / (mode + '-qualification.json')).write_text(json.dumps(rows, indent=2) + '\n')
    print(mode, name, 'PASS' if result.returncode == 0 else 'FAIL', flush=True)
    if result.returncode:
        raise SystemExit(result.returncode)
    assert sha(a['artifact']) == a['sha256']

node = config['node']
run('core', [node, 'packages/workflow-bundle/test/run-all.js'])
run('pack-audit', [node, 'packages/workflow-bundle/scripts/audit-workflow-pack.js', '--repo-root', '.'])
run('bundle-smoke', [node, 'packages/workflow-bundle/bin/wfc.js', 'bundle-smoke'])
candidate = {'WORKFLOW_BUNDLE_CANDIDATE_TARBALL': a['artifact'], 'WORKFLOW_BUNDLE_CANDIDATE_SHA256': a['sha256']}
run('exact-candidate', [node, 'packages/workflow-bundle/test/release-candidate-artifact-smoke.test.js'], candidate)
baseline = R.parents[1] / '.worktrees/release-v2.10.2/.release-candidate/v2.10.2/workflow-bundle-2.10.2.tgz'
digest = 'b846fa659cd8d1526631efe4cd0fb1dc9e29e45582b9ea294d28c437084cd2d0'
assert sha(baseline) == digest
run('rollback-2102', [node, 'packages/workflow-bundle/test/release-rollback-smoke.test.js'],
    dict(candidate, WORKFLOW_BUNDLE_ROLLBACK_TARBALL=str(baseline), WORKFLOW_BUNDLE_ROLLBACK_SHA256=digest))
baseline = R.parents[1] / '.worktrees/a5-release-candidate/.release-candidate/v2.11.0/workflow-bundle-2.11.0.tgz'
digest = '3ecf6accad18179d1ec1bfecf396aaff45bba836c9d10a09075b733cf973206e'
assert sha(baseline) == digest
run('rollback-2110', [node, str(E / 'qualify-2110-baseline.cjs'),
                      str(Path(config['root']) / 'packages/workflow-bundle/test/release-rollback-smoke.test.js')],
    dict(candidate, WORKFLOW_BUNDLE_ROLLBACK_TARBALL=str(baseline), WORKFLOW_BUNDLE_ROLLBACK_SHA256=digest))
