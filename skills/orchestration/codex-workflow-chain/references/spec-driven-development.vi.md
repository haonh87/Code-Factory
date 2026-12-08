---
language: vi
---

# Spec Driven Development Reference

> Tiếng Anh / English: spec-driven-development.md

Tài liệu này mô tả lớp `SDD` cho workflow 8 bước. Mục tiêu là làm cho `BRD/SRS` thật sự điều khiển design, task, implementation, verification và rollout.

## Nguyên Tắc

- Workflow vẫn giữ 8 bước; SDD là lớp ràng buộc artifact, gate và traceability.
- `BRD` và `SRS` là source-of-truth cho business và requirement khi work item cần spec chính thức.
- `product-specs/` là root mặc định để materialize `BRD/SRS` thật trong repo.
- NotebookLM chỉ là lớp lưu corpus và truy hồi tài liệu trong lúc thực thi; kết luận từ NotebookLM phải được chuẩn hóa vào `BRD`, `SRS` hoặc note workflow trước khi dùng làm quyết định.
- Technical approach, task, implementation và test evidence phải trace được về requirement ID khi work item chạy theo SDD.
- Sau khi spec đã `frozen`, mọi lệch behavior phải đi qua `spec-change`, không để code trở thành source-of-truth thay spec.

## SDD Artifact Stack

| Layer | Artifact | Owner chính | Mục đích |
|---|---|---|---|
| Business | `BRD` | `po`, `ba` support | Khóa problem, goal, KPI, scope, out-of-scope, business rule và decision log. |
| Requirement | `SRS` | `ba`, role delivery review | Khóa functional requirement, NFR, UX/system behavior, acceptance criteria và constraints. |
| Acceptance | `AC` | `ba`, `qc` | Biến requirement thành tiêu chí đo được. |
| Technical | `technical-approach-spec` | `developer`, `designer/devops` support | Chọn hướng kỹ thuật dựa trên frozen spec. |
| Planning | `task-breakdown-spec` | `developer`, `qc/devops` support | Lập task plan trace về requirement/AC. |
| Implementation | code/config/doc changes | `developer`, `devops` support | Implement theo frozen spec hoặc spec change đã được approve. |
| Verification | `spec-coverage-report` | `qc` | Chứng minh requirement nào pass, fail, partial hoặc untested. |
| Rollout | release/business acceptance | `qc`, `devops`, `po` | Chốt `dod`, `release` và `business_acceptance`. |

## Product Spec Root

Root mặc định cho product spec thật trong repo:

```text
product-specs/
  brd/
  srs/
  templates/
```

Command validator hiện có:

```bash
wfc sdd --workflow-root work-items --project-root .
```

## Spec Lifecycle

Trạng thái chuẩn:

```text
draft -> reviewed -> approved -> frozen -> implemented -> verified -> accepted
```

Trạng thái ngoại lệ:

```text
change_requested
deprecated
blocked
```

Quy tắc:

- `draft`: đang viết, chưa dùng làm source-of-truth cho implementation.
- `reviewed`: đã được role reviewer đọc, còn có thể chỉnh.
- `approved`: business/requirement owner đã đồng ý nội dung.
- `frozen`: đủ ổn định để bước 5, 6, 7 bám vào; mọi thay đổi sau đó phải qua `spec-change`.
- `implemented`: đã có code/config/doc thay đổi theo spec.
- `verified`: QC đã có evidence theo spec coverage.
- `accepted`: PO hoặc business owner đã chốt `business_acceptance` khi scope yêu cầu.

## ID Vocabulary

| Prefix | Ý nghĩa | Owner |
|---|---|---|
| `BRD-###` | business goal, rule, scope decision | `po`, `ba` |
| `SRS-FR-###` | functional requirement | `ba` |
| `SRS-NFR-###` | non-functional requirement | `ba`, `developer`, `devops`, `qc` review |
| `SRS-UX-###` | UX/system behavior requirement | `ba`, `designer` |
| `AC-###` | acceptance criterion | `ba`, `qc` |
| `TASK-###` | implementation/verification/release task | `developer`, `qc`, `devops` |
| `TEST-###` | test scenario hoặc verification evidence | `qc` |
| `CHANGE-###` | spec change request | role phát hiện gap, `po/ba` approve tùy scope |

