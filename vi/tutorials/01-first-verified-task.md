---
title: "Bắt đầu nhanh: cài đặt, cấu hình và chạy task đầu tiên được kiểm chứng"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần I · Khởi đầu & Tư duy cốt lõi"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/vi/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/vi/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Bắt đầu nhanh: cài đặt, cấu hình và chạy task đầu tiên được kiểm chứng

Khi mới dùng AI để viết code, AI thường sửa xong một file rồi báo hoàn thành. Đôi khi nó chỉ kiểm tra code biên dịch được hay không, còn endpoint thì vẫn lỗi khi gặp request thật. `pstack` áp đặt một workflow mặc định: xác định data structure trước, giữ thay đổi ở mức tối thiểu, và kiểm chứng code trong môi trường chạy thật. Bài hướng dẫn này đi qua ba việc: cài plugin, cấu hình ngân sách model với `/setup-pstack`, và chạy task API đầu tiên được kiểm chứng bằng `/poteto-mode`.

## Bước 1: cài đặt plugin `pstack`

Chọn các bước cài đặt tương ứng với công cụ bạn đang dùng. Nếu bạn dùng Antigravity, Codex, GitHub Copilot, Gemini CLI hoặc muốn dùng một trình cài đặt duy nhất cho nhiều agent, hãy dùng CLI không phụ thuộc ngoài [`pstack-all`](https://github.com/qiwihui/pstack-all) (Node >= 20). Nếu bạn muốn thêm các công cụ dọn code và điều khiển terminal hoặc UI (`/deslop`, `control-cli`, `control-ui`), bạn có thể cài thêm plugin đi kèm `cursor-team-kit` sau khi hoàn tất.

- **Cài đặt đa nền tảng một bước (khuyên dùng cho môi trường nhiều agent)**: Phân phối toàn bộ 60 Skill gốc và các hook định tuyến tự động `SessionStart` đã chuyển đổi qua [`pstack-all`](https://github.com/qiwihui/pstack-all) trên npm. Mặc định `--yes` bỏ qua `skills` (`~/.agents/skills/`) để Codex không nạp trùng mỗi Skill hai lần cùng plugin gốc:

```bash
npx pstack-all                  # chọn tương tác các công cụ chủ đã phát hiện
npx pstack-all --list           # hiển thị các harness hỗ trợ và CLI đã phát hiện
npx pstack-all --yes            # cài đặt tự động vào tất cả CLI host đã phát hiện
npx pstack-all --only agy --yes # chỉ cài gói chuyển đổi cho Antigravity
```

- **Cursor**: Gõ `/add-plugin pstack` vào ô chat rồi nhấn Enter để cài đặt, hoặc thêm `qiwihui/pstack-all` làm plugin marketplace.
- **Claude Code**: Cài từ marketplace chính thức bên dưới, hoặc qua [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all) (`/plugin marketplace add qiwihui/pstack-all` rồi `/plugin install pstack@pstack-all`) để có sẵn hook tự động định tuyến `SessionStart`:

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Trong Claude Code, lệnh của plugin có kèm prefix. Bạn cần gõ `/pstack:setup-pstack` thay cho `/setup-pstack`, và `/pstack:poteto-mode` thay cho `/poteto-mode`. Ngoài ra, Claude Code mặc định tắt tự động cập nhật cho marketplace bên thứ ba. Hãy chạy `/plugin`, mở tab **marketplaces**, chọn `cursor-plugins` và bật **enable auto-update**. Bạn cũng có thể cập nhật thủ công bằng lệnh `claude plugin update pstack@cursor-plugins`.

- **Antigravity**: Khuyên dùng `npx pstack-all --only agy --yes` (hoặc `agy plugin install ./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`). Gói này bỏ thư mục `agents/` ở cấp cao nhất và điều tuyến subagent qua `self` và `research` tích hợp sẵn để tránh cơ chế tính quota 4x của Antigravity đối với custom agent trong plugin, đồng thời kèm sẵn hook định tuyến `SessionStart`. Thư mục plugin nằm tại `~/.gemini/config/plugins/pstack` ở mức global hoặc `.agents/plugins/pstack` theo workspace; sau khi cài đặt, bạn gõ thẳng `/setup-pstack` hoặc `/poteto-mode` mà không cần prefix.
- **Codex**: Chạy `codex plugin marketplace add qiwihui/pstack-all` rồi `codex plugin add pstack@pstack-all` (hoặc `npx pstack-all --only codex --yes`). Gọi skill bằng `$pstack:<name>` hoặc `/skills`.
- **GitHub Copilot (CLI và App)**: Chạy `copilot plugin marketplace add qiwihui/pstack-all` rồi `copilot plugin install pstack@pstack-all` (hoặc `npx pstack-all --only copilot --yes`). Nạp skill bằng tên trần hoặc `/pstack:<name>`.
- **Thư mục dùng chung `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent)**: Chạy `npx pstack-all --only skills --yes` (thêm `--workspace <dir>` cho `<dir>/.agents/skills/`). Đích này không có hook `SessionStart`, nên cần gọi `poteto-mode` tường minh hoặc ghi chỉ dẫn cố định trong `AGENTS.md` hoặc `GEMINI.md`.

## Bước 2: chạy `/setup-pstack` để cấu hình model và reasoning budget

Sau khi cài plugin, nhập `/setup-pstack` vào ô chat (hoặc `/pstack:setup-pstack` trong Claude Code). Lệnh này sẽ tự phát hiện các model khả dụng trong phiên làm việc và ghi ra một file rule global để ánh xạ từng vai trò kỹ thuật sang một tier model.

Quá trình thiết lập xoay quanh hai khái niệm: **reasoning budget** và **phân bổ vai trò**:

- **Reasoning budget**: Thiết lập số bước suy luận mà model thực hiện trước khi xuất ra code hoặc kết luận. Budget càng cao thì quyết định càng ổn định, nhưng thời gian chờ lâu hơn và tốn nhiều token hơn. `/setup-pstack` cung cấp ba mức: `large` (tương ứng mức suy luận `xhigh`, khớp với mặc định tích hợp sẵn), `medium` (giảm một bậc xuống `high`), và `small` (giảm hai bậc xuống `medium`). Trong lần chạy đầu tiên, hãy bắt đầu với `large` hoặc `medium`.
- **Phân bổ vai trò**: `pstack` không dùng chung một cấu hình cho mọi việc. Hệ thống chia công việc thành bốn nhóm vai trò: nhóm thực thi trực tiếp viết code và sửa lỗi (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), nhóm `judgment and prose` phụ trách giải thích và ra quyết định, nhóm `swarm workers` xử lý các tác vụ chỉnh sửa hoặc kiểm tra hàng loạt có tính lặp lại, và các hội đồng review nơi nhiều model đối chiếu hoặc kiểm tra chéo đầu ra (`arena runners`, `arena cross-judge pool`, `interrogate reviewers`).

Đường dẫn cấu hình và cú pháp sẽ khác nhau tùy công cụ. Cursor ghi file `~/.cursor/rules/pstack-models.mdc` với `alwaysApply: true`, dùng tên model cụ thể hoặc `inherit-parent` hay `auto` để bám theo model đang mở trong chat. Claude Code ghi file `~/.claude/rules/pstack-models.md` (`pstack-all` cũng đọc `.claude/pstack-models.md` và `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`). Antigravity ghi file `~/.gemini/config/rules/pstack-models.md` với header `trigger: always_on` (`pstack-all` đọc `~/.gemini/config/pstack-models.md` trước rồi mới lùi về đường dẫn rules này), và dùng bốn giá trị tier: `inherit`, `pro`, `flash`, và `flash_lite`. Khi dùng `pstack-all`, Codex đọc `${CODEX_HOME:-~/.codex}/pstack-models.md` và GitHub Copilot đọc `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.

**Những gì sẽ diễn ra tiếp theo**:

1. Agent quét môi trường để tìm tên hoặc tier model khả dụng, đồng thời cảnh báo các trường đã lỗi thời nếu phát hiện file rule cũ.
2. Agent hỏi bạn qua hộp thoại hoặc tin nhắn về mức reasoning budget (`large`, `medium`, hoặc `small`) và xác nhận có tạo bảng ánh xạ vai trò mặc định hay không.
3. Sau khi bạn xác nhận, agent ghi file rule global và file này sẽ có hiệu lực trong mọi hội thoại mới. Bạn có thể chạy lại `/setup-pstack` bất cứ lúc nào để cập nhật.
4. Cuối cùng, agent có thể hỏi bạn có muốn tạo một verification Skill cho repo hiện tại bằng `/create-verification-skill` hoặc `/create-formal-verification-skill` không. Hãy bỏ qua bước này ở lần chạy đầu và bổ sung sau khi task đầu tiên đã thành công.

## Bước 3: chạy task đầu tiên được kiểm chứng với `/poteto-mode`

Khi model đã được cấu hình xong, bạn có thể bắt đầu task phát triển thực tế đầu tiên. Gõ `/` vào ô chat, chọn `/poteto-mode`, rồi viết yêu cầu ngay phía sau. Trong Cursor, nhấn `Option+Enter` trên Mac hoặc `Alt+Enter` trên Windows để ghim `/poteto-mode` cho toàn bộ cửa sổ hội thoại. Nếu chỉ nhấn `Enter`, lệnh sẽ chỉ áp dụng cho riêng tin nhắn đó.

Prompt dưới đây mô tả một task backend API nhỏ cho lần chạy đầu tiên. Prompt này yêu cầu agent phải khởi động local server sau khi sửa code và dùng `curl` kiểm thử cả request hợp lệ lẫn request lỗi:

```text
/poteto-mode Thêm query parameter overdue=true vào endpoint GET /api/tasks của task service chạy local. Chỉ trả về các task chưa hoàn thành có thời hạn sớm hơn thời điểm hiện tại, và trả về 400 nếu overdue nhận giá trị không hợp lệ. Xác nhận data structure trước, thêm behavior test, sau đó khởi động local server rồi chạy curl cho cả request hợp lệ lẫn case lỗi 400, và dán kết quả thực tế vào đây.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Nhắc lại mục tiêu và lập checklist.** Agent sẽ không lao ngay vào sửa file. Nó xác nhận mục tiêu cùng phạm vi nhỏ nhất cần thiết trong một đến hai câu, khớp với Playbook `feature`, và liệt kê các bước thực hiện.
2. **Xác định cấu trúc và kiểm tra biên trước.** Theo `foundational-thinking`, agent sẽ chỉ rõ data structure cho query parameter và các trường lọc task trước khi viết code. Theo `boundary-discipline`, nó kiểm tra tính hợp lệ của `overdue` ngay tại biên endpoint và trả về 400 lập tức nếu giá trị sai, thay vì đẩy dữ liệu lỗi đi sâu vào logic bên trong.
3. **Sửa tối thiểu và viết behavior test.** Theo `laziness-protocol`, agent giữ phần chỉnh sửa gọn nhất có thể và bỏ qua việc refactor không liên quan. Theo `test-behavior-not-implementation`, nó bổ sung các behavior test cho endpoint bao phủ ba kết quả bên ngoài: trả về các task quá hạn chưa hoàn thành, loại bỏ các task đã hoàn thành hoặc chưa quá hạn, và trả về 400 với tham số không hợp lệ.
4. **Chạy server để lấy bằng chứng thực tế.** Theo `prove-it-works`, agent không được phép kết thúc chỉ bằng câu nói rằng test hay biên dịch đã pass. Nó phải khởi động local server, chạy `curl` với cả input hợp lệ lẫn không hợp lệ, và dán lại mã trạng thái HTTP cùng JSON payload thực tế cho bạn.

## Bước 4: kiểm chứng đầu ra và giới hạn sử dụng

Khi nhận được phản hồi cuối cùng, hãy kiểm tra ba điểm sau để chắc chắn kết quả đạt chuẩn:

- **Có bằng chứng thực thi thực tế.** Phản hồi phải hiển thị kết quả chạy test sau lần sửa cuối cùng, kèm phản hồi `curl` nguyên bản cho cả truy vấn hợp lệ và case lỗi 400.
- **Diff nằm gọn trong phạm vi.** Chạy `git diff` để kiểm tra xem thay đổi có chỉ động vào các file phục vụ query `overdue` và phần test của nó hay không, không có lớp tương thích thừa hay comment lạc đề.
- **Các nguyên tắc áp dụng được nêu rõ.** `/poteto-mode` sẽ gọi tên các nguyên tắc đã định hướng phiên chạy và giải thích từng nguyên tắc đã làm thay đổi quyết định nào, giúp bạn thấy liệu có bước kiểm chứng nào bị bỏ qua hay không.

Hãy lưu ý một giới hạn khi bắt đầu dùng `pstack`: `/poteto-mode` sẽ khởi tạo subagent và áp đặt đầy đủ các cổng kiểm chứng, nên lượng token tiêu thụ sẽ cao hơn một lượt chat thông thường. Với những chỉnh sửa nhỏ, rõ ràng như sửa lỗi chính tả hay đổi một dòng chữ, hãy dùng chat thường và dành `/poteto-mode` cho các công việc cần độ chặt chẽ cao. Xem [Kiểm soát chi phí, giới hạn và xử lý sự cố](../how-to/14-cost-boundaries-and-troubleshooting.md) để biết cách tinh chỉnh budget và khắc phục sự cố.

Nếu về sau bạn chưa chắc lệnh nào phù hợp với một task cụ thể, hãy gõ `/poteto-help` và mô tả việc bạn muốn làm. Lệnh này sẽ chọn Skill tương ứng và đưa ra prompt để bạn sao chép rồi chạy ngay.

## Bước tiếp theo

- Theo dõi toàn bộ quy trình phát triển một tính năng xuyên nhiều module, từ thống nhất ngữ cảnh và làm prototype dùng một lần cho tới khi merge PR, tại [Đi qua quy trình phát triển tính năng end-to-end từ ngữ cảnh đến khi merge PR](02-end-to-end-feature-walkthrough.md).
- Tìm hiểu cách viết prompt có thể kiểm chứng, tra cứu `/poteto-help` và điều hướng giữa chừng tại [Khởi động `/poteto-mode`, mài sắc prompt và điều hướng giữa chừng](../how-to/01-frame-prompts-and-steer.md).
- Đọc lý do `pstack` siết chặt kiểm chứng ở mức một agent trước khi mở rộng chạy song song tại [Vì sao kiểm chứng phải đi trước mở rộng quy mô](../explanation/01-why-verification-precedes-scale.md).
