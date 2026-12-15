"""Human Terminal only. Native wfc handles every approval secret and signature."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid
from datetime import datetime, timezone

E = Path(__file__).resolve().parent
ROOT = E.parents[2]
SLUG = "bound-claude-briefing-context"
PACKET = E / "admission-packet.json"
JOURNAL = E / "admission-signing-status.json"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    packet = json.loads(PACKET.read_text())
    if str(ROOT) != packet["project_root"]:
        raise ValueError("Wrong project root")
    for rel, digest in packet["protected"].items():
        file = ROOT / rel
        recovery_path = E / "projection-recovery.json"
        recovery = json.loads(recovery_path.read_text()) if recovery_path.exists() else {}
        expected = recovery.get("after_sha256") if rel == recovery.get("path") and recovery.get("exit_code") == 0 else digest
        if file.is_symlink() or sha(file) != expected:
            raise ValueError("Review/source baseline changed: " + rel)
    journal = json.loads(JOURNAL.read_text()) if JOURNAL.exists() else {}
    if journal and journal["packet_sha256"] != sha(PACKET):
        raise ValueError("Packet changed after acceptance")
    if sys.argv[1:] == ["--check"]:
        print("PASS: review packet and protected source/note hashes; no signing or state mutation")
        return
    if sys.argv[1:] or not sys.stdin.isatty() or not sys.stdout.isatty():
        raise ValueError("Use the normal human Terminal")
    print((E / "readiness-review.md").read_text())
    print("\nBước này chỉ duyệt admission cho ứng viên đã có; chưa duyệt readiness hay mở quyền sửa source.")
    if not journal.get("accepted_at"):
        if input("Nhập admit để chấp nhận phạm vi và ký admission, hoặc Enter để dừng: ").strip() != "admit":
            return
        journal = {"packet_sha256": sha(PACKET), "accepted_at": datetime.now(timezone.utc).isoformat(), "operations": {}}
    def save():
        tmp = JOURNAL.with_suffix(".tmp")
        tmp.write_text(json.dumps(journal, ensure_ascii=False, indent=2) + "\n")
        tmp.replace(JOURNAL)
    save()
    env = {k:v for k,v in os.environ.items() if not k.startswith("WORKFLOW_BUNDLE_APPROVAL") and "NONINTERACTIVE" not in k}
    base = [packet["node"], str(ROOT / "packages/workflow-bundle/bin/wfc.js")]
    def run(*args, capture=False):
        p = subprocess.run(base + list(args) + ["--project-root", str(ROOT), "--work-item", SLUG], cwd=ROOT, env=env, text=True, capture_output=capture, check=True)
        return p.stdout if capture else ""
    def state():
        output = run("work-item", "status", "--json", capture=True)
        return json.loads(output[output.index("{"):])
    current = state()
    if current["protocol_status"] != "PROPOSED":
        print("Ứng viên đã rời PROPOSED; dừng để agent kiểm chứng trạng thái hiện tại.")
        return
    while current.get("disposition_targets"):
        target = current["disposition_targets"][0]
        key = target["collection"] + ": " + target["text"]
        reason = packet["admission_reasons"].get(key)
        if reason is None:
            raise ValueError("Unexpected admission target: " + key)
        operation = journal["operations"].setdefault(key, str(uuid.uuid4()))
        save()
        run("work-item", "dispose-state", "--state-id", target["state_id"], "--operation-id", operation, "--reviewed-by", "maintainer", "--reason", reason)
        current = state()
    report = ROOT / "work-items" / SLUG / (SLUG + ".work-item-report.json")
    recovery = journal.setdefault("recovery", {"source_sha256": sha(report), "operation_id": str(uuid.uuid4())})
    save()
    run("materialize", "--resume-proposal", "--expected-report-sha256", recovery["source_sha256"], "--operation-id", recovery["operation_id"])
    journal["phase"] = "admission_resumed"
    journal["completed_at"] = datetime.now(timezone.utc).isoformat()
    save()
    print("Đã xử lý admission. Quay lại cuộc trò chuyện để kiểm chứng và hoàn thiện readiness trước khi sửa source.")

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("STOP:", error, file=sys.stderr)
        raise SystemExit(1)
