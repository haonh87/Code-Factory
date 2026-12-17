"""Real-human Release/phase decision; never issues a prepublication DoD receipt."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib, json, os, re, subprocess, sys

E = Path(__file__).resolve().parent
ROOT = E.parents[2]
SLUG = 'publish-claude-briefing-v2-11-1'
PACKET = E / 'release-approval-packet.json'
JOURNAL = E / 'release-signing-status.json'
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()

def final_texts(packet, accepted_at):
    result = {}
    for name in packet['draft_hosts']:
        value = (ROOT / name).read_text()
        if name == 'project-context/governance-exception-register.md':
            prefix, tail = value.split('## GOV-EX-004 — Patch 2.11.1 phased release', 1)
            prefix = prefix.replace('| devops | PROPOSED | 2026-12-17 | Conditional exact release only;',
                                    '| devops | APPROVED | ' + accepted_at[:10] + ' | Conditional exact release only;')
            tail = tail.replace('approved_by: ""', 'approved_by: "devops,qc"', 1)
            tail = tail.replace('status: "PROPOSED"', 'status: "APPROVED"', 1)
            tail = tail.replace('review_date: ""', 'review_date: ' + json.dumps(accepted_at), 1)
            value = prefix + '## GOV-EX-004 — Patch 2.11.1 phased release' + tail
        else:
            value = value.replace('governance_status: EXCEPTION_RECORDED', 'governance_status: WAIVER_APPROVED', 1)
            value = value.replace('approved_by: ""', 'approved_by: "devops,qc"', 1)
            value = value.replace('status: "PROPOSED"', 'status: "APPROVED"', 1)
            value = value.replace('review_date: ""', 'review_date: ' + json.dumps(accepted_at), 1)
            if '.s08.' in name:
                value = value.replace('status: draft\n', 'status: reviewed\n', 1)
                for gate, role in [('release', 'devops'), ('dod', 'qc')]:
                    value = value.replace('  ' + gate + '_reviewed_by: []', '  ' + gate + '_reviewed_by: [' + json.dumps(role) + ']')
                    value = value.replace('  ' + gate + '_reviewed_at: ""', '  ' + gate + '_reviewed_at: ' + json.dumps(accepted_at))
                start = value.index('## Release Summary')
                end = value.index('\n## ', start + 3)
                section = value[start:end].replace('status: "PARTIAL"', 'status: "PASS"', 1).replace('reviewers: []', 'reviewers: ["devops"]', 1)
                section = section.replace('Technical candidate ready; human Release and phase exception decision pending',
                    'Human accepted this exact Release and GOV-EX-004 phase exception; native receipt must still be independently verified before action')
                value = value[:start] + section + value[end:]
                value = value.replace('exceptions_resolved: "PENDING"', 'exceptions_resolved: "PASS"', 1)
        value += ('\n### Actual human phase decision\n\nAccepted at ' + accepted_at +
                  '. The human reviewed the overall PARTIAL DoD assessment as QC and approved GOV-EX-004 plus the exact Release as DevOps. '
                  'The dod review metadata records review of remaining gaps, not DoD approval; no DoD receipt is issued. '
                  'Final operational evidence and a fresh current-host DoD/Release decision remain required before DONE.\n')
        result[name] = value
    return result

def main():
    p = json.loads(PACKET.read_text())
    j = json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
    if str(ROOT) != p['project_root']:
        raise ValueError('Wrong project root')
    if j and j['packet_sha256'] != sha(PACKET):
        raise ValueError('Release packet changed')
    for name, digest in p['protected'].items():
        f = Path(name)
        if f.is_symlink() or sha(f) != digest:
            raise ValueError('Protected input changed: ' + name)
    for name, digest in p['draft_hosts'].items():
        final = j.get('final_texts', {}).get(name)
        current = sha(ROOT / name)
        if current != digest and (final is None or current != hashlib.sha256(final.encode()).hexdigest()):
            raise ValueError('Review host changed: ' + name)
    if sys.argv[1:] == ['--check']:
        print('PASS: exact archive/evidence/host hashes; no signing or state mutation')
        return
    if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():
        raise ValueError('Use normal human Terminal')
    print('Phê duyệt phát hành workflow-bundle 2.11.1 và ngoại lệ trình tự GOV-EX-004')
    print('Archive SHA256:', p['archive_sha256'])
    print('950 file; Node18/22 mỗi môi trường 57 test file PASS; CI12/12; archive CI giống hệt.')
    print('Hồ sơ:', ROOT / p['review'])
    print('s08:', ROOT / p['s08'])
    print('Ngoại lệ chỉ cho phép merge PR32 và phát hành đúng archive trước DoD vận hành cuối.')
    print('AC-R4/R6/R7 chưa hoàn tất. Không miễn tiêu chí; không ký DoD; chưa được đóng work item.')
    print('Điều kiện: CI cuối/main đạt12/12, archive giữ nguyên, tag/assets chưa tồn tại.')
    print('Sau phát hành: kiểm tra download, cập nhật CLI + Codex/Claude cá nhân và riêng project Code-Factory, kiểm tra phiên Claude mới.')
    print('Vai trò: bạn duyệt các phần còn thiếu với vai trò QC, phê duyệt ngoại lệ và Release với vai trò DevOps.')
    def save():
        temp = JOURNAL.with_suffix('.tmp')
        temp.write_text(json.dumps(j, ensure_ascii=False, indent=2) + '\n')
        temp.replace(JOURNAL)
    if not j.get('accepted_at'):
        if input('Nhập accept để duyệt đúng Release + GOV-EX-004 trên, hoặc Enter để dừng: ').strip() != 'accept':
            return
        j.update(packet_sha256=sha(PACKET), accepted_at=datetime.now(timezone.utc).isoformat(), phase='content_accepted')
        j['final_texts'] = final_texts(p, j['accepted_at'])
        save()
    for name, value in j['final_texts'].items():
        if (ROOT / name).read_text() != value:
            (ROOT / name).write_text(value)
    env = {k: v for k, v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL')
           and not k.startswith('WORKFLOW_BUNDLE_ALLOW_NONINTERACTIVE') and 'NONINTERACTIVE' not in k}
    base = [p['node'], str(ROOT / 'packages/workflow-bundle/bin/wfc.js')]
    for action in ['naming', 'governance', 'plan']:
        subprocess.run(base + [action, '--project-root', str(ROOT), '--workflow-root', str(ROOT / 'work-items' / SLUG)], cwd=ROOT, env=env, check=True)
    if j['phase'] == 'content_accepted':
        subprocess.run(['git', 'add', '--'] + p['commit_paths'], cwd=ROOT, env=env, check=True)
        subprocess.run(['git', 'add', '-f', '--'] + p['evidence_logs'], cwd=ROOT, env=env, check=True)
        if subprocess.run(['git', 'diff', '--cached', '--quiet'], cwd=ROOT, env=env).returncode:
            subprocess.run(['git', 'commit', '-m', 'release: record verified 2.11.1 artifact and human phase decision'], cwd=ROOT, env=env, check=True)
        j['finalized_commit'] = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, env=env, text=True).strip()
        j['phase'] = 'host_committed'
        save()
    if j['phase'] == 'host_committed':
        subprocess.run(base + ['gate', 'approve', '--project-root', str(ROOT), '--work-item', SLUG,
            '--gate', 'release', '--reviewed-by', 'devops', '--reviewed-at', j['accepted_at'],
            '--note', 'Human approved exact archive ' + p['archive_sha256'] +
            ' and GOV-EX-004: conditional PR32 merge/publication before final operational DoD; all three postpublication criteria remain required. No DoD approval in this phase.'], cwd=ROOT, env=env, check=True)
        j.update(phase='release_signed', completed_at=datetime.now(timezone.utc).isoformat())
        save()
    print('Đã ký Release. Chưa ký DoD hoặc đóng work item. Quay lại cuộc trò chuyện để kiểm chứng chữ ký và tiếp tục đúng điều kiện.')

if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('STOP:', error, file=sys.stderr)
        raise SystemExit(1)
