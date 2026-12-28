---
language: vi
---

# workflow-bundle

> **Bản thử nghiệm v2.14.0** hỗ trợ kiểm tra tên trong lúc Codex hoặc Claude sửa mã. Bật riêng từng công cụ bằng `wfc lint agent install --mode codex` hoặc `--mode claude`.

> **v2.13.0** — `wfc lint` kiểm tra tên mới trong phần thay đổi. Dùng `wfc lint --staged` để kiểm tra nội dung đã stage. Hook pre-commit chỉ được cài khi bạn chọn.

> **v2.11.2** — Claude có thể nén phiên từ thư mục con trong cùng dự án. Hãy cập nhật cả CLI và hook của từng dự án. [Chi tiết và hướng dẫn nâng cấp](https://github.com/haonh87/Code-Factory/releases/tag/v2.11.2)

> Tiếng Anh / English: README.md

`workflow-bundle` là gói CLI thử nghiệm `v2.14.0`. Package cài workflow bundle cho Codex hoặc Claude Code, định tuyến request vào governance lane phù hợp, scaffold hoặc validate delivery workflow, hỗ trợ human approval bundle có transaction journal và cung cấp workflow-state disposition chính xác. Gate nào áp dụng vẫn phải có đúng human reviewer có thẩm quyền và một trusted receipt độc lập. Maintainer đã yêu cầu phát hành; kết quả publication được ghi trong release record.

Quickstart chi tiết: [`docs/workflow-bundle-quickstart.md`](../../docs/workflow-bundle-quickstart.md)

## Kiểm tra định danh mới

Chạy `wfc lint` hoặc `wfc lint --changed` trong kho Git để so sánh các tệp trên đĩa với HEAD, kể cả tệp mới chưa được Git theo dõi và không bị bỏ qua. Dùng `--staged` để kiểm tra đúng nội dung và ngoại lệ đã đưa vào Git index. Dùng `--all` để liệt kê thêm vi phạm cũ. Trong CI, tải lịch sử chứa commit gốc rồi chạy `wfc lint --changed --base "$BASE_SHA"`. Thêm `--json` để lấy kết quả có cấu trúc. Mã thoát 0 nghĩa là đạt hoặc chỉ có tên cũ, 1 là có vi phạm mới và 2 là lỗi thực thi.

Từ điển ngoại tuyến nhận diện các cụm tiếng Việt không dấu đã biết, kể cả tên trộn tiếng Anh. Cần rà soát gợi ý trước khi đổi tên. Công cụ so sánh số lần xuất hiện theo từng tên trong từng tệp và theo dõi các lần đổi tên tệp mà Git nhận ra. Babel phân tích JS, TS, JSX, TSX, JSON và JSONC. Với Python, SQL DDL, tệp .env mẫu, YAML, TOML, INI và properties, công cụ chỉ nhận diện một số dạng khai báo và khóa thông dụng. Công cụ bỏ qua liên kết tượng trưng và định dạng chưa hỗ trợ, báo lỗi khi Babel không phân tích được hoặc tệp cần kiểm tra lớn hơn 4 MiB. Vẫn cần rà soát thủ công các tên ngoài từ điển.

Với khóa do đối tác quy định, ánh xạ sang tên tiếng Anh trong mã nội bộ. Nếu cần, khai báo ngoại lệ đúng tệp và tên kèm lý do trong `.wfc-lint.json` tại thư mục gốc của kho Git.

```json
{"allow":[{"file":"src/partner.ts","identifier":"maKhachHang","reason":"Khóa cố định trong hợp đồng đối tác"}]}
```

Để bật kiểm tra cho từng kho, bảo đảm Git tìm thấy `wfc` trong PATH rồi chạy `wfc lint hook install`. Dùng `wfc lint hook status` để xem trạng thái và `wfc lint hook remove` để gỡ. Quản lý hook dùng chung từ bản checkout chính. Nếu đã có hook hoặc cấu hình `core.hooksPath` riêng, hãy thêm `wfc lint --staged` vào hook hiện có và giữ mã thoát khi lệnh thất bại.

### Tự kiểm tra trong phiên lập trình

Với bản CLI có lệnh `lint agent`, bật riêng cho từng công cụ từ đường dẫn cài ổn định. Cần có Node và Git trong PATH.

```sh
wfc lint agent install --mode claude
wfc lint agent install --mode codex
wfc lint agent status --mode codex
wfc lint agent remove --mode claude
```

Mỗi lệnh nhận `--mode codex` hoặc `--mode claude`. Mở phiên mới và duyệt ba lệnh trong `/hooks` của Codex. Trạng thái `configured` chỉ xác nhận đã ghi cấu hình. Trình cài giữ nguyên hook có sẵn và dừng nếu có xung đột. Gỡ hook trước khi di chuyển hoặc xóa CLI. Hook pre-commit của Git hoạt động độc lập.

Hook áp dụng ở cấp người dùng cho các kho Git. Trước lần gọi công cụ phù hợp đầu tiên, bộ kiểm tra lưu mã commit và số lần xuất hiện của các vi phạm cũ theo khóa đã băm. Sau thao tác ghi hoặc chạy lệnh shell, công cụ kiểm tra thay đổi trên đĩa, kể cả tệp mới, rồi gửi vi phạm mới cho trợ lý. Khi sắp kết thúc, công cụ kiểm tra lại và có thể yêu cầu thêm một lượt sửa. Nếu vẫn còn lỗi, công cụ báo lại để tránh lặp vô hạn. Hook không tự đổi tên.

Phạm vi là kho Git chứa thư mục làm việc của sự kiện. Thay đổi đồng thời có thể xuất hiện trong kết quả. Các kho khác, tệp mới bị Git bỏ qua và cú pháp chưa hỗ trợ nằm ngoài phạm vi. Khi kết thúc bình thường, hook xóa mốc so sánh trong `~/.workflow-bundle/lint-sessions`. Mốc quá 24 giờ bị loại ở lần dùng tiếp theo.

### Chuyển đổi và khôi phục

Chạy `wfc doctor --mode codex --json` trong dự án hoặc `wfc doctor --all`. Xem `identifier_hooks` để biết cấu hình, trạng thái bật, Trust, phiên bản và cách xử lý. Mã 0 cho phép trường hợp chưa cài hoặc chưa đủ thông tin (`unknown`). Mã 1 báo lỗi đã xác định. Mã 2 báo sai tham số. Với Codex, mở `/hooks` trong phiên mới để kiểm tra PreToolUse, PostToolUse và Stop. `Trusted` là trạng thái đã duyệt. Chỉ duyệt lệnh sau khi đối chiếu đường dẫn. Claude không có bước Trust này.

1. Nếu thấy `conflict`, sao lưu tệp cấu hình và giữ lại bản cũ. Kiểm tra `CODEX_HOME/hooks.json` hoặc `CLAUDE_CONFIG_DIR/settings.json`. Thư mục mặc định là `~/.codex` và `~/.claude`.
2. Với bản thử cục bộ, chạy `node ~/.workflow-bundle/identifier-review/workflow-lint.js agent remove --mode codex` bằng bản cũ. Với Claude, thay `codex` bằng `claude`. Nếu lệnh từ chối, dừng lại và kiểm tra phần đã chỉnh sửa.
3. Cài từ đường dẫn cố định bằng `wfc lint agent install --mode codex`, rồi kiểm tra lại bằng `doctor` và `/hooks`. Lặp lại riêng cho Claude nếu cần.
4. Để quay lại, dùng CLI v2.14.0 gỡ các mục vừa cài bằng `wfc lint agent remove --mode codex`. Khôi phục CLI v2.13.0 đã kiểm tra SHA-256, dùng bản thử cũ với `agent install` nếu trước đó đã bật. Đối chiếu cấu hình, Trust và hook pre-commit trước khi xóa bản mới.

## Quản lý các dự án trên máy này

Mặc định, chế độ quản lý tập trung đọc hai danh sách đăng ký Codex và Claude. Dùng `--mode claude` hoặc `--mode codex` để giới hạn phạm vi. Chạy riêng trong WSL nếu Claude chạy trong WSL.

```sh
wfc backup list
wfc backup verify
wfc recovery status
wfc status --all
wfc doctor --all --json
wfc backup
wfc update --all --dry-run
wfc update --all
wfc doctor --all
```

Dùng `wfc recovery resume --id ID --dry-run` để kiểm tra các bước còn lại, hoặc `wfc rollback --latest --dry-run` để xem trước việc hoàn tác lần cập nhật hoặc sửa lỗi gần nhất. Bỏ `--dry-run` để thực hiện. Bản sao v2.12.0 chỉ hỗ trợ hoàn tác. Lệnh `wfc backup prune --keep 5 --days 30` chỉ liệt kê bản đủ điều kiện xóa. Thêm `--apply` để xóa sau khi kiểm tra.

Chạy `wfc repair --all --dry-run` để xem các helper có thể khôi phục, sau đó dùng `wfc repair --all`. Để hoàn tác, dùng `wfc rollback --id ID --dry-run`, kiểm tra danh sách rồi bỏ `--dry-run`. Dùng mã do chính lần cập nhật hoặc sửa lỗi trả về. Bản sao lưu thủ công chỉ phục hồi tệp bị thiếu. Bảo vệ thư mục `~/.workflow-bundle/backups/` vì cấu hình có thể chứa thông tin riêng tư.

## Chọn source và bảo vệ update

Từ v2.10.2, CLI mặc định lấy bundle đi kèm CLI đang chạy, không lấy source theo
thư mục hiện tại. Muốn dùng checkout khác, truyền
`--repo-root /duong-dan-tuyet-doi/toi/Code-Factory`. Khi phát triển từ source, chạy
`npm run build:workflow:bundle-runtime` tại repo root để dựng packaged runtime,
hoặc chọn repo bằng `--repo-root`. `wfc status --json` hiển thị đường dẫn source,
version source và version đã cài.

`wfc update` kiểm tra runtime và mọi project được chọn trước khi ghi, gồm cả version
source đã chọn và version CLI cung cấp helper lifecycle. Nếu version
đã cài mới hơn, hoặc metadata version khác rỗng nhưng không được hỗ trợ, lệnh dừng
và giữ nguyên byte cùng quyền file. Version ổn định `X.Y.Z` được so sánh theo số;
update cùng version hoặc lên version mới vẫn được hỗ trợ. Bản cài cũ chưa có
metadata version giữ đường bootstrap hiện tại.

Khi chủ đích hạ version, kiểm tra backup rồi dùng CLI/source đã chọn với
`wfc install --repo-root /duong-dan/source-da-chon --mode codex --scope both
--project-root /duong-dan/project` (hoặc `--mode claude`), ghi rõ scope và project.
`update --rollback-context` vẫn chỉ khôi phục integration project trước đó.
Giữ nguyên project context, handoff và receipt đã ký.

Cài CLI v2.13.0 trước khi cập nhật các bản cài managed. Nếu còn dùng CLI cũ, truyền
`--repo-root` trỏ tới package đang cài và kiểm tra version source/installed trước
khi update từ checkout cũ.

## Requirements

- `node >= 18`
- `npm >= 9`
- `~/.codex` hoặc `~/.claude` writable khi dùng `wfc install|update|skills`
- `git` nếu clone source repo thay vì cài từ npm registry

## Install

Cài package publish:

```bash
npm install -g /absolute/path/to/workflow-bundle-2.13.0.tgz
wfc help
wfc version
```

Nâng từ package legacy:

```bash
npm uninstall -g workflow-contracts
npm install -g /absolute/path/to/workflow-bundle-2.13.0.tgz
wfc version
```

Dùng trực tiếp từ source repo:

```bash
cd packages/workflow-bundle
npm link
wfc version
```

### Rollback về v2.9.0

Trước khi hạ phiên bản CLI, khôi phục tích hợp project bằng
`wfc update --mode codex --project-root <repo-root> --rollback-context`, rồi lặp lại
với `--mode claude`. Nếu file có thay đổi sau cài đặt, lệnh sẽ dừng để xử lý xung đột.
Giữ nguyên context, quyết định, handoff và receipt đã ký.

Cài lại `workflow-bundle-2.9.0.tgz` đã giữ (SHA-256
`08ebdd2757f01ac69c10d3792e8c1758ade46aa97269194ee65721b554baa32b`).
Không chạy installer cũ lên instructions đã tùy chỉnh vì nó ghi đè toàn file.
Ghi lại status và giữ backup; hạ package và khôi phục tích hợp project là hai thao tác
riêng. Thử trên project tạm trước khi áp dụng.

## What `v2.13.0` Includes

- workflow bundle install surface qua `wfc install|update|status|skills`
- core authoring CLI qua `wfc init|scaffold|validate`
- agentic proposal flow qua `wfc materialize|change-item|work-item|protocol`
- tám request lane, hard-escalation trigger và role/gate chỉ xuất hiện khi áp dụng
- human approval gate cho change package và work item, gồm readiness bundle và closeout bundle
- capability control để khóa implementation path cho tới khi work item vào `ACTIVE` ở `s07`
- runtime prompt nhiều khối với `AGENTS.global.md` làm authority, `workflow-governance-router` làm entry router và `codex-workflow-chain` làm workflow backbone
- 48 skill được quản lý trong mỗi generated runtime, gồm contract `sa` và `ta` đã sửa
- `architecture-modeling` với một model/hai audience, render ownership tường minh và hỗ trợ draw.io deterministic cho landscape và integration view
- `artifact-governance` với rule one-fact/one-owner, nội dung English/Vietnamese và canonical/runtime parity
- hướng dẫn design-readiness dạng additive cho hai skill `sa` và `ta` hiện có, được map vào các field hiện hữu mà không chọn solution ở s05
- evidence authoring smoke 13 case đã sửa cho bootstrap approval legacy-scaffold tường minh với provenance `request_source`, `REPORT_BOOTSTRAPPED`, approval status và reviewer
- telemetry opt-in, local-only, theo allowlist, dùng mã định danh giả danh, có retention 30/90 ngày và purge
- một package candidate do Guardrails build, được xác minh bằng SHA-256 trên Node 18 và Node 22 mà không rebuild theo môi trường
- machine enforcement cho artifact placement, ownership duplication, section-first execution reader và role-indexed handoff đã đăng ký
- repeat install/update an toàn về permission và giữ nguyên nội dung unmanaged

## State Disposition Chính Xác Và Archive Guard

- `wfc work-item status --json` trả về `disposition_targets[]` gắn với snapshot cho blocker và required action đang active.
- `wfc work-item dispose-state` chọn đúng một `state_id`, yêu cầu chữ ký Maintainer có thẩm quyền và ghi source entry không thay đổi vào `resolved_state_history[]` append-only.
- Retry cùng `operation_id` là idempotent; tái sử dụng ID xung đột, stale ID và semantic clearing trên unknown legacy text đều bị từ chối.
- Transition archive và resume không parse prose. Archive từ chối khi còn blocker hoặc required action active, và materialization không được âm thầm overwrite report terminal.

## Runtime Model

Sau khi cài bundle, coding task không được đi thẳng vào implement chỉ vì user nói “build”, “fix” hoặc “thêm”.

Runtime hiện tại được hiểu như sau:

- `authority layer`: `AGENTS.global.md`
- `entry router`: skill `workflow-governance-router`
- `workflow backbone`: skill `codex-workflow-chain`
- `step skills`: skill theo từng step của workflow

Với workflow-governed delivery task, agent phải route trước rồi mới hành động. Block trạng thái tối thiểu nên xuất hiện là:

```text
Current Step: s0X <tên step>
Workflow Status: ACTIVE | BLOCKED | WAITING_APPROVAL | READY_FOR_REVIEW | VERIFIED
Delivery Context: greenfield | brownfield
What I Am Doing Now: <một câu>
Missing Gates: <danh sách hoặc NONE>
Next Artifact: <artifact hoặc decision cần tiếp theo>
Next Human Action: <review/approval cần từ người, hoặc NONE>
```

Quy tắc đọc block này:

- nếu `Missing Gates` khác `NONE`, `Workflow Status` không được là `ACTIVE`, `READY_FOR_REVIEW` hoặc `VERIFIED`; chỉ hợp lệ là `BLOCKED` hoặc `WAITING_APPROVAL`
- nếu `Missing Gates` khác `NONE`, `Next Human Action` không được là `NONE`
- raw feature request greenfield kiểu `QR Voucher + voucher service API + tone brand` trong repo trống phải dừng ở `proposal stage`, không được tự scaffold hay code

## Contract Adaptive Governance

- Các lane gồm `qa`, `translation`, `summarization`, `research`, `documentation`, `read_only_analysis`, `maintenance` và `product_delivery`.
- Sáu lane đầu mặc định không ghi delivery artifact. Muốn materialize tường minh phải có human override được audit. Maintenance chỉ dùng đường Developer/QC gọn, trừ khi hard trigger buộc escalation.
- Hard trigger gồm `public_contract`, `migration`, `security_sensitive`, `regulated`, `greenfield_foundation` và `release`. Intent hỗn hợp hoặc lane không xác định sẽ fail-closed sang `product_delivery`.
- SA, TA, DevOps cùng các gate Contract, Foundation, Release và Business Acceptance chỉ xuất hiện theo trigger. Phần không áp dụng không tạo pending action cho human; thẩm quyền của phần áp dụng không thay đổi.
- Chỉ ghi adaptive artifact khi source và runtime đã cài cùng minor version và parity đã pass. Nếu guard fail thì không có adaptive delivery state nào được ghi; legacy reader và lệnh approve từng gate vẫn hoạt động.
- `approve-ready-bundle`, `reject-ready-bundle` và `approve-closeout-bundle` gói việc review vào một lần tương tác nhưng vẫn giữ một signed receipt độc lập cho từng gate. Transaction được preflight, lock, journal, recover và reconcile với protocol state.
- Telemetry vẫn tắt nếu không truyền `--telemetry true` hoặc `CF_TELEMETRY=on`. Record chỉ nằm cục bộ và theo allowlist; raw data hết hạn sau 30 ngày, aggregate sau 90 ngày, còn `wfc telemetry purge` xóa record hết hạn.

## Command Overview

| Việc cần làm | Lệnh |
|---|---|
| Cài workflow bundle vào Codex hoặc Claude Code home / project | `wfc install --mode codex|claude --scope global|project|both [--project-root <path>]` |
| Overwrite workflow bundle theo install state đã lưu | `wfc update --mode codex|claude` |
| Xem trạng thái và version bundle đã cài | `wfc status --mode codex|claude` |
| List, add, remove skill managed của workflow bundle | `wfc skills list|add|remove --mode codex|claude` |
| Khởi tạo repo dự án | `wfc init` |
| Tạo workflow mới thủ công | `wfc scaffold --work-item <slug>` |
| Tạo một step workflow | `wfc scaffold-step --work-item <slug> --step <sNN>` |
| Tạo change package | `wfc scaffold-change --change-id <CHANGE-ID> --work-item <slug>` |
| Validate workflow chuẩn | `wfc` |
| Validate naming hoặc governance | `wfc naming` , `wfc governance` |
| Validate SDD, change, execution, planning | `wfc sdd` , `wfc change` , `wfc exec` , `wfc plan` |
| Chạy smoke hoặc fixtures | `wfc smoke` , `wfc fixtures` |
| Phân tích raw request thành work item candidate | `wfc materialize --request "<raw-request>"` |
| Materialize và auto-scaffold | `wfc materialize --request "<raw-request>" --auto-scaffold` |
| Human approve change package do agent đề xuất | `wfc change-item approve --change-id <CHANGE-ID> --reviewed-by <role>` |
| Liệt kê hoặc xem detail work item | `wfc work-item list` , `wfc work-item status --work-item <slug>` |
| Human approve work item hoặc seal workflow gate | `wfc work-item approve --work-item <slug> --reviewed-by <role>` , `wfc gate approve --work-item <slug> --gate <spec|dor|approach|task_plan> --reviewed-by <role>` |
| Approve hoặc reject toàn bộ readiness gate áp dụng trong một lần tương tác | `wfc gate approve-ready-bundle --work-item <slug>` , `wfc gate reject-ready-bundle --work-item <slug>` |
| Approve toàn bộ terminal gate áp dụng trong một lần tương tác | `wfc gate approve-closeout-bundle --work-item <slug>` |
| Activate execution sau gate pass | `wfc work-item activate --work-item <slug> --step s07 --write-root <path>` |
| Xóa telemetry cục bộ opt-in đã hết hạn | `wfc telemetry purge [--telemetry-out <local-dir>]` |
| Xem hoặc sync capability control | `wfc capability status` , `wfc capability sync` , `wfc capability check --path <path>` |
| Validate work-item protocol | `wfc protocol` |

### Recommended Usage

- `interactive terminal`:
  - `wfc install`: chạy trực tiếp `wfc install`; CLI sẽ hỏi `mode` và `scope`
  - nếu chọn `project|both` mà chưa truyền `--project-root`, CLI sẽ hỏi thêm project root
  - `wfc update`, `wfc status`, `wfc skills list|add|remove`: có thể bỏ `--mode`; CLI sẽ hỏi chọn `mode`
- `automation/CI/scripts`:
  - luôn truyền `--mode` tường minh
  - với `wfc install`, luôn truyền thêm `--scope` tường minh

## First Flow

Flow manual:

```bash
wfc init
wfc scaffold --work-item customer-search
wfc
wfc sdd
wfc change
wfc plan
```

Flow agentic:

```bash
wfc materialize --request "them dang nhap Google cho customer portal" --auto-scaffold
wfc change-item approve --change-id CHANGE-001 --reviewed-by po
wfc work-item approve --work-item add-google-oauth-login --reviewed-by po
wfc gate approve --work-item add-google-oauth-login --gate spec --reviewed-by po
wfc gate approve --work-item add-google-oauth-login --gate dor --reviewed-by po
wfc gate approve --work-item add-google-oauth-login --gate approach --reviewed-by developer
wfc gate approve --work-item add-google-oauth-login --gate task_plan --reviewed-by developer
wfc work-item list
wfc governance
wfc plan
wfc work-item activate --work-item add-google-oauth-login --step s07 --write-root src --write-root public
wfc protocol
```

Ghi chú:

- `wfc work-item activate` không còn chỉ là “đã scaffold thì activate”.
- Trước `ACTIVE`, work item phải có approval gate đã pass; nếu có `change_id` thì change package cũng phải được approve.
- `ACTIVE` chỉ mở khi evidence `s04`, `s05`, `s06` đã đủ để runtime cho phép vào execution.
- `change-item approve`, `work-item approve` và `gate approve` sẽ ghi signed receipt vào trusted approval root ngoài project root; không có receipt hợp lệ thì protocol không mở gate.
- các lệnh `approve` vẫn đi qua CLI, nhưng phải do human tự chạy trong interactive TTY; normal mode sẽ reject `--approval-passphrase` và `WORKFLOW_BUNDLE_APPROVAL_PASSPHRASE`.
- lần approve đầu tiên trong một trusted approval root sẽ tạo keypair approver và yêu cầu human nhập approval passphrase trực tiếp trên TTY đó.
- non-interactive approval chỉ dành cho smoke/test fixture, không phải operational path.
- implementation path bị khóa ở mức filesystem cho tới khi có `ACTIVE + s07 + granted write roots`.
- strict default của repo mới là `protocolControl.legacyScaffoldPolicy=forbid`; chỉ khi project config bật explicit `allow_readonly` thì `wfc work-item list|status` mới nên dùng bootstrap report read-only từ `s01` cũ để quan sát trạng thái legacy scaffold.
- `list|status` chỉ đọc và không persist report; `approve` tường minh có thể bootstrap item chỉ có scaffold với provenance audit được, còn `activate|verify|close` yêu cầu `.work-item-report.json` đã tồn tại.

## Config

CLI sẽ tìm project root bằng cách đi ngược từ `cwd`, nhưng file config canonical phải nằm ngay tại project root dưới tên `workflow-bundle.config.json`. Legacy config `workflow-contracts.config.json` vẫn được chấp nhận để migration êm hơn.

Ví dụ:

```json
{
  "projectRoot": ".",
  "workflowRoot": "work-items",
  "protocolControl": {
    "legacyScaffoldPolicy": "forbid"
  },
  "capabilityControl": {
    "enabled": true,
    "authoringRoots": ["work-items", "changes", "product-specs", "project-context", "docs"],
    "alwaysWritablePaths": [],
    "ignoredRoots": [".git", ".codex", ".claude", "node_modules", ".obsidian", ".idea", ".vscode"],
    "protectedRoots": []
  }
}
```

Ý nghĩa nhanh:

- `protocolControl.legacyScaffoldPolicy`: strict default là `forbid`; không coi legacy scaffold như đường delivery hợp lệ trừ khi project bật explicit `allow_readonly`
- `authoringRoots`: path workflow/artifact luôn được phép ghi
- `alwaysWritablePaths`: path ngoại lệ vẫn được phép ghi; strict default để trống, nên config workflow không còn là bypass writable mặc định
- `protectedRoots`: nếu để trống, capability control sẽ suy ra từ top-level repo root không thuộc `authoringRoots`
- implementation path chỉ được mở ghi tạm thời khi `wfc work-item activate|resume --step s07 --write-root <path>` cấp quyền qua `granted_write_paths`

## Init

Khởi tạo baseline tối thiểu cho một repo dự án:

```bash
wfc init
```

Hoặc nhắm vào một thư mục khác:

```bash
wfc init --project-root /path/to/project
```

Lệnh này sẽ tạo:

- `workflow-bundle.config.json`
- `work-items/`
- `changes/`
- `product-specs/brd/`
- `product-specs/srs/`
- `project-context/project-context.md`
- `project-context/constitution.md`
- `project-context/governance-exception-register.md`
- `project-context/checklists/default.md`
- `project-context/checklists/strict.md`
- `project-context/checklists/regulated.md`
- `project-context/custom/design-review.md`

## Maintainer Commands

Nếu đang author package từ source repo:

```bash
npm run build:workflow:bundle-runtime
npm run validate:workflow
npm run validate:workflow:sdd
npm run validate:workflow:change
npm run validate:workflow:execution
npm run validate:workflow:planning
npm run validate:workflow:protocol
npm run validate:workflow:fixtures
npm run validate:workflow:authoring-smoke
npm run validate:workflow:bundle-smoke
```

Pack tarball publishable:

```bash
cd packages/workflow-bundle
npm pack
```

`prepack` sẽ tự bundle support policy và toàn bộ `runtime/codex/**`, `runtime/claude/**` trước khi tạo tarball.

## Khôi Phục Proposal Đã Lưu

Phiên bản v2.13.0 giữ `materialize --resume-proposal` từ v2.6.4 cho proposal brownfield đơn chưa được duyệt, hỗ trợ `change_strategy=none` hoặc `create_new` (create_new chỉ dùng template full). Recovery cần hash report hiện tại, UUID operation và disposition có chữ ký Maintainer khi admission còn yêu cầu review. Thành công trả về MATERIALIZED/PENDING_REVIEW, không tự phê duyệt hay cấp quyền ghi.

Change mới dùng template chuẩn, lock theo change ID và manifest recovery. Retry cùng identity có tính idempotent hoặc sửa projection bị gián đoạn; hash cũ, file đã sửa, identity xung đột và symlink bị từ chối. Không retry sau khi đã author hoặc duyệt, không dùng writer cũ có thể làm mất `materialization_recovery`. Kiểm tra cả tên CHANGE/CR trước khi chọn ID mới vì collision giữa hai cách viết vẫn là hạn chế đã biết.

## Cập nhật phát hành 2.9.0

Bản 2.9.0 bổ sung hướng dẫn scenario tùy chọn (A1) và task contract JSON
opt-in với số nguyên `task_contract_version: 1` (A2). Validator kiểm tra ID,
dependency, đường dẫn file, cấu trúc lệnh kiểm chứng và ánh xạ acceptance criteria;
không thực thi các lệnh được ghi. YAML và scaffold mặc định vẫn được hỗ trợ.
Giữ 48 skill cho mỗi runtime, năm skill bảo trì, presentation adapter và CF-023.
SEC-01/SEC-02 nằm trong source Git; MCP và installer trực tiếp ngoài tarball workflow.
Tải tarball cùng SHA256SUMS trên GitHub Release; npm registry là kênh riêng.
Xem `docs/releases/workflow-bundle-v2.10.2.md` để biết bằng chứng và trạng thái phát hành.
Rollback dùng đúng gói 2.9.0/48 đã phát hành. Giữ nguyên artifact v1 và receipt đã ký.
Không dùng installer cũ ghi đè instructions đã tùy chỉnh. Bản 2.8.0
không hỗ trợ contract này. Không tự chuyển đổi hoặc ký lại artifact khi hạ cấp.

## Hành vi SessionStart kế thừa từ 2.10.1

Claude nhận briefing qua `hookSpecificOutput.additionalContext`; giới hạn 16 KiB được tính trên toàn bộ JSON envelope. JSON của CLI/Codex và hook checkpoint giữ nguyên. Sau khi cài CLI mới, chạy `wfc update --mode claude --project-root /duong/dan/project` cho từng project được chọn rồi mở session Claude mới. Chỉ cập nhật CLI chưa thay helper đã cài trong project.

## Briefing có giới hạn trong v2.11.1

Claude giữ thông tin công việc và đường dẫn bàn giao trong giới hạn 10.000 đơn vị UTF-16 và 16 KiB cho JSON. Khi cần, hook lược bỏ phần tùy chọn trước khi tạo JSON.

## Kiểm tra cài đặt và hook

```sh
wfc doctor
wfc doctor --mode claude --project-root "$PWD" --json
wfc doctor --mode codex --runtime-home "$HOME/.codex"
```

Lệnh tìm dự án từ thư mục hiện tại và dừng ở ranh giới Git hoặc bản cài gần nhất. Dùng `--project-root` để chọn thư mục gốc cụ thể. Khi có cả hai công cụ, lệnh kiểm tra cả hai. Dùng `--mode` để nhận một đối tượng JSON duy nhất. Lệnh trả mã 0 khi đạt, 1 khi phát hiện sự cố và 2 khi đầu vào không hợp lệ.

Lệnh đối chiếu phiên bản CLI, bản cài toàn cục và dự án, kiểm tra khối hướng dẫn, checksum tệp được quản lý, cấu hình ba hook Claude và Node trên PATH hiện tại. Lệnh không chạy hook hoặc tự sửa tệp. Nếu nghi ngờ khác biệt môi trường, chạy lại từ môi trường khởi động Claude. Đọc mã lỗi trước khi cập nhật và sao lưu thay đổi riêng.
