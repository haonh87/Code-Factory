"""Human Terminal admission/readiness; never reads or records an approval secret."""
import hashlib,json,os,re,subprocess,sys,uuid
from pathlib import Path
from datetime import datetime,timezone
B=Path(__file__).resolve().parent; ROOT=B.parents[2]; SLUG='publish-claude-briefing-v2-11-1'
PACKET=B/'readiness-packet.json'; JOURNAL=B/'readiness-signing-status.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def now():return datetime.now(timezone.utc).isoformat()
def main():
 p=json.loads(PACKET.read_text());j=json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
 if str(ROOT)!=p['project_root']:raise ValueError('Wrong project root')
 if j and j['packet_sha256']!=sha(PACKET):raise ValueError('Packet changed')
 for name,digest in p['protected'].items():
  f=Path(name)
  if f.is_symlink() or sha(f)!=digest:raise ValueError('Changed protected source: '+name)
 for name,digest in p['draft_hosts'].items():
  f=ROOT/name;current=sha(f);final=j.get('final_texts',{}).get(name)
  if current!=digest and (final is None or current!=hashlib.sha256(final.encode()).hexdigest()):raise ValueError('Changed gate host: '+name)
 for name in p.get('protected_absent',[]):
  if (ROOT/name).exists() or (ROOT/name).is_symlink():raise ValueError('Unexpected planned source: '+name)
 if sys.argv[1:]==['--check']:print('PASS: reviewed source/host hashes; signing not invoked');return
 if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Use normal human Terminal')
 def save():JOURNAL.write_text(json.dumps(j,indent=2)+'\n')
 env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
 base=[p['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
 def run(*args,capture=False):
  r=subprocess.run(base+list(args)+['--project-root',str(ROOT),'--work-item',SLUG],cwd=ROOT,env=env,text=True,capture_output=capture,check=True)
  return r.stdout if capture else ''
 def state():
  out=run('work-item','status',capture=True);return json.loads(out[out.index('{'):])
 print('Patch 2.11.1: bản sửa briefing đã tích hợp; 8 tiêu chí và 6 tác vụ, 48 skill mỗi harness.')
 print('Hồ sơ cần đọc:',ROOT/p['review']); print('Spec Card và s04-s06:',ROOT/'work-items'/SLUG)
 print('Nguồn main 9ada64f; kiểm chứng một archive trên Node18/22.'); print('Phạm vi cập nhật sau phát hành:',json.dumps(p['selected_targets'],ensure_ascii=False))
 print('Readiness mở bước chuẩn bị/kiểm chứng candidate. Phát hành vẫn cần chữ ký QC/Release cho đúng archive.')
 print('Admission: proposal trước đã CANCELLED do lỗi chuẩn bị; hồ sơ này giữ nguyên phạm vi và cần chữ ký riêng. Các release cũ là nguồn đối chiếu.')
 if not j.get('accepted_at'):
  if input('Nhập accept để duyệt hồ sơ cụ thể này và ký admission/readiness; Enter để dừng: ').strip().lower()!='accept':return
  j.update(packet_sha256=sha(PACKET),accepted_at=now(),phase='accepted');save()
 # Dispose only exact, currently selected proposal concerns. Signing always uses normal CLI TTY.
 s=state()
 if s['protocol_status']=='PROPOSED':
  while s['disposition_targets']:
   t=s['disposition_targets'][0];key=t['collection']+':'+t['text'];reason=p['admission_reasons'].get(key)
   if not reason:raise ValueError('Unexpected admission target: '+key)
   run('work-item','dispose-state','--state-id',t['state_id'],'--operation-id',str(uuid.uuid4()),'--reviewed-by','maintainer','--reason',reason)
   s=state()
  rp=ROOT/'work-items'/SLUG/(SLUG+'.work-item-report.json')
  recovery=j.setdefault('recovery',dict(source_sha256=sha(rp),operation_id=str(uuid.uuid4())));save()
  run('materialize','--resume-proposal','--expected-report-sha256',recovery['source_sha256'],'--operation-id',recovery['operation_id'])
 # Prepare all final bytes only after actual packet acceptance, before any receipt is sealed.
 if 'final_texts' not in j:
  final={};card=p['card'];ct=(ROOT/card).read_text().replace('spec_status: draft','spec_status: frozen');final[card]=ct
  for name,gates in p['hosts'].items():
   text=(ROOT/name).read_text().replace('status: draft\n','status: reviewed\n',1).replace('spec_status: draft','spec_status: frozen').replace('governance_status: CHECKS_PENDING','governance_status: ALIGNED')
   for gate,role in gates.items():
    text=text.replace(gate+'_reviewed_by: []',gate+'_reviewed_by: '+json.dumps([role])).replace(gate+'_reviewed_at: ""',gate+'_reviewed_at: '+json.dumps(j['accepted_at']))
   text=text.replace('blocking_items:\n  - "Trusted readiness signatures pending"','blocking_items: []')
   text=text.replace('blocking_gaps:\n  - "Trusted readiness signatures pending"','blocking_gaps: []')
   if 's04' in name:
    text=text.replace('status: "PARTIAL"','status: "APPROVED"',1)
    text=text.replace('status: "BLOCKED"','status: "READY"',1)
    text=text.replace('blockers:\n  - "Trusted readiness signatures pending"','blockers: []')
    text=re.sub(r'sha256:[a-f0-9]{64}','sha256:'+hashlib.sha256(ct.encode()).hexdigest(),text)
   final[name]=text
  j['final_texts']=final;save()
 for name,text in j['final_texts'].items():
  f=ROOT/name
  if f.read_text()!=text:f.write_text(text)
 subprocess.run(base+['--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)],cwd=ROOT,env=env,check=True)
 subprocess.run(base+['plan','--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)],cwd=ROOT,env=env,check=True)
 s=state()
 if s['approval_status']!='APPROVED':run('work-item','approve','--reviewed-by','maintainer','--note','Human accepted patch 2.11.1 Card, exact admission dispositions, eight ACs and T1-T6; selected scope is personal Codex/Claude and root Code-Factory; final publication remains gated.')
 # CLI bundle independently preflights hosts and obtains a real human passphrase.
 run('gate','approve-ready-bundle','--reviewed-at',j['accepted_at'],'--note','Human approved patch 2.11.1 Spec/DoR/Approach/Task Plan; preserve signed history, require exact-artifact QC/Release and actual selected-target operational evidence before final DONE.')
 j.update(phase='readiness_signed',completed_at=now());save()
 print('Đã ký readiness. Quay lại cuộc trò chuyện để kiểm chứng độc lập chữ ký và kích hoạt đúng phạm vi.')
if __name__=='__main__':
 try:main()
 except Exception as e:print('STOP:',e,file=sys.stderr);raise SystemExit(1)
