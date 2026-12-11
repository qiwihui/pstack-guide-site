---
title: "Kiến trúc, adapter và tự động hóa an toàn"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/vi/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/vi/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Kiến trúc, adapter và tự động hóa an toàn

Hiểu cách `pstack` vận hành bên dưới xoay quanh ba ý chính: cách bộ định tuyến bảo vệ context window hữu hạn, cách phân tuyến model và adapter cho từng công cụ chủ giúp workflow chạy đồng nhất trên nhiều nền tảng, và vì sao bộ nhớ kỹ thuật phải nằm ngay trong codebase trước khi có thể tự động hóa không cần giám sát một cách an toàn.

## Bộ định tuyến tải lười `/poteto-mode` và cô lập subagent

Bản `pstack` v0.15.51 cục bộ đi kèm 60 thư mục skill (36 skill tác vụ và 24 quy tắc `principle-*`), 22 Playbook và 2 agent tích hợp sẵn. Nếu nạp sẵn toàn bộ vào mọi cuộc hội thoại, khả năng suy luận sẽ giảm sút theo hai cách: các quy tắc không liên quan tranh giành sự chú ý, còn mã nguồn thật và log lỗi thì bị nén mất quá sớm. Đó chính xác là lỗi mà `guard-the-context-window` ngăn chặn.

Để tránh phình ngữ cảnh như vậy, `/poteto-mode` đóng vai trò một bộ định tuyến gọn nhẹ chỉ dài khoảng một trăm dòng:

- **Mặc định im lặng**: Ngoài `/setup-pstack`, các skill đều khai báo `disable-model-invocation: true`, nên việc cài plugin không chèn thêm gì vào các lượt chat thông thường. Quy tắc chỉ được nạp khi bạn gọi trực tiếp một skill hoặc khi Playbook đang khớp đi tới bước đó.
- **Một lượt hay duy trì xuyên phiên**: Nhấn Enter với `/poteto-mode` chỉ gắn bộ định tuyến vào một tin nhắn rồi nhạt dần ở các lượt sau. Khởi chạy ở dạng Custom Mode (Option+Enter trên Mac, Alt+Enter trên Windows, hoặc Use as Mode) sẽ giữ bộ định tuyến hoạt động xuyên suốt các lượt cho đến khi bạn thoát; gõ `new task` giữa cuộc hội thoại sẽ khớp lại một Playbook mới.
- **Ranh giới bốn lớp rõ ràng**: Bộ định tuyến chỉ mang theo chỉ mục điều kiện kích hoạt một dòng cho 24 nguyên tắc. Nó chỉ đọc toàn bộ file nguyên tắc khi điều kiện tương ứng nổ ra (chẳng hạn đọc `attack-the-premise` sau hai lần thử thất bại trên cùng một giả thuyết) và chỉ trích dẫn những nguyên tắc thực sự đã đọc trong lượt chạy đó.

| Thành phần | Số lượng và đường dẫn | Trách nhiệm cốt lõi | Thời điểm vào ngữ cảnh |
| --- | --- | --- | --- |
| Playbook | 22 file trong `poteto-mode/playbooks/` | Quy định thứ tự bước và cổng kiểm chứng | Chỉ nạp 1 file khớp nhất vào checklist |
| Principle | 24 thư mục dưới `principle-*` | Ràng buộc đánh đổi kỹ thuật và bằng chứng | Chỉ mục một dòng trong router; nạp đầy đủ khi kích hoạt |
| Skill | 36 thư mục skill độc lập | Đóng gói thao tác chuyên biệt như review hay thiết kế | Nạp khi gọi trực tiếp hoặc đến bước trong Playbook |
| `poteto-agent` | Subagent tích hợp sẵn trong `agents/` | Xử lý phần việc nặng trong luồng cô lập | Khởi chạy khi ủy quyền khảo sát, sửa code hoặc review |

Luồng chính và `poteto-agent` tạo thành một ranh giới hai lớp. Các subagent thông thường không nhìn thấy chuẩn của các slash command nên rất dễ đi chệch hướng. `poteto-agent` mở đầu bằng chỉ thị ở dòng đầu tiên yêu cầu đọc `worker.md`, nạp `SKILL.md` của `poteto-mode` cùng các quy tắc adapter của công cụ chủ, rồi mới đọc các nguyên tắc nhánh khi cần. Với log lớn, quét nhiều file hoặc review song song, luồng cha truyền đường dẫn file thay vì dán toàn bộ nội dung thô, và subagent chỉ trả về kết luận gọn cùng bằng chứng. Mặc định mỗi tác vụ mới khởi chạy một subagent mới, chỉ tái sử dụng worker cũ khi cần giữ lại các chỉnh sửa chưa commit, một workspace cô lập hoặc một tiến trình đang chạy.

