"""Human-only final A5 QC/Release signing; never handles approval secrets."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone
BASE=Path(__file__).resolve().parent
ROOT=BASE.parents[2]
SLUG='a5-release-integration'
PACKET=BASE/'release-approval-packet.json'
JOURNAL=BASE/'release-acceptance.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=json.loads(PACKET.read_text())
 j=json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
 if str(ROOT)!=p['project_root']:raise ValueError('Wrong project root')
 if j and j['packet_sha256']!=sha(PACKET):raise ValueError('Acceptance packet changed')
 for name,digest in p['protected'].items():
  f=ROOT/name
  if f.is_symlink() or sha(f)!=digest:raise ValueError('Protected source/evidence changed: '+name)
 host=ROOT/p['host']
 expected=hashlib.sha256(j['final_text'].encode()).hexdigest() if j else p['host_sha256']
 if sha(host) not in [p['host_sha256'],expected]:raise ValueError('Review host changed')
 artifact=ROOT/p['artifact']
 if artifact.is_symlink() or sha(artifact)!=p['artifact_sha256']:raise ValueError('Archive changed')
 branch=subprocess.check_output(['git','branch','--show-current'],cwd=ROOT,text=True).strip()
 if branch!='integrate/a5-release-candidate':raise ValueError('Wrong branch')
 subprocess.run(['git','merge-base','--is-ancestor',p['qualified_ci_head'],'HEAD'],cwd=ROOT,check=True)
 if sys.argv[1:]==['--check']:
  print('PASS: protected source/evidence, draft or accepted host, branch and immutable archive; no approval executed')
  return
 if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():raise ValueError('Run in normal human Terminal')
 env={k:v for k,v in os.environ.items() if not k.startswith('WORKFLOW_BUNDLE_APPROVAL') and 'NONINTERACTIVE' not in k}
 cli=[p['node'],str(ROOT/'packages/workflow-bundle/bin/wfc.js')]
 print('A5 — QC/Release cuối cùng: workflow-bundle 2.11.0')
 print('Hồ sơ:',host)
 print('SHA256:',p['artifact_sha256'])
 print('Đạt: 7 AC; Node18/22 full56-file suites; exact archive install/update/upgrade/rollback; CI12 jobs;950-file parity.')
 print('Giới hạn: chưa kiểm thử toàn bộ workflow trên Windows; MCP native Windows đã đạt; giới hạn Claude10000 ký tự giữ nguyên.')
 print('Phạm vi duyệt: QC DoD + DevOps Release; merge PR26, tag v2.11.0 và phát hành đúng archive/checksum sau CI cuối và main đạt; tải lại kiểm chứng.')
 print('Không cài vào môi trường người dùng hoặc publish npm. Script chỉ ghi quyết định, commit hồ sơ và ký bằng CLI chính thức; không merge/phát hành.')
 if not j:
  if subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True).strip():raise ValueError('Working tree must be clean before acceptance')
  if input('Nhập accept để duyệt hồ sơ và phạm vi trên: ').strip().lower()!='accept':return
  accepted=datetime.now(timezone.utc).isoformat()
  text=host.read_text().replace('status: draft\n','status: reviewed\n',1).replace('spec_status: draft','spec_status: frozen').replace('governance_status: CHECKS_PENDING','governance_status: ALIGNED')
  for gate,role in [('dod','qc'),('release','devops')]:
   text=text.replace(gate+'_reviewed_by: []',gate+'_reviewed_by: '+json.dumps([role])).replace(gate+'_reviewed_at: ""',gate+'_reviewed_at: '+json.dumps(accepted))
  text=text.replace('status: PENDING\nreviewers: []','status: PASS\nreviewers: ["devops"]')
  text=text.replace('Technically ready; human exact-artifact release approval pending','Human accepted this exact artifact and bounded promotion scope in normal Terminal')
  text=text.replace('Release Summary and gate metadata remain pending until actual human review.','Actual human review is recorded in gate metadata and evidence/release-acceptance.json; trusted receipts must still be independently verified.')
  j={'packet_sha256':sha(PACKET),'accepted_at':accepted,'roles':['qc','devops'],'promotion_scope':p['promotion_scope'],'artifact_sha256':p['artifact_sha256'],'final_text':text}
  JOURNAL.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
 host.write_text(j['final_text'])
 subprocess.run(cli+['--project-root',str(ROOT),'--workflow-root',str(BASE.parent)],cwd=ROOT,env=env,check=True)
 # Never sweep unrelated edits into the review commit, including on recovery.
 allowed={p['host'],str(JOURNAL.relative_to(ROOT))}
 entries=subprocess.check_output(['git','status','--porcelain','-z'],cwd=ROOT).decode().split('\0')
 if any(e and e[3:] not in allowed for e in entries):raise ValueError('Unexpected worktree changes; no commit or signing performed')
 subprocess.run(['git','add','--',*sorted(allowed)],cwd=ROOT,check=True)
 if subprocess.run(['git','diff','--cached','--quiet'],cwd=ROOT).returncode:
  subprocess.run(['git','commit','-m','docs(release): record human A5 QC and release acceptance'],cwd=ROOT,check=True)
 subprocess.run(cli+['gate','approve-closeout-bundle','--project-root',str(ROOT),'--work-item',SLUG,'--reviewed-at',j['accepted_at'],'--note','Human accepted exact A5 2.11.0 artifact '+p['artifact_sha256']+'; authorize PR26 merge and immutable GitHub publication only after valid QC/Release receipts and final/main CI; public download verification required.'],cwd=ROOT,env=env,check=True)
 print('Đã ký. Trở lại hội thoại để kiểm chứng chữ ký và tiếp tục phát hành theo điều kiện đã duyệt.')
if __name__=='__main__':
 try:main()
 except Exception as e:print('STOP:',e,file=sys.stderr);raise SystemExit(1)
