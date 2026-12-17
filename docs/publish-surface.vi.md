---
language: vi
---

# Publish Surface

> **Ứng viên v2.11.1 — chưa phát hành.** Bản patch giới hạn briefing Claude ở 10.000 đơn vị UTF-16 và 16 KiB cho JSON envelope, giữ 48 managed skill mỗi harness. Bản đã phát hành vẫn là v2.11.0; các lệnh cài bên dưới dùng bản đó. Xem [hồ sơ candidate](releases/workflow-bundle-v2.11.1.md) để biết bằng chứng, phạm vi cập nhật và khôi phục.

Baseline khôi phục: v2.11.0 bất biến và artifact v2.10.2/48 được giữ lại.

> Tiếng Anh / English: publish-surface.md

Tài liệu này ghim bề mặt phát hành công khai dự kiến cho `workflow-bundle v2.11.1`.

Maintainer đã yêu cầu chuẩn bị `v2.11.1`; publication cần kiểm chứng và phê duyệt cuối. Public surface cung cấp:
- khả năng cài vào Codex hoặc Claude Code bằng `wfc install|update|status|skills`
- khả năng author workflow bằng `wfc init|scaffold|validate`
- khả năng để agent chủ động đề xuất `work-item` và `change`
- quyền phê duyệt tiếp tục thuộc về human ở từng gate trước khi delivery tiếp diễn

`v2.0.0` vẫn là first public release. `v2.11.1` giữ các nhóm lệnh và không thêm flag. Update chủ động từ chối hạ version; dùng install với source rõ ràng khi muốn cài lại bản cũ. Các phiên bản trước:

- `v2.2.x` thêm harness adapter registry và hooks/instincts tooling nội bộ.
- `v2.3.x` thêm English-first public surface, Vietnamese `*.vi.md`, `sdd_mode=light` và hai architecture-driver skill `sa`/`ta`.
- `v2.4.0` sửa repeat update và evidence validation, sửa contract `sa`/`ta`, đồng thời thêm `architecture-modeling` vào hai runtime 41 skill.
- `v2.5.0` thêm `artifact-governance` thành skill được quản lý thứ 42 cùng enforcement cho placement, ownership, execution reader và role-indexed handoff.
- `v2.6.0` thêm hướng dẫn design-readiness dạng additive cho hai skill `sa` và `ta` hiện có, đồng thời giữ 42 managed skill và output contract hiện tại.
- `v2.6.1` đồng bộ authoring smoke đã lỗi thời với hành vi bootstrap legacy-scaffold đã được phê duyệt, đồng thời giữ 42 managed skill và public contract.
- `v2.6.2` thêm định tuyến request thích ứng, role/gate theo mức áp dụng, approval bundle có recovery, telemetry có giới hạn riêng tư và kiểm chứng candidate build một lần mà không làm yếu thẩm quyền human.
- `v2.6.4` thêm state disposition theo ID chính xác, lịch sử resolved-state có chữ ký và terminal archive guard, đồng thời giữ nguyên các nhóm lệnh, năm mode cài đặt và 43 skill được quản lý.

Tất cả thay đổi trên đều additive; public promise bên dưới không đổi.

## Canonical Release Ref

- Tag: `v2.11.1`
- Kết quả publication và immutable tarball digest: `docs/releases/workflow-bundle-v2.11.1.md`

Chỉ publish artifact đã kiểm chứng theo chỉ thị phát hành của maintainer.

## System Requirements

- `node >= 18`
- `npm >= 9`
- `~/.codex` hoặc `~/.claude` writable nếu dùng `wfc install|update|skills`
- `git` nếu clone source repo thay vì cài từ npm registry
- `bash` cho adapter Linux/macOS hoặc `PowerShell` cho adapter Windows nếu không dùng CLI trực tiếp

## Public Docs

Đây là bộ tài liệu nên dùng để public onboarding:

1. [`../README.md`](../README.md)
2. [`workflow-docs-map.md`](workflow-docs-map.md)
3. [`workflow-bundle-quickstart.md`](workflow-bundle-quickstart.md)
4. [`../packages/workflow-bundle/README.md`](../packages/workflow-bundle/README.md)
5. [`../skills/orchestration/codex-workflow-chain/references/workflow-overview-author-edition.md`](../skills/orchestration/codex-workflow-chain/references/workflow-overview-author-edition.md)
6. [`../skills/orchestration/codex-workflow-chain/references/workflow-chain.md`](../skills/orchestration/codex-workflow-chain/references/workflow-chain.md)

## Public Promise Of Candidate `v2.11.1`