Không cần ép ID cho mọi dòng note nhỏ. Nhưng nếu work item được đánh dấu SDD, mọi requirement quan trọng phải có ID và trace tối thiểu tới AC hoặc accepted assumption.

## Step Mapping

| Step | SDD responsibility | Gate bổ sung |
|---|---|---|
| `s01` Clarify | Tạo `BRD` draft hoặc business context section; ghi source evidence từ NotebookLM/project docs nếu dùng. | Có `BRD-*` hoặc context decision rõ nếu work item cần BRD. |
| `s02` Business Goal | Chốt goal, KPI, scope, out-of-scope và business rules trong `BRD`. | `BRD` đạt tối thiểu `reviewed` hoặc có accepted assumptions. |
| `s03` Open Questions | Tìm gap, conflict, missing input; dùng NotebookLM/project search làm evidence; cập nhật `BRD/SRS` decision log. | Không còn blocker chưa có owner hoặc resolution path. |
| `s04` Acceptance + DoR | Tạo/cập nhật `SRS`, gán requirement IDs, map AC, chạy spec review và `spec-freeze-gate` khi đủ. | `SRS` đạt `approved|frozen`; AC map được về requirement ID; DoR `READY` hoặc có accepted assumptions. |
| `s05` Technical Approach | Technical approach phải reference `SRS-*`, `AC-*` liên quan. | Không chọn approach nếu requirement chính chưa có ID hoặc spec gap chưa được xử lý. |
| `s06` Task Plan | Task phải map về `SRS-*` và `AC-*`; test/release task cũng phải trace. | Mỗi requirement in-scope có task hoặc quyết định deferred rõ. |
| `s07` Implement | Implement theo frozen spec; nếu behavior lệch, tạo `spec-change`. | Không merge/handoff nếu code lệch spec mà chưa có approved change hoặc documented exception. |
| `s08` Verify + DoD | Tạo `spec-coverage-report`; chốt DoD/release/business acceptance dựa trên `BRD/SRS`. | Requirement coverage rõ `PASS|FAIL|PARTIAL|UNTESTED`; gap còn lại có owner/next action. |

## Spec Freeze Gate

`spec-freeze-gate` là gate ở cuối step 4 hoặc trước khi bước 5 đi sâu vào design.

Điều kiện tối thiểu:

- `BRD` có owner và business scope rõ.
- `SRS` có owner và reviewer chính.
- Requirement chính có ID.
- Acceptance criteria map được về requirement ID.
- Open questions blocking đã được resolve, deferred hoặc accepted as assumption.
- Role signoff cho `dor` đã có owner.
- Nếu scope có UX, runtime, data hoặc release risk, reviewer tương ứng đã được ghi nhận.

## Spec Change Protocol

Kích hoạt khi step 5, 6, 7 hoặc 8 phát hiện spec thiếu, sai hoặc không thể implement/verify an toàn.

Luồng chuẩn:

```text
detect spec gap
-> create CHANGE-###
-> classify impact: business|requirement|ux|technical|test|release
-> propose change
-> PO/BA and affected role review
-> update BRD/SRS/AC/task/test trace
-> continue or block
```

Không được âm thầm sửa code để hợp với hiểu biết mới nếu `SRS` vẫn nói ngược lại.

## Traceability Matrix

Tối thiểu nên trace được chuỗi:

```text
BRD-###
-> SRS-FR-### | SRS-NFR-### | SRS-UX-###
-> AC-###
-> TASK-###
-> TEST-###
-> PASS|FAIL|PARTIAL|UNTESTED
```

Nếu work item nhỏ không tạo `BRD/SRS` riêng, note workflow vẫn nên có trace tương đương trong block `## Traceability`.

## Schema Gợi Ý

### `spec-metadata`

