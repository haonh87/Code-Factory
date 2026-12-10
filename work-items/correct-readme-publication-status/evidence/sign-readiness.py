"""Run in the human's Terminal; approval secrets are handled only by native wfc."""
import hashlib,json,os,subprocess,sys,uuid
from pathlib import Path
from datetime import datetime,timezone
B=Path(__file__).resolve().parent; ROOT=B.parents[2]; SLUG='correct-readme-publication-status'
PACKET=B/'readiness-packet.json'; JOURNAL=B/'readiness-signing-status.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def now():return datetime.now(timezone.utc).isoformat()
def main():
 p=json.loads(PACKET.read_text());j=json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
 if str(ROOT)!=p['project_root']:raise ValueError('Wrong project root')
 if j and j['packet_sha256']!=sha(PACKET):raise ValueError('Packet changed')
 for name,digest in p['protected'].items():
  f=ROOT/name
  if f.is_symlink() or sha(f)!=digest:raise ValueError('Changed protected source: '+name)
 for name,item in p['source_files'].items():
  if (ROOT/name).is_symlink() or sha(ROOT/name)!=item['base_sha256']:raise ValueError('Source baseline changed: '+name)
  if sha(ROOT/item['preview'])!=item['proposed_sha256']:raise ValueError('Preview changed: '+name)
 if sha(ROOT/p['patch'])!=p['patch_sha256']:raise ValueError('Patch changed')
 drafts=dict(p['hosts']);drafts[p['card']]=p['card_sha256']
 for name,digest in drafts.items():
  f=ROOT/name;final=j.get('final_texts',{}).get(name)
  if f.is_symlink() or (sha(f)!=digest and (final is None or sha(f)!=hashlib.sha256(final.encode()).hexdigest())):raise ValueError('Changed authoring host: '+name)
 subprocess.run(['git','apply','--check',p['patch']],cwd=ROOT,check=True)
 if sys.argv[1:]==['--check']:print('PASS: packet, source, preview, protected record and host hashes; signing not invoked');return
 if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Use normal human Terminal')
 def save():
  tmp=JOURNAL.with_suffix('.tmp');tmp.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n');tmp.replace(JOURNAL)
 env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
 base=[p['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
 def run(*args,capture=False):
  r=subprocess.run(base+list(args)+['--project-root',str(ROOT),'--work-item',SLUG],cwd=ROOT,env=env,text=True,capture_output=capture,check=True)
  return r.stdout if capture else ''
 def state():
  out=run('work-item','status',capture=True);return json.loads(out[out.index('{'):])
 print('\nSửa thông tin phát hành trong README EN/VI: v2.11.0 đã phát hành 08/12/2026.')
 print('Chỉ sửa hai README; rollback 2.10.2/48; giữ các phần lịch sử. Không publish/install/merge/push.')
 print('Bản diff cụ thể:',ROOT/p['patch'])
 print((ROOT/p['patch']).read_text())
 print('Admission: ba kết quả gần nghĩa thuộc hạng mục khác; một đầu ra tài liệu thống nhất, không tách.')
 print('Gate trước sửa: Task Plan (developer). QC DoD sẽ duyệt riêng sau kiểm chứng.')
 if not j.get('accepted_at'):
  if input('Nhập accept để ký gói cụ thể này, hoặc Enter để dừng: ').strip().lower()!='accept':return
  j.update(packet_sha256=sha(PACKET),accepted_at=now(),phase='accepted');save()
 s=state()
 if s['protocol_status']=='PROPOSED':
  while s['disposition_targets']:
   t=s['disposition_targets'][0];key=t['collection']+': '+t['text'];reason=p['admission_reasons'].get(key)
   if not reason:raise ValueError('Unexpected admission target: '+key)
   op=j.setdefault('disposition_operations',{}).setdefault(key,str(uuid.uuid4()));save()
   run('work-item','dispose-state','--state-id',t['state_id'],'--operation-id',op,'--reviewed-by','maintainer','--reason',reason)
   s=state()
  rp=ROOT/'work-items'/SLUG/(SLUG+'.work-item-report.json')
  recovery=j.setdefault('recovery',dict(source_sha256=sha(rp),operation_id=str(uuid.uuid4())));save()
  run('materialize','--resume-proposal','--expected-report-sha256',recovery['source_sha256'],'--operation-id',recovery['operation_id'])
 if 'final_texts' not in j:
  card=p['card'];ct=(ROOT/card).read_text().replace('spec_status: draft','spec_status: frozen').replace('status: draft\nauthority:', 'status: FROZEN\nauthority:').replace('decided_at: ""','decided_at: '+json.dumps(j['accepted_at']));final={card:ct}
  for name in p['hosts']:
   text=(ROOT/name).read_text().replace('status: draft\n','status: reviewed\n',1).replace('spec_status: draft','spec_status: frozen').replace('governance_status: CHECKS_PENDING','governance_status: ALIGNED')
   if '.s06.' in name:
    text=text.replace('task_plan_reviewed_by: []','task_plan_reviewed_by: ["developer"]').replace('task_plan_reviewed_at: ""','task_plan_reviewed_at: '+json.dumps(j['accepted_at']))
   text=text.replace('blocking_items: ["Admission and Task Plan signatures pending"]','blocking_items: []')
   if '.s04.' in name:
    text=text.replace('status: PARTIAL','status: READY',1).replace('status: PARTIAL','status: APPROVED',1).replace('blockers: ["Admission and Task Plan signatures pending"]','blockers: []').replace('blockers: ["Task Plan content decision pending"]','blockers: []')
   text+='\n\n### Human packet acceptance\n\nHuman accepted the exact packet at '+j['accepted_at']+'. The preceding draft handoff is historical. This content decision does not itself establish a trusted receipt or ACTIVE authority; verify the native CLI signatures before implementation.\n'
   final[name]=text
  j['final_texts']=final;save()
 for name,text in j['final_texts'].items():
  f=ROOT/name
  if f.read_text()!=text:f.write_text(text)
 for command in ([],['plan'],['sdd']):
  subprocess.run(base+command+['--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)],cwd=ROOT,env=env,check=True)
 # Always use native signing: report text alone never establishes a valid receipt.
 if j.get('phase')!='readiness_signed':
  run('work-item','approve','--reviewed-by','maintainer','--note','Human accepted the exact two-README publication correction packet, four criteria and T1-T3. No publish/install/merge/push authority.')
  run('gate','approve','--gate','task_plan','--reviewed-by','developer','--reviewed-at',j['accepted_at'],'--note','Human approved exact README EN/VI correction patch, bounded source paths and verification plan; QC DoD remains separate.')
  j.update(phase='readiness_signed',completed_at=now());save()
 print('Đã ký readiness. Quay lại cuộc trò chuyện để kiểm tra chữ ký và mở đúng quyền sửa.')
if __name__=='__main__':
 try:main()
 except Exception as e:print('STOP:',e,file=sys.stderr);raise SystemExit(1)
