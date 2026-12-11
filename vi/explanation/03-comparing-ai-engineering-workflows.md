---
title: "So sánh pstack với các quy trình kỹ thuật AI phổ biến"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/vi/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/vi/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# So sánh `pstack` với các quy trình kỹ thuật AI phổ biến

Khi một nhóm vượt qua giai đoạn gõ prompt rời rạc trên khung chat, câu hỏi tiếp theo là bộ khung điều phối kỹ thuật (engineering harness) nào mang lại kết quả ổn định nhất. Bên cạnh `pstack`, nhiều quy trình mã nguồn mở khác cũng được dùng rộng rãi: `mattpocock/skills` của Matt Pocock (xoay quanh `/grill-me`), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin`, và các công cụ định hướng theo đặc tả (spec-driven) như `github/spec-kit` và `BMAD-METHOD`.

Tất cả đều bác bỏ kiểu vibe coding thiếu kiểm soát, nhưng mỗi hệ thống lại tối ưu cho một nút thắt khác nhau và lưu giữ bài học theo cách riêng. Hiểu rõ thế mạnh của từng quy trình giúp bạn dễ quyết định khi nào nên dùng riêng `pstack` và khi nào nên kết hợp ưu điểm giữa các công cụ.

## Tổng quan sáu quy trình phổ biến

| Framework | Điểm vào và lệnh đặc trưng | Giai đoạn mạnh nhất | Cách lưu giữ bài học | Phù hợp nhất với |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | Bộ định tuyến đơn `/poteto-mode` nạp 22 Playbook, 36 Skill và 24 Principle | Bằng chứng runtime, debug/profile hệ thống đang chạy (brownfield), review đa model (`/interrogate`, `/arena`), TLA+/Lean 4 | Thang 4 tầng `/correct`: ưu tiên cấu trúc code, kiểu dữ liệu và test trước; quy tắc dạng văn bản xếp cuối | Codebase hiện có phức tạp, cần bàn giao độ tin cậy cao, nhóm cần xử lý bug, hiệu năng, refactor và chạy xuyên đêm trong một hệ thống |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | Phỏng vấn trước khi viết code theo cây quyết định kèm phương án gợi ý cho tới khi không còn điểm mơ hồ | `/grill-with-docs` ghi lại các ADR và bảng thuật ngữ vào repo | Đặc tả còn mơ hồ và ranh giới API chưa chốt, cần thống nhất rõ ràng trước khi lập trình |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | Cổng quy trình cứng: tác vụ nguyên tử 2 đến 5 phút, mỗi tác vụ một subagent mới, TDD đỏ-xanh nghiêm ngặt | Các skill Markdown dạng module và review hai bước (tuân thủ spec trước, chất lượng code sau) | Repo có sẵn nền tảng test tốt, nơi kỷ luật TDD chặt chẽ giúp ngăn agent bỏ qua bước viết test |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | Định khung sản phẩm/CEO kết hợp daemon Chromium chạy liên tục (`/browse`) để QA giao diện đầu-cuối trực tiếp | Lệnh `SKILL.md` theo vai trò và quy trình ship PR/CHANGELOG dựa trên bằng chứng | Startup Web/SaaS ưu tiên kiểm chứng ở mức trình duyệt và tốc độ phát hành nhanh |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | Vòng lặp tích lũy sau tác vụ nhằm ghi lại bài học để các lần lập kế hoạch sau tự động kéo ra dùng | Ghi chú có chỉ mục YAML trong `docs/solutions/` cùng các file hướng dẫn của repo | Repo sản phẩm dài hạn muốn tri thức tổ chức có thể tìm kiếm và tích lũy theo thời gian |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); nhóm agile đa vai trò (BMAD) | Phát triển dựa trên đặc tả (SDD), bắt buộc duyệt bản thiết kế hình thức trước khi sinh code | Tạo tác đặc tả Markdown có đánh phiên bản hoặc bản thiết kế agile bằng YAML | Module xây mới từ đầu 0-to-1, chuẩn hóa đa công cụ trên hơn 40 trợ lý AI (Spec Kit), hoặc mô phỏng đủ vai trò agile (BMAD) |

## Phân tích sâu: mỗi quy trình khác `pstack` ở điểm nào

### 1. So với `/grill-me` của Matt Pocock (`mattpocock/skills`)

Cả hai hệ thống đều nhắm vào cùng một lỗi gốc: để agent viết code trước khi kỳ vọng được làm rõ.

`/grill-me` đi theo một cây quyết định sắp xếp theo thứ tự phụ thuộc. Nó theo dõi ranh giới các quyết định hiện tại, chỉ hỏi những câu có điều kiện tiên quyết đã chốt và kèm sẵn câu trả lời gợi ý cho từng mục, giúp người và agent loại bỏ các giả định ngầm trước khi chạy `/to-spec` và `/to-tickets`.

`pstack` cũng có bước định khung trước khi viết code thông qua `/in-your-own-words`, `/sharpen`, `/reframe` và thiết kế hợp đồng (contract design), nhưng vạch ranh giới rõ cho các lựa chọn kỹ thuật: bất cứ điều gì có thể kiểm chứng bằng thực nghiệm nên được thử qua một prototype tối giản thay vì tranh luận qua lại trong khung chat, chỉ giữ lại các quyết định thuần túy về sản phẩm cho con người, rồi dồn phần lớn độ chặt chẽ vào kiểm chứng lúc runtime và review đối kháng.

Hai quy trình này kết hợp rất gọn: chạy `/grill-me` trước khi hành vi sản phẩm còn mơ hồ, rồi chuyển bản đặc tả đã chốt sang `/poteto-mode` để triển khai, kiểm chứng và bàn giao PR.

### 2. So với `obra/superpowers`

Cả hai framework đều cô lập ngữ cảnh bằng subagent, dùng branch `git worktree` và lập kế hoạch trước khi sửa code. Điểm khác biệt chính nằm ở mức độ cứng nhắc của TDD và độ mịn khi chia tác vụ.

`superpowers` đặt TDD đỏ-xanh làm quy tắc bất khả xâm phạm (viết code sản phẩm trước khi có test fail đồng nghĩa phải xóa đi làm lại từ đầu) và chẻ công việc thành các tác vụ 2 đến 5 phút do từng subagent mới thực thi độc lập dưới quy trình review hai tầng: đúng spec và chất lượng code.

`pstack` với `/tdd` chọn nguyên tắc "thà không thêm test mới còn hơn viết một test dở": viết test fail trước khi có sẵn bộ test cục bộ gọn nhẹ, nhưng bỏ qua các unit test dùng mock dễ gãy ở những nhánh khung nặng hoặc luồng UI để ưu tiên script kiểm chứng runtime thật (`/create-verification-skill`), đi kèm profiling (`trace-forensics`) và biểu đồ trạng thái hình thức (TLA+ / Lean 4).

### 3. So với `garrytan/gstack`

Cả hai đều từ chối coi "biên dịch sạch lỗi" là vạch đích và yêu cầu bằng chứng chạy thật lúc runtime trước khi ship.

`gstack` đóng gói các vai trò kỹ thuật trong startup (`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`) cùng một daemon trình duyệt chạy liên tục tại chỗ (`/browse`), mang lại cho các nhóm Web và SaaS một quy trình QA trên trình duyệt dùng được ngay.

`pstack` giữ vị thế trung lập với môi trường thực thi như một harness kỹ thuật tổng quát: nó tích hợp kiểm tra trình duyệt khi dự án cần, đồng thời bao phủ luôn profiling độ trễ tầng thấp, chứng minh tính đồng thời hình thức và thực thi tự động nhiều giờ liền không cần giám sát.

### 4. So với `EveryInc/compound-engineering-plugin`

Cả hai đều mặc định trí nhớ hội thoại sẽ mất giữa các phiên làm việc và nhất quán phải ghi ngược bài học vào repository.

`compound-engineering` nổi bật với `/ce-compound` như một bước đóng phiên tường minh, ghi các ghi chú có cấu trúc kèm metadata YAML vào `docs/solutions/` và cập nhật file quy tắc để các lần chạy `/ce-plan` sau truy xuất lại các bản sửa lỗi liên quan.

`pstack` dùng `/correct` theo cấu trúc phân cấp bốn tầng, ưu tiên thay đổi cấu trúc code, ràng buộc kiểu dữ liệu, test và script tất định trước, coi quy tắc viết bằng văn bản cho AI đọc là giải pháp cuối cùng. Một bên tập trung vào tài liệu đội ngũ dễ tra cứu; bên còn lại tập trung vào cơ chế ngăn lỗi ngay trong code.

### 5. So với `github/spec-kit` và `BMAD-METHOD`

Cả hai đại diện cho trường phái định hướng theo đặc tả, thay thế việc chat ngẫu hứng bằng các pha dựng bản thiết kế rõ ràng. `github/spec-kit` ghép một CLI `specify` gọn nhẹ và pipeline Markdown với hơn 40 trợ lý lập trình, còn `BMAD-METHOD` điều phối các vai trò Architect, PM, Dev và QA xoay quanh các bản thiết kế YAML.

Cấu trúc này hợp với các module xây mới 0-to-1 khi tài liệu hình thức là một sản phẩm bàn giao bắt buộc. Với công việc bảo trì hằng ngày trên hệ thống sẵn có, như phân loại lỗi hồi quy (regression), profile một endpoint chậm, giữ nguyên hành vi bên ngoài khi refactor hoặc trả lời các luồng review PR, việc chạy trọn một chu trình đặc tả cho từng tác vụ tạo ra chi phí điều phối quá nặng. Bộ định tuyến một điểm vào của `pstack` chỉ nạp đúng Playbook khớp ngữ cảnh khi cần để chuyển tác vụ nhanh hơn.

## Cách chọn và kết hợp các quy trình

Nếu bạn đang chọn một harness chính:

- **Kỹ thuật brownfield hằng ngày, tối ưu hiệu năng và review hoài nghi**: bắt đầu với `pstack`.
- **Phát triển sản phẩm Web/SaaS từ 0 lên 1 tập trung vào QA giao diện trực tiếp**: cân nhắc `gstack`.
- **Kỷ luật viết unit test trước nghiêm ngặt trên repo mới hoặc repo giàu test**: xem qua `obra/superpowers`.
- **Lưu giữ đặc tả chính quy trên nhiều IDE/CLI khác nhau**: đánh giá `github/spec-kit` hoặc `BMAD-METHOD`.
- **Xây dựng kho tri thức kỹ thuật tìm kiếm được lâu dài**: áp dụng các mẫu thiết kế từ `compound-engineering`.

Trong thực tế, các nhóm thường kết hợp giai đoạn mạnh nhất của từng công cụ mà không cần duy trì hai pipeline song song:

1. **Định khung ban đầu**: chạy `/grill-me` (hoặc `/office-hours` của `gstack`) khi yêu cầu và các trường hợp biên của sản phẩm còn chưa rõ.
2. **Thực thi và kiểm chứng**: đưa bản tóm tắt đã chốt sang `/poteto-mode` để dựng prototype, triển khai, kiểm tra runtime và review bằng `/interrogate`.
3. **Tích lũy dài hạn**: biến các lỗi lập trình lặp lại thành bước kiểm tra cấu trúc bằng `/correct` của `pstack`, đồng thời lưu bối cảnh nghiệp vụ hoặc vận hành rộng hơn vào tài liệu của repo theo cách của `compound-engineering`.

## Đọc tiếp

- Xem lại cơ chế định tuyến một điểm vào và bốn giai đoạn tự động hóa an toàn: [Kiến trúc và bốn giai đoạn tự động hóa an toàn](02-architecture-and-safe-automation.md)
- Khóa hợp đồng và prototype trước khi viết code: [Thiết kế hợp đồng, kiểm tra giả định và prototype](../how-to/03-design-contracts-and-prototypes.md)
- Mã hóa các bài học lặp lại thành hàng rào bảo vệ trong codebase: [Chuẩn mực nhóm, `/correct` và custom Skill](../how-to/13-team-standards-and-custom-skills.md)
- Kiểm tra khi nào không nên dùng quy trình nặng và cách kiểm soát chi phí: [Khi nào không nên dùng pstack, kiểm soát chi phí và câu hỏi thường gặp](../how-to/14-cost-boundaries-and-troubleshooting.md)
