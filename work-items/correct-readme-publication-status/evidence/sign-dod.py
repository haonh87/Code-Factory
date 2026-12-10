"""Human QC signs the reviewed documentation delivery using the native CLI."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
B=Path(__file__).resolve().parent;ROOT=B.parents[2];SLUG='correct-readme-publication-status'
P=B/'dod-packet.json';J=Path('/tmp/cf-readme-dod-signing-status.json')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=json.loads(P.read_text());j=json.loads(J.read_text()) if J.exists() else {}
 if j and j['packet_sha256']!=sha(P):raise ValueError('Packet changed')
 for n,h in p['protected'].items():
  if (ROOT/n).is_symlink() or sha(ROOT/n)!=h:raise ValueError('Delivery changed: '+n)
 f=ROOT/p['host'];current=sha(f);final=j.get('final_text')
 if current!=p['host_sha256'] and (final is None or current!=hashlib.sha256(final.encode()).hexdigest()):raise ValueError('DoD host changed')
 if sys.argv[1:]==['--check']:print('PASS: QC delivery/host hashes; no signing');return
 if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Use normal human Terminal')
 def save():J.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
 env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
 base=[p['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
 def run(args):subprocess.run(args,cwd=ROOT,env=env,check=True)
 print('QC DoD: sửa hai README — 4/4 tiêu chí PASS. Chỉ commit cục bộ; không merge/push/publish/install.')
 print((B/'readme.patch').read_text());print(f.read_text())
 if not j:
  if input('Nhập accept để duyệt QC DoD và ký kết quả này, hoặc Enter để dừng: ').strip().lower()!='accept':return
  at=datetime.now(timezone.utc).isoformat();text=f.read_text().replace('status: draft\n','status: approved\n',1).replace('dod_reviewed_by: []','dod_reviewed_by: ["qc"]').replace('dod_reviewed_at: ""','dod_reviewed_at: '+json.dumps(at))
  text=text.replace('Human QC DoD is pending; this recommendation does not close the work item.','Human QC accepted the exact delivery; trusted DoD signing and protocol closure remain required.')
  text=text.replace('source delivery will be locally committed before\nDoD sealing.','source delivery is locally committed before\nDoD sealing.').replace('Human QC has not yet approved DoD.','Human QC accepted this exact host at '+at+'.')
  j.update(packet_sha256=sha(P),accepted_at=at,final_text=text,phase='accepted');save()
 if f.read_text()!=j['final_text']:f.write_text(j['final_text'])
 for command in ([],['plan'],['sdd']):run(base+command+['--project-root',str(ROOT),'--workflow-root',str(ROOT/'work-items'/SLUG)])
 # Only the accepted final host is staged here; never bypass the clean-delivery gate.
 run(['git','add','--',p['host']])
 staged=subprocess.check_output(['git','diff','--cached','--name-only'],cwd=ROOT,text=True).splitlines()
 if staged:
  if staged!=[p['host']]:raise ValueError('Unexpected staged files; stop before commit')
  run(['git','commit','-m','docs: record human QC review for README publication correction'])
 if j['phase']!='signed':
  run(base+['gate','approve','--project-root',str(ROOT),'--work-item',SLUG,'--gate','dod','--reviewed-by','qc','--reviewed-at',j['accepted_at'],'--note','Human QC approved exact two-README publication correction; AC-001..004 PASS; local commits only, no merge/push/release/install.'])
  j['phase']='signed';save()
 print('DoD đã ký. Quay lại chat để kiểm tra chữ ký và đóng qua CLI.')
if __name__=='__main__':
 try:main()
 except Exception as e:print('STOP:',e,file=sys.stderr);raise SystemExit(1)
