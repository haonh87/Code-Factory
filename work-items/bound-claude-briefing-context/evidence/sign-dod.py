"""Human-only review of the exact completed technical packet and native DoD signing."""
from pathlib import Path
import hashlib,json,os,subprocess,sys
from datetime import datetime,timezone
E=Path(__file__).resolve().parent
ROOT=E.parents[2]
SLUG='bound-claude-briefing-context'
PACKET=E/'dod-packet.json'
JOURNAL=E/'dod-signing-status.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    packet=json.loads(PACKET.read_text())
    journal=json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
    if str(ROOT)!=packet['project_root']:raise ValueError('Wrong project root')
    if journal and journal['packet_sha256']!=sha(PACKET):raise ValueError('Packet changed')
    for rel,digest in packet['hashes'].items():
        p=ROOT/rel
        accepted=journal.get('final_host') if rel==packet['host'] else None
        if p.is_symlink() or (sha(p)!=digest and (accepted is None or sha(p)!=hashlib.sha256(accepted.encode()).hexdigest())):
            raise ValueError('Reviewed bytes changed: '+rel)
    if sys.argv[1:]==['--check']:
        print('PASS: exact source, readiness, evidence and draft host hashes');return
    if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Use human Terminal')
    print('QC DoD: bản sửa giới hạn briefing Claude, đúng 2 tệp nguồn/test.')
    print('Kết quả: 37/37 lifecycle, pack audit và 5 AC đạt; 14593 -> 6176 ký tự, work_items giữ nguyên.')
    print('Giới hạn: Node26.5/macOS; chưa chạy live model, chưa cập nhật bản cài; không merge/release/cleanup.')
    print('Hồ sơ để đọc:',ROOT/packet['host'])
    print('Nhập approve chỉ khi bạn chấp nhận kết quả và giới hạn với vai trò QC.')
    def save():
        p=JOURNAL.with_suffix('.tmp');p.write_text(json.dumps(journal,ensure_ascii=False,indent=2)+'\n');p.replace(JOURNAL)
    if not journal.get('accepted_at'):
        if input('Quyết định QC (approve hoặc Enter để dừng): ').strip()!='approve':return
        journal.update(packet_sha256=sha(PACKET),accepted_at=datetime.now(timezone.utc).isoformat(),phase='human_accepted');save()
    if 'final_host' not in journal:
        text=(ROOT/packet['host']).read_text()
        text=text.replace('status: draft\n','status: reviewed\n',1)
        text=text.replace('  dod: []','  dod: ["qc"]').replace('  dod_reviewed_by: []','  dod_reviewed_by: ["qc"]').replace('  dod_reviewed_at: ""','  dod_reviewed_at: '+json.dumps(journal['accepted_at']))
        text=text.replace('This is an advisory assessment. No human decision has been recorded.','The human QC reviewer accepted the exact technical packet and disclosed limitations at '+journal['accepted_at']+'. Native receipt verification remains required for closure.')
        text=text.replace('Human QC DoD and trusted receipt pending','Human QC accepted; trusted receipt verification and native closure pending')
        text=text.replace('  dod_complete: PENDING','  dod_complete: PASS')
        text+='\n## Human DoD Review Record\n\nThe maintainer acting as QC accepted this exact packet in the human-controlled Terminal at '+journal['accepted_at']+'. Acceptance covers five ACs, 37 lifecycle tests, pack audit and the real-project size comparison. Disclosed limits are Node26.5/macOS, no live model and no installed update. This decision does not authorize merge, release or cleanup. Seal the host and preserve its bytes.\n'
        journal['final_host']=text;save()
    host=ROOT/packet['host']
    if host.read_text()!=journal['final_host']:host.write_text(journal['final_host'])
    env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
    base=[packet['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
    for action in ['naming','governance','plan','sdd']:
        subprocess.run(base+[action,'--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)],cwd=ROOT,env=env,check=True)
    if journal['phase']=='human_accepted':
        subprocess.run(base+['gate','approve','--project-root',str(ROOT),'--work-item',SLUG,'--gate','dod','--reviewed-by','qc','--reviewed-at',journal['accepted_at'],'--note','Human QC accepted exact source, five ACs, 37 lifecycle tests, pack audit and disclosed platform/install limits.'],cwd=ROOT,env=env,check=True)
        journal['phase']='dod_signed';journal['completed_at']=datetime.now(timezone.utc).isoformat();save()
    print('Đã ký DoD. Quay lại cuộc trò chuyện để kiểm chứng và đóng hạng mục qua native protocol.')
if __name__=='__main__':
    try:main()
    except Exception as error:print('STOP:',error,file=sys.stderr);raise SystemExit(1)
