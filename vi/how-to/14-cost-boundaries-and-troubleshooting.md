---
title: "Giới hạn chi phí, nâng cấp và câu hỏi thường gặp khi xử lý sự cố"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Giới hạn chi phí, nâng cấp và câu hỏi thường gặp khi xử lý sự cố

`pstack` đánh đổi thêm token và thời gian chờ thực tế để có subagent, bước xác minh độc lập và các hội đồng review đa model. Chạy toàn bộ workflow cho một bản sửa chỉ một dòng sẽ đốt quota và làm bạn chậm lại mà không mang lại lợi ích gì.

Hướng dẫn này cung cấp bốn ranh giới vận hành: khi nào nên bỏ qua hoặc thoát `/poteto-mode`, cách kiểm soát chi phí token và model, cách dùng `/poteto-help` để điều hướng không tốn chi phí thực thi và tra cứu FAQ xử lý sự cố, cùng những điểm cần kiểm tra khi nâng cấp lên `v0.15.51`.

## Khi nào không nên dùng `/poteto-mode` và cách thoát

Hãy để dành `/poteto-mode` cho các tác vụ thực sự cần xác minh chặt chẽ, lập kế hoạch nhiều bước hoặc các thay đổi tốn kém nếu phải hoàn tác. Hãy ở lại chat thông thường cho:

- **Các chỉnh sửa nhỏ, hiển nhiên**: sửa lỗi chính tả, chỉnh một dòng cấu hình đơn lẻ, đổi tên rõ ràng một chỗ hoặc format đơn giản.
- **Hỏi đáp thăm dò thuần túy**: kiểm tra cú pháp nhanh, tra cứu khái niệm hoặc đọc vài dòng mà không sửa code hay đưa ra kết luận kỹ thuật.

Nếu bạn khởi chạy `/poteto-mode` dưới dạng Custom Mode duy trì xuyên suốt (Option+Enter trên Mac, Alt+Enter trên Windows hoặc Use as Mode), hãy dùng một trong ba cách sau để thoát ra:

1. Thoát Custom Mode trên giao diện để quay lại chat thông thường.
2. Ở lại cùng phiên chat khi chuyển mục tiêu bằng cách nói `new task` để khớp với một Playbook mới, hoặc nói rõ với agent rằng lượt này không cần chế độ đó.
3. Để áp dụng quy trình chặt chẽ cho một lần duy nhất, hãy gửi `/poteto-mode` bằng phím Enter thông thường để nó chỉ gắn vào một tin nhắn và tự hết hiệu lực ở các lượt sau.

## Kiểm soát chi phí token và model

Chi phí token phát sinh thêm trong `pstack` đến từ các subagent và hội đồng review. Bạn có thể siết chi phí bằng bốn đòn bẩy trực tiếp:

1. **Giảm reasoning budget hoặc tách model giữa chat chính và worker**: Chạy lại `/setup-pstack` và chuyển từ budget mặc định `large` (`xhigh`) sang `medium` (`high`) hoặc `small` (`medium`). Giữ một model mạnh ở phiên chat chính kết hợp với các model nhanh, rẻ hơn cho vai trò code hoặc worker là cách phân bổ hợp lý.
2. **Rút ngắn danh sách hội đồng review**: Mỗi mục trong `arena runners` hoặc `interrogate reviewers` đều khởi tạo một subagent, kể cả các alias `auto` hay `inherit-parent`. Rút hội đồng ba model xuống còn hai sẽ cắt ngay một phần ba chi phí hội đồng.
3. **Dùng `auto` hoặc `inherit-parent` để bám theo model của chat chính**: Đặt các vai trò không trọng yếu thành `auto` hoặc `inherit-parent` sẽ bỏ qua ghi đè model riêng, giúp subagent chạy trên model của chat cha thay vì gọi một model nặng hơn.
4. **Giao các bước kiểm tra thường kỳ và `/swarm` cho tầng nhanh hơn**: Gán `swarm workers` sang tầng nhanh hơn (`flash` hoặc `flash_lite` trong Antigravity cho các lượt quét máy móc và kiểm tra hàng loạt) và giữ năng lực suy luận sâu cho debug nguyên nhân gốc và các quyết định kiến trúc.

```text
/setup-pstack Giảm budget mặc định xuống medium và rút gọn interrogate reviewers còn hai model nhưng vẫn giữ nguyên các override role code tùy chỉnh của tôi.
```