- Installable workflow bundle cho Codex và Claude Code qua `wfc install|update|status|skills`
- Core authoring CLI qua `wfc init`, `wfc scaffold`, `wfc`, `wfc sdd|change|exec|plan`
- Agentic proposal flow qua `wfc materialize`, `wfc change-item`, `wfc work-item`, `wfc protocol`
- Human approval gates cho `change`, `work-item` và workflow gate receipts
- Trusted signed receipts ngoài project root cho các gate human bắt buộc
- Migration từ state legacy `.codex-workflow-pack.*` sang `.codex-workflow-bundle.*`
- 48 skill được quản lý trong mỗi Codex và Claude runtime, với canonical/runtime byte parity
- Phân tích architecture driver qua `sa` và `ta`, sau đó dựng model/view bằng `architecture-modeling` ở `s05`
- Built-in draw.io renderer deterministic cho landscape và integration view được allowlist khi không có house renderer sở hữu artifact
- Hướng dẫn artifact placement và one-fact/one-owner qua `artifact-governance`, với English/Vietnamese parity
- Hướng dẫn design-readiness có điều kiện qua `sa` và `ta`, được map vào các field driver, question, stop-condition và handoff hiện có mà không chuyển design authority ra khỏi s05
- Quan sát legacy scaffold theo đường read-only và bootstrap khi approve tường minh với provenance audit được; các action lifecycle mutating sau đó vẫn yêu cầu report đã persist

## Not In The Public Promise

- Delivery hoàn toàn autonomous không cần human approve
- Support runtime ngoài `Codex` và `Claude Code`
- Bất kỳ compatibility contract nào rộng hơn:
  - legacy config `workflow-contracts.config.json`
  - legacy state `.codex-workflow-pack.*`

Hai lớp legacy trên hiện vẫn được giữ để migration êm hơn, nhưng không nên coi đó là core public story của `v2.11.1`.

## Tương Thích Và Hoàn Tác

- Các command, flag, state file, output block SA/TA, block ownership, yêu cầu Node `>=18` và npm `>=9` hiện có vẫn tương thích.
- Giữ tarball v2.9.0 bất biến làm baseline rollback workflow (48 skill).
- Khôi phục tích hợp project bằng `update --rollback-context` trước khi hạ package về 2.9.0; xử lý xung đột và giữ các sửa đổi của người dùng.
- Candidate này không có migration database, API, event, deployment, user configuration hoặc global install live.

## Internal Or Maintainer Docs

Các tài liệu dưới đây không nên là entrypoint khi publish public:

- `memory-bank/`
- `skills/orchestration/codex-workflow-chain/references/workflow-overview.md`
- `skills/orchestration/codex-workflow-chain/references/implementation-blueprint.md`
- `skills/orchestration/codex-workflow-chain/references/target-architecture.md`
- `skills/orchestration/codex-workflow-chain/references/workflow-versioning.md`
- `packages/workflow-bundle/tests/fixtures/workflow-governance/`

## Excluded Working Assets

Các file dưới đây là working assets cục bộ, không phải source-of-truth:

- `.obsidian/`
- `docs/workflow-process.canvas`
- `docs/workflow-work-items.canvas`
- `docs/workflow-work-items.canvas.png`
- `docs/workflow-work-items.png`

## Publish Rule

- cho tới khi Release được phê duyệt, gọi `v2.11.1` là ứng viên phát hành thay vì public release hiện tại
- nếu nói về approval model, phải nêu rõ `agent proposes, human approves`
- không dùng tài liệu internal hoặc memory-bank làm public onboarding path

## Cập nhật phát hành 2.9.0

Bản 2.9.0 bổ sung hướng dẫn scenario tùy chọn (A1) và task contract JSON
opt-in với số nguyên `task_contract_version: 1` (A2). Validator kiểm tra ID,
dependency, đường dẫn file, cấu trúc lệnh kiểm chứng và ánh xạ acceptance criteria;
không thực thi các lệnh được ghi. YAML và scaffold mặc định vẫn được hỗ trợ.
Giữ 48 skill cho mỗi runtime, năm skill bảo trì, presentation adapter và CF-023.
SEC-01/SEC-02 nằm trong source Git; MCP và installer trực tiếp ngoài tarball workflow.
Tải tarball cùng SHA256SUMS trên GitHub Release; npm registry là kênh riêng.
Xem `docs/releases/workflow-bundle-v2.11.1.md` để biết bằng chứng và trạng thái phát hành.
Rollback dùng đúng gói 2.9.0/48 đã phát hành. Giữ nguyên artifact v1 và receipt đã ký.
Không dùng installer cũ ghi đè instructions đã tùy chỉnh. Bản 2.8.0
không hỗ trợ contract này. Không tự chuyển đổi hoặc ký lại artifact khi hạ cấp.

## Hành vi SessionStart kế thừa từ 2.10.1

Claude nhận briefing qua `hookSpecificOutput.additionalContext`; giới hạn 16 KiB được tính trên toàn bộ JSON envelope. JSON của CLI/Codex và hook checkpoint giữ nguyên. Sau khi cài CLI mới, chạy `wfc update --mode claude --project-root /duong/dan/project` cho từng project được chọn rồi mở session Claude mới. Chỉ cập nhật CLI chưa thay helper đã cài trong project.

## Briefing có giới hạn trong v2.11.1

Candidate giảm phần context tùy chọn theo cấu trúc trước khi serialize, không cắt chuỗi JSON. Định danh work item được chọn và tham chiếu handoff chính thống được giữ trong ngân sách; nếu trạng thái tối thiểu vẫn không vừa, kết quả báo fallback tường minh. CLI trực tiếp và checkpoint giữ hành vi hiện tại. Helper của bản đã phát hành v2.11.0 còn giới hạn cũ; sau khi nâng CLI phải cập nhật đúng project được chọn rồi mở phiên Claude mới. Xem [hồ sơ candidate](releases/workflow-bundle-v2.11.1.md#compatibility).