## Phân tuyến model theo vai trò và adapter đa nền tảng

Chạy mọi bước trên tầng suy luận sâu nhất sẽ làm chậm các lượt kiểm tra hàng loạt và đội chi phí token, trong khi dùng model nhẹ cho mọi thứ lại dễ làm gãy các tác vụ kiến trúc và debug phức tạp. `/setup-pstack` ánh xạ 9 vai trò (đánh dấu `# defaults: 3`) thành ba nhóm: 5 vai trò kỹ thuật và phán đoán cốt lõi (`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 3 vai trò review đa model và chấm chéo (`arena runners`, `interrogate reviewers`, `arena cross-judge pool`), cùng 1 vai trò thực thi và kiểm chứng lặp lại (`swarm workers`).

Ba mức ngân sách (`large` ở mức `xhigh`, `medium` ở mức `high`, `small` ở mức `medium`) giới hạn trần mọi vai trò ở `xhigh` và dịch chuyển mức suy luận theo thang `xhigh > high > medium > low`. Nhóm chấm chéo (`arena cross-judge pool`) chọn theo thứ tự danh sách một nhà cung cấp khác với model cha (model từ cùng một nhà cung cấp không bao giờ chấm chéo lẫn nhau). Các vai trò đặt là `inherit-parent` hoặc `auto` sẽ đi theo model của luồng chat cha và không bao giờ làm giám khảo.

Vì các skill của `pstack` được viết theo tên công cụ của Cursor, một lớp adapter cho từng công cụ chủ (harness) sẽ chuyển đổi tên tool, trường cấu hình model và các tính năng đặc thù qua lại giữa các nền tảng:

| Hạng mục chuyển đổi | Cursor (chuẩn gốc) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| Cú pháp lệnh | Không có tiền tố, như `/poteto-mode` | Có tiền tố `pstack:`, như `/pstack:poteto-mode` | Không có tiền tố, như `/poteto-mode` |
| File quy tắc model | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (cần `trigger: always_on`) |
| Chọn model | Tên slug chính xác hoặc `inherit-parent`/`auto` | Ánh xạ qua adapter của Claude Code | Bốn enum tầng `inherit`, `pro`, `flash`, `flash_lite` (không dùng slug Cursor) |
| Subagent và cô lập | `Task`, `poteto-agent`, `environment: "cloud"` | Ánh xạ qua adapter của Claude Code | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` hoặc `"share"` |
| Tính năng riêng từng host | `/loop`, Bugbot, Automations tích hợp sẵn | In ghi chú bỏ qua một dòng rồi đi tiếp | In `Skipped in Antigravity:` cho Automations hoặc kiểm tra Bugbot không có sẵn; dùng `gh` cho PR |

Việc hạ cấp có chủ đích giúp cùng một quy trình kỹ thuật vận hành xuyên suốt trên nhiều nền tảng host. Các năng lực có cơ chế tương đương được ánh xạ gọn gàng (như `gh pr create` trong Antigravity và các agent review độc lập được cấp prompt theo vai trò), còn các bước gắn chặt với một nền tảng riêng biệt sẽ bỏ qua minh bạch mà không làm kẹt workflow.

Để phân phối workflow này sang thêm nhiều runtime agent khác mà không sửa file gốc, [`pstack-all`](https://github.com/qiwihui/pstack-all) sao chép nguyên bản `cursor/plugins/pstack` (60 Skill và 2 Agent) và dựng năm gói đích từ các adapter độc lập: `claude-code`, `antigravity`, `codex`, `copilot` và thư mục dùng chung `~/.agents/skills/` (`skills`). Các harness hỗ trợ hook đều đóng gói kèm script `SessionStart` để chèn chỉ dẫn định tuyến `poteto-mode` và kiểm tra hợp lệ các override trong bảng model bằng POSIX `awk`. Vì Antigravity tính quota ở mức 4x đối với custom agent nằm dưới `agents/` của plugin, gói Antigravity bỏ thư mục `agents/` ở cấp cao nhất, chuyển prompt của agent sang `references/agents/` và điều tuyến subagent qua `self` và `research` tích hợp sẵn.

## Codebase như bộ nhớ bền vững và bốn giai đoạn tới tự động hóa an toàn

Cửa sổ chat chỉ mang tính tạm thời. Chỉ cần mở luồng mới, nén ngữ cảnh hoặc khởi chạy các worker song song, mọi lời nhắc bằng miệng sẽ biến mất và các agent mới sẽ sao chép y nguyên bất kỳ đoạn code nào gần đó mà chúng mở ra. Theo nguyên tắc `encode-lessons-in-structure`, bộ nhớ kỹ thuật bền vững nằm trong năm vật mang ngay trong repo: các bước kiểm tra kiến trúc và kiểm tra tĩnh, các skill kiểm chứng nội bộ dự án, bộ skill và bảng quy tắc đã tinh chỉnh, các script điều khiển dùng lại được xây dựng theo `build-the-lever`, và nhật ký `decisions.tsv` có thể kiểm toán.

Chạy vòng lặp qua đêm trước khi repo có khả năng tự kiểm chứng chỉ làm nhân đôi khối lượng làm lại. Tự động hóa không cần giám sát một cách an toàn đòi hỏi phải đi tuần tự qua bốn giai đoạn:

1. **Kiểm chứng trực tiếp**: Tự mình đi hết luồng thực tế hoặc giám sát một agent chạy end-to-end trước để nắm rõ đầu ra thật và tín hiệu lỗi trông như thế nào, tuyệt đối không đánh tráo bằng một bản build xanh hay dữ liệu mock thuần túy.
2. **Workflow tái hiện được**: Cung cấp cho agent chính xác các tín hiệu kiểm chứng mà bạn dựa vào bằng cách đóng gói các bước kiểm tra thành một skill kiểm chứng cục bộ hoặc một CLI điều khiển nhỏ (`build-the-lever`) để mỗi bước tự chứng minh kết quả.
3. **Codebase làm bộ nhớ chung**: Khóa các lỗi lặp lại vào hệ thống kiểu dữ liệu, quy tắc lint và ranh giới module, đồng thời xóa bỏ code cũ dễ gây hiểu nhầm để việc bàn giao không bao giờ phụ thuộc vào lịch sử chat. Xem [Chuẩn mực nhóm và custom skill](../how-to/13-team-standards-and-custom-skills.md) để nắm từng bước cụ thể.
4. **Tự động hóa an toàn không cần giám sát**: Chỉ sau khi ba giai đoạn đầu đã vững mới chạy các vòng lặp qua đêm hoặc hàng đợi với điều kiện kết thúc kiểm chứng được. Kết hợp chúng với `make-operations-idempotent` (đọc trạng thái hiện tại trước khi áp dụng delta, hoán đổi file nguyên tử, dọn khóa treo cũ) để sự cố và lượt thử lại đều hội tụ về một trạng thái hợp lệ duy nhất. Xem [Chạy tự động qua đêm, tạm dừng và bàn giao](../how-to/12-overnight-and-handover.md) để lấy đúng mẫu prompt.

## Bước tiếp theo

- Xem lại vì sao kiểm chứng phải đi trước mở rộng song song: [Vì sao cần kiểm chứng trước khi mở rộng song song](./01-why-verification-precedes-scale.md)
- Áp dụng vòng lặp qua đêm, tạm dừng và bàn giao vào thực tế: [Chạy tự động qua đêm, tạm dừng và bàn giao](../how-to/12-overnight-and-handover.md)
- Mã hóa các lỗi lặp lại vào cấu trúc repo và custom skill: [Chuẩn mực nhóm và custom skill](../how-to/13-team-standards-and-custom-skills.md)
- Kiểm tra giới hạn chi phí, tiêu chí thoát và hỏi đáp xử lý sự cố: [Giới hạn chi phí, nâng cấp và xử lý sự cố](../how-to/14-cost-boundaries-and-troubleshooting.md)
- So sánh pstack với `/grill-me`, Superpowers, gstack và các workflow dựa trên spec: [So sánh pstack với các workflow kỹ thuật AI phổ biến](./03-comparing-ai-engineering-workflows.md)