## Điều hướng không tốn chi phí thực thi và xử lý sự cố với `/poteto-help`

Khi bạn chưa chắc skill nào phù hợp hoặc cách cấu hình một workflow, hãy hỏi `/poteto-help` trước. Lệnh này trả về câu trả lời, một prompt có thể sao chép để dán ngay và một liên kết nguồn **mà không bắt đầu thực hiện công việc**, nhờ đó bạn không tốn token chạy workflow trước khi chốt kế hoạch.

```text
/poteto-help Tôi muốn review một PR nhỏ của đồng đội và kiểm chứng mức tăng tốc mà họ nêu ra. Tôi nên dùng hai lệnh nào? Chỉ đưa ra khuyến nghị và prompt, không bắt đầu chạy công việc.
```

Khi một lượt chạy gặp trục trặc hoặc cấu hình trên host hoạt động sai, hãy đối chiếu triệu chứng trong bảng FAQ này:

| Triệu chứng | Nguyên nhân | Cách khắc phục |
| --- | --- | --- |
| `/poteto-mode` ngừng áp dụng sau vài lượt | Đã khởi chạy bằng Enter thông thường nên chỉ gắn vào một tin nhắn duy nhất | Khởi chạy dưới dạng Custom Mode (Option+Enter trên Mac, Alt+Enter trên Windows), hoặc thêm tiền tố `/poteto-mode` trước mỗi tác vụ mới. |
| Một câu hỏi ngoài lề bị xử lý như bước tiếp theo của tác vụ trước | Vẫn đang nằm trong ngữ cảnh Playbook đang chạy | Nói `new task`, hoặc nêu rõ lượt này không cần chế độ đó. |
| Các lựa chọn model mới từ `/setup-pstack` không có tác dụng | Rule model chỉ được nạp khi mở phiên mới | Mở một phiên chat mới và chạy lại tác vụ. |
| Chi phí token cao hơn nhiều so với dự kiến | Reasoning budget cao hoặc hội đồng review quá rộng | Chạy lại `/setup-pstack` ở mức `medium` hoặc `small`, rút gọn danh sách hội đồng và bỏ qua `/poteto-mode` với các sửa đổi nhỏ. |
| Một skill không tự động nạp | Mọi skill trừ `/setup-pstack` đều đặt `disable-model-invocation: true` | Gõ tường minh `/<skill>`, hoặc để `/poteto-mode` gọi từ một bước trong Playbook. |
| Không tìm thấy `/poteto-mode` trong Claude Code | Claude Code đặt namespace cho lệnh plugin bằng một tiền tố | Dùng tiền tố `pstack:`, chẳng hạn `/pstack:poteto-mode` và `/pstack:setup-pstack`. |
| Rule model bị bỏ qua trong Antigravity | Antigravity không đọc `.mdc` và bỏ qua các rule thiếu `trigger: always_on` | Kiểm tra `~/.gemini/config/rules/pstack-models.md` có tồn tại và chứa `trigger: always_on` trong YAML frontmatter. |
| Các subagent song song ghi đè file của nhau | Nhiều writer dùng chung một thư mục làm việc | Cấp cho mỗi writer một Git worktree riêng, hoặc chạy chúng trong nhánh cô lập hay cloud workspace. |
| Lỗi file lock hoặc xung đột thư mục worktree | File lock cũ hoặc worktree sót lại từ lượt chạy bị ngắt | Chạy `git worktree list` để chắc chắn không còn phiên nào đang giữ nó, rồi dọn dẹp qua `worktree-cleanup` và `git worktree prune`. |
| Lượt chạy qua đêm vẫn hoạt động nhưng không hoàn thành gì | `/loop` được giao một khoảng thời gian thay vì điều kiện đạt/không đạt | Thay mục tiêu đếm giờ bằng một điều kiện hoàn thành kiểm tra được bằng lệnh (chẳng hạn test xanh và không còn caller cũ). |
| Câu trả lời tuyên bố thành công chỉ dựa trên build xanh | Vi phạm nguyên lý `prove-it-works` | Phản hồi: `Áp dụng prove-it-works và cho tôi xem output lệnh thực tế, luồng chạy thực hoặc trạng thái đã lưu.` |
| Subagent bị timeout hoặc cạn quota | Mảnh công việc quá lớn hoặc cạn quota model tầng cao nhất | Chia `/swarm` thành các mảnh nhỏ hơn, chạy lại `/setup-pstack` ở tầng thấp hơn, hoặc kiểm tra quota còn lại trước khi thử lại bước đó. |
| Antigravity tiêu thụ quota ở mức 4x | Thư mục `agents/` cấp cao nhất trong plugin kích hoạt mức tính quota 4x cho custom agent | Cài đặt qua [`pstack-all`](https://github.com/qiwihui/pstack-all) (`npx pstack-all --only agy --yes`), gói này bỏ thư mục `agents/` cấp cao nhất và điều tuyến subagent qua `self` và `research` tích hợp sẵn. |
| Muốn tắt phần chèn định tuyến `SessionStart` của `pstack-all` | Các gói hỗ trợ hook mặc định chèn chỉ dẫn định tuyến khi bắt đầu phiên | Thêm `session hook: off` vào bảng model của bạn hoặc đặt `PSTACK_SESSION_HOOK=off` (các override vai trò đã kiểm tra hợp lệ vẫn có hiệu lực). |

## Lưu ý nâng cấp và di chuyển cấu hình

Sau khi cập nhật plugin, hãy chạy nhanh bốn bước kiểm tra để xác nhận cấu hình cục bộ khớp với bản phát hành hiện tại:

1. **Kiểm tra phiên bản đã cài**: Xem `plugin.json` (`.antigravity-plugin/plugin.json` trong Antigravity) để xác nhận `v0.15.51`. Trong Claude Code, các marketplace bên thứ ba tắt tự động cập nhật theo mặc định; hãy bật tự động cập nhật hoặc chủ động cập nhật từ tab `/plugin` marketplace. Với các bản cài đa agent quản lý bằng [`pstack-all`](https://github.com/qiwihui/pstack-all), hãy chạy lại `npx pstack-all --yes` (hoặc `--only <ids>`) để đồng bộ bản cập nhật.
2. **Chạy lại `/setup-pstack` để chuyển đổi các rule cũ**: Các dòng `# budget: unlimited` cũ sẽ tự động chuyển sang `large` (không có vai trò nào chạy vượt mức `xhigh`). Các mục mặc định trước thời điểm `# defaults: 3` và các dòng vai trò đã ngừng dùng sẽ được dọn sạch trong khi các ghi đè có chủ đích của bạn vẫn được giữ nguyên.
3. **Kiểm tra đường dẫn rule của adapter từng host**: Cursor đọc `~/.cursor/rules/pstack-models.mdc` (`alwaysApply: true`), Claude Code đọc `~/.claude/rules/pstack-models.md` (`pstack-all` cũng đọc `.claude/pstack-models.md`), và Antigravity đọc `~/.gemini/config/rules/pstack-models.md` (với `trigger: always_on` và chỉ gồm bốn enum tầng `inherit`, `pro`, `flash`, `flash_lite`, tuyệt đối không dùng slug của Cursor; `pstack-all` kiểm tra `~/.gemini/config/pstack-models.md` trước). Codex và GitHub Copilot dưới `pstack-all` đọc lần lượt `${CODEX_HOME:-~/.codex}/pstack-models.md` và `${COPILOT_HOME:-~/.copilot}/pstack-models.md`.
4. **Mở một phiên mới để xác minh**: Bắt đầu một phiên chat mới sau khi ghi lại file rule và gửi một lượt kiểm tra `/poteto-help` trước khi bắt tay vào công việc thực tế.

## Đọc tiếp ở đâu

- Xem lại cách đóng khung prompt ngay từ đầu và điều hướng một dòng: [Khởi chạy `/poteto-mode`, tinh chỉnh prompt và điều hướng giữa chừng](./01-frame-prompts-and-steer.md)
- Tìm hiểu sâu về lazy loading, định tuyến model và các adapter đa nền tảng: [Kiến trúc, adapter và tự động hóa an toàn](../explanation/02-architecture-and-safe-automation.md)
- So sánh pstack với `/grill-me`, Superpowers, gstack và các workflow hướng spec: [So sánh `pstack` với các workflow kỹ thuật AI phổ biến](../explanation/03-comparing-ai-engineering-workflows.md)
- Tra cứu các thiết lập chuyên sâu và bảng thuật ngữ: [Tham khảo chuyên sâu, thiết lập đa nền tảng và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md)