```yaml
spec_id: ""
spec_type: BRD|SRS|AC|TECHNICAL|TASK|TEST|CHANGE|COVERAGE
spec_status: draft|reviewed|approved|frozen|change_requested|implemented|verified|accepted|deprecated|blocked
spec_version: "0.1"
owner: ""
reviewers: []
source_refs: []
linked_workflow_steps: []
change_log: []
```

### `brd-spec`

```yaml
business_context: ""
stakeholders: []
problem_statement: ""
business_goals:
  - id: BRD-001
    description: ""
    kpi_refs: []
scope:
  in: []
  out: []
business_rules:
  - id: BRD-002
    rule: ""
assumptions: []
decision_log: []
acceptance_notes: []
```

### `srs-spec`

```yaml
functional_requirements:
  - id: SRS-FR-001
    description: ""
    source_refs: []
    acceptance_refs: []
non_functional_requirements:
  - id: SRS-NFR-001
    category: performance|security|reliability|compatibility|compliance|observability|other
    description: ""
    acceptance_refs: []
ux_system_behavior:
  - id: SRS-UX-001
    description: ""
    acceptance_refs: []
constraints: []
dependencies: []
open_questions: []
```

### `spec-freeze-gate`

```yaml
work_item_slug: ""
status: FROZEN|APPROVED_WITH_ASSUMPTIONS|BLOCKED
checks:
  brd_owner_present: PASS|FAIL
  srs_owner_present: PASS|FAIL
  requirement_ids_present: PASS|FAIL
  acceptance_criteria_mapped: PASS|FAIL
  blocking_questions_resolved: PASS|FAIL
  role_reviewers_recorded: PASS|FAIL
accepted_assumptions: []
blocking_gaps: []
next_action: ""
```

### `spec-change`

```yaml
change_id: CHANGE-001
detected_in_step: s05|s06|s07|s08
impact_area: business|requirement|ux|technical|test|release
current_spec_refs: []
problem: ""
proposed_change: ""
decision: APPROVED|REJECTED|DEFERRED|BLOCKED
decision_owner: ""
updated_artifacts: []
required_followups: []
```

### `spec-coverage-report`

```yaml
coverage_items:
  - requirement_id: SRS-FR-001
    acceptance_refs: [AC-001]
    task_refs: [TASK-001]
    test_refs: [TEST-001]
    status: PASS|FAIL|PARTIAL|UNTESTED
    evidence: ""
    gaps: []
overall_status: PASS|FAIL|PARTIAL|BLOCKED
untested_requirements: []
residual_risks: []
business_acceptance_readiness: READY|READY_WITH_GUARDS|BLOCKED
release_readiness: READY|READY_WITH_GUARDS|BLOCKED|NOT_APPLICABLE
```

## Payload task và trace có version

