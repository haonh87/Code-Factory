"""Human-only content acceptance and native work-item/readiness signing."""
from pathlib import Path
import hashlib,json,os,subprocess,sys
from datetime import datetime,timezone
E=Path(__file__).resolve().parent
ROOT=E.parents[2]
SLUG='bound-claude-briefing-context'
PACKET=E/'readiness-packet.json'
JOURNAL=E/'readiness-signing-status.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    packet=json.loads(PACKET.read_text())
    journal=json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
    if str(ROOT)!=packet['project_root']:raise ValueError('Wrong project root')
    if journal and journal['packet_sha256']!=sha(PACKET):raise ValueError('Packet changed')
    for rel,digest in packet['sources'].items():
        p=ROOT/rel
        if p.is_symlink() or sha(p)!=digest:raise ValueError('Source changed: '+rel)
    for rel,digest in packet['hosts'].items():
        p=ROOT/rel
        final=journal.get('final_texts',{}).get(rel)
        if p.is_symlink() or (sha(p)!=digest and (final is None or sha(p)!=hashlib.sha256(final.encode()).hexdigest())):
            # Native work-item approval updates only the s01 protocol projection.
            if not (journal.get('phase') in ['work_item_signed','readiness_signed'] and '.s01.' in rel):
                raise ValueError('Authoring host changed: '+rel)
    if sys.argv[1:]==['--check']:
        print('PASS: exact draft/source hashes; no signing or state mutation')
        return
    if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Use normal human Terminal')
    print('Gói sửa lỗi Claude briefing: 5 AC, 2 source/test files, T1–T4.')
    print('Spec/DoR ở s04; Approach/Task Plan ở s06. Không release/install/merge.')
    print('Tài liệu:',ROOT/packet['review'])
    print('Spec Card:',ROOT/packet['card'])
    print('Vai trò ký: Maintainer (work item), BA (Spec), QC (DoR), Developer (Approach/Task Plan).')
    print('QC DoD được duyệt riêng sau khi kiểm chứng kết quả.')
    def save():
        tmp=JOURNAL.with_suffix('.tmp');tmp.write_text(json.dumps(journal,ensure_ascii=False,indent=2)+'\n');tmp.replace(JOURNAL)
    if not journal.get('accepted_at'):
        if input('Nhập approve để chấp nhận nội dung và ký readiness, hoặc Enter để dừng: ').strip()!='approve':return
        journal.update(packet_sha256=sha(PACKET),accepted_at=datetime.now(timezone.utc).isoformat(),phase='content_accepted')
        save()
    if 'final_texts' not in journal:
        final={}
        for rel in packet['hosts']:
            text=(ROOT/rel).read_text()
            if rel==packet['card']:
                text=text.replace('spec_status: "draft"','spec_status: "frozen"').replace('status: "draft"','status: "FROZEN"').replace('decided_at: ""','decided_at: '+json.dumps(journal['accepted_at']))
            else:
                text=text.replace('status: draft\n','status: reviewed\n',1).replace('spec_status: draft','spec_status: frozen').replace('governance_status: CHECKS_PENDING','governance_status: ALIGNED')
                gates={'spec':'ba','dor':'qc'} if '.s04.' in rel else {'approach':'developer','task_plan':'developer'} if '.s06.' in rel else {}
                for gate,role in gates.items():
                    text=text.replace('  '+gate+': []','  '+gate+': ["'+role+'"]')
                    text=text.replace('  '+gate+'_reviewed_by: []','  '+gate+'_reviewed_by: ["'+role+'"]')
                    text=text.replace('  '+gate+'_reviewed_at: ""','  '+gate+'_reviewed_at: '+json.dumps(journal['accepted_at']))
                if '.s04.' in rel:
                    text=text.replace('status: "PARTIAL"','status: "READY"',1).replace('status: "PARTIAL"','status: "APPROVED"',1)
                text=text.replace('blocking_items: ["Work-item and readiness signatures pending"]','blocking_items: []')
                text=text.replace('blockers: ["Work-item and readiness signatures pending"]','blockers: []')
                text=text.replace('blockers: ["Spec Card content decision pending"]','blockers: []')
                text+='\n### Human content decision\n\nThe human accepted this exact readiness packet at '+journal['accepted_at']+'. Native signatures are independently verified before activation; admission alone grants no implementation authority.\n'
            final[rel]=text
        journal['final_texts']=final;save()
    for rel,text in journal['final_texts'].items():
        if '.s01.' in rel and journal.get('phase') in ['work_item_signed','readiness_signed']:continue
        p=ROOT/rel
        if p.read_text()!=text:p.write_text(text)
    env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
    base=[packet['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
    for action in ['naming','governance','plan','sdd']:
        subprocess.run(base+[action,'--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)],cwd=ROOT,env=env,check=True)
    def native(*args):
        subprocess.run(base+list(args)+['--project-root',str(ROOT),'--work-item',SLUG],cwd=ROOT,env=env,check=True)
    if journal['phase']=='content_accepted':
        native('work-item','approve','--reviewed-by','maintainer','--note','Human accepted bounded character-cap successor, exact five criteria and T1-T4; no release/install/merge.')
        journal['phase']='work_item_signed';save()
    if journal['phase']=='work_item_signed':
        native('gate','approve-ready-bundle','--reviewed-at',journal['accepted_at'],'--note','Human approved finalized Light Spec/DoR and Approach/Task Plan; each independent receipt retains its authorized reviewer.')
        journal['phase']='readiness_signed';journal['completed_at']=datetime.now(timezone.utc).isoformat();save()
    print('Đã ký readiness. Quay lại cuộc trò chuyện để kiểm chứng chữ ký và mở đúng phạm vi triển khai.')
if __name__=='__main__':
    try:main()
    except Exception as error:print('STOP:',error,file=sys.stderr);raise SystemExit(1)