Note s06 có thể opt-in bằng `task_contract_version: 1`; mặc định legacy và các
gate con người vẫn được giữ. Contract payload, field và verification được sở hữu
bởi [Task Breakdown Planner](../../../delivery/task-breakdown-planner/SKILL.vi.md#task-contract-v1-theo-opt-in).
Dùng hai owner JSON của skill, không sao chép task/AC sang YAML hoặc block
SDD Traceability legacy. Spec Card/SRS vẫn sở hữu hành vi và ID AC; plan sở hữu
mapping AC thay đổi tới task. Cấu trúc hợp lệ không chứng minh độ phủ ngữ nghĩa,
test đã pass hoặc quyền thực thi.


## Bằng chứng thực thi và review tùy chọn (version 1)

Chọn số nguyên `verification_contract_version: 1` trên s06 trước khi human duyệt;
s07/s08 lặp lại cùng version. Version này độc lập với `task_contract_version`,
hỗ trợ full/Light. Không có version thì giữ cách đọc legacy; không sửa hồi tố note
đã ký. Đổi hoặc xóa version làm mất hiệu lực digest của plan đã duyệt. Scaffold mặc
định giữ nguyên; helper nội bộ `getVerificationContractSections(stepId, 1)` cung cấp
block rỗng để authoring.

s07 có đúng một owner JSON `Execution Evidence` (`runs`, `tdd_pairs`) và một owner
`Targeted Review` (`reviews`). s08 có một owner `Review Findings` (`reviews`,
`coverage`). Key JSON trùng sau giải mã, owner mơ hồ, version lạ hoặc lệch giữa các
host đều bị từ chối, không fallback sang legacy.

Gọi recorder nội bộ tường minh bằng
`node packages/workflow-bundle/scripts/capture-workflow-execution.js request.json`.
Request gồm `projectRoot`, `executionRoot`, `workItemSlug`, `taskId`, `runId`,
`subjects` với `path` tương đối chính xác và `kind` source/test/config/lockfile.
Chỉ source mới trong plan được dùng `allow_absent: true`. Recorder yêu cầu ACTIVE
s07, receipt authoring/work-item/change còn hiệu lực và execution root được cấp
quyền. Nó lấy `verification.cwd/argv` đã duyệt của task, không nhận command override.
Hỗ trợ task YAML legacy có cấu trúc và task JSON v1. Reviewer phải kiểm tra tập
input đầy đủ, gồm import/config/lockfile ảnh hưởng kết quả; hash không tự phát hiện
input bị bỏ sót.

Kết quả nằm tại `work-items/<slug>/evidence/<runId>.json` và `.log`, không ghi đè.
Recorder ghi exit/signal thực, thời gian UTC, fingerprint platform/arch/Node,
hash subject trước/sau và digest log. Timeout mặc định 120 giây, tối đa 600; tổng
output tối đa 10 MiB. Signal, timeout, tràn output, spawn lỗi hoặc subject đổi trong
run không được dùng làm bằng chứng hoàn tất. Dùng shell=false, không tự retry.
Đây không phải sandbox: executable giữ quyền OS. Chỉ dùng dữ liệu tổng hợp không
nhạy cảm, kiểm tra log trước handoff; không serialize biến môi trường bí mật.

`tdd_pairs` gồm `task_id`, `red_run_id`, `green_run_id`, `assertion`, `qc`
(`reviewer`, `classification: expected_assertion_failure`, `log_excerpt`) và
fingerprint `source_before/source_after`. Fingerprint là SHA-256 của JSON array
`{path,kind,sha256}` sắp xếp từ điển theo path. RED phải trước GREEN, cùng command,
cùng bytes test và khác trạng thái source. QC xác nhận assertion mong đợi trong
log RED; exit khác 0 chưa đủ. Test thay đổi phải chạy cặp mới. Không so source RED
lịch sử với source hiện tại. GREEN/log phải còn khớp; file ngoài input closure
không làm mất hiệu lực bằng chứng.

Review gồm `id`, `stage` early/final, `lane` spec/code_quality,
`predecessor_spec_id` (null cho spec), `reviewer` (`role`, `name`), `timestamp`,
`task_ids`, `ac_ids`, `run_ids`, `subject_digest`, `verdict`, `findings`.
Finding gồm `id`, `severity`, `blocking`, `location`, `rationale`,
`resolution_evidence`. Code Quality theo sau Spec thành công cho cùng scope/subject.
Exception phải được duyệt qua authority governance hiện có rồi ghi bằng chứng ở
review Spec tiếp theo; không dùng cờ inline để tự duyệt. Review cuối tham chiếu
`early_review_ids` và `finding_dispositions` chính xác (`finding_id`, `rationale`,
`evidence_refs`). Coverage có một dòng cho mỗi AC đã duyệt: `ac_id`, `verdict`,
`rationale`, `run_ids`, `test_refs`. QC kiểm tra thiếu/thừa behavior và expectation
sai; kiểm tra cấu trúc không tự kết luận đúng nghiệp vụ.

Validator chỉ đọc local: JSON 1 MiB, 200 runs, 2.000 subjects/run, log 10 MiB/run.
Governance, SDD và protocol verify/close dùng chung reader. Bằng chứng dựa trên
filesystem đáng tin, không phải remote attestation chống người sửa cả log và
manifest. Technical PASS không duyệt DoD. A5 live pilot và A6 release/install vẫn
là scope riêng.
