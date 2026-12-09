---
title: "Tiêu chuẩn nhóm và skill tùy biến"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "16"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/13-team-standards-and-custom-skills.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/13-team-standards-and-custom-skills.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Tiêu chuẩn nhóm và skill tùy biến

Việc sửa lỗi cho AI ngay trong khung chat chỉ bảo vệ được cuộc trò chuyện hiện tại; một session mới sẽ lặp lại đúng sai lầm đó. Một agent mới sẽ nhìn vào các file mà nó mở và sao chép các pattern lân cận, nên những quy tắc prompt dài dòng rất nhanh bị phai mờ.

Hướng dẫn này trình bày cách chặn đứng các lỗi lặp lại ngay trong repository bằng `/correct`, kiểm toán và cắt tỉa các tài liệu dành cho agent bị phình to từ trên xuống bằng `/no-prose`, biến bài học từ session thành bản cập nhật skill bằng `/reflect`, xây dựng và kiểm thử mù (blind-test) các skill tùy biến với `/automate-me`, `authoring-a-skill` và `eval`, đồng thời giữ tài liệu gọn gàng với `/technical-writing`, `/unslop` và `/bro`. Để thiết lập trang nút bấm webhook qua Tailscale bằng `/make-bot-ui`, xem [Tài liệu tham chiếu chuyên sâu và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md).

## Chặn lỗi lặp lại ngay trong repo bằng `/correct`

Khi cùng một lỗi xảy ra hai lần trong repository, hãy chạy `/correct` để sửa chính repository đó. Lệnh này quét các commit gần đây, lượt revert, bình luận review PR và comment workaround để gom nhóm lỗi, sau đó áp dụng tầng rào chắn mạnh nhất phù hợp:

1. **Cách ly kiến trúc**: Giữ một chủ sở hữu duy nhất cho mỗi trạng thái và một đường vào duy nhất cho mỗi tác vụ, ẩn các module nội bộ để các import sai bị lỗi, gộp các danh sách đồng bộ thủ công, và xóa bỏ các pattern cũ cùng code thừa.
2. **Kiểu dữ liệu và kiểm tra tĩnh**: Làm cho các trạng thái không hợp lệ không thể biên dịch. Nếu code lỗi vẫn biên dịch được, hãy thêm quy tắc lint hoặc kiểm tra CI với thông báo lỗi chỉ rõ file hoặc hàm cần dùng thay thế. Với các repo cũ, hãy áp dụng bắt buộc cho các thay đổi mới trước.
3. **Kiểm thử hành vi**: Sửa hoặc xóa các bài test vẫn báo đạt khi hành vi thực tế đã hỏng.
4. **Tài liệu và bảng quy tắc**: Chỉ ghi lại những quy ước đòi hỏi phán đoán của con người, duy trì bảng ánh xạ từ quy tắc sang cơ chế cưỡng chế, và xóa quy tắc đó ngay khi cấu trúc code đã khiến lỗi không thể xảy ra.

```text
/correct Các PR gần đây liên tục bỏ qua state machine của đơn hàng và cập nhật thẳng các trường trong database, làm sót callback. Hãy kiểm toán lịch sử commit và bình luận review để tìm các lỗi lặp lại, chặn chúng bằng ranh giới module và lint trước, rồi chứng minh cơ chế kiểm tra mới bắt được các lỗi trong quá khứ.
```

**Điều bạn sẽ thấy tiếp theo**:

1. Agent trình bày bằng chứng theo từng nhóm lỗi, giải thích tầng được chọn và lý do bỏ qua các tầng cao hơn, commit phần sửa theo từng nhóm, và chứng minh cùng một lệnh chạy ở local và CI đều bắt được các lỗi trước đây.
2. Mọi trường hợp ngoại lệ bắt buộc đều được chú thích trực tiếp trong code kèm lý do, ngày hết hạn và người phê duyệt.

## Kiểm toán và cắt tỉa tài liệu phình to cho agent bằng `/no-prose`

`/correct` và `/no-prose` hoạt động theo hai chiều ngược nhau: `/correct` mã hóa các rào chắn vào repository từ dưới lên dựa trên lỗi lặp lại của agent, trong khi `/no-prose` (mặc định bật `disable-model-invocation: true`) kiểm toán các file Markdown phi cấu trúc dành cho agent trong phạm vi (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/**`, `.cursor/skills/**` và tài liệu kiến trúc) từ trên xuống qua bốn bước:

1. **Kiểm kê và phân loại**: Với các đợt kiểm toán nhiều file, hãy ghi lại kích thước byte của từng file và tổng số byte, sau đó phân loại từng luận điểm riêng lẻ thành "lặp lại code hoặc kiểu dữ liệu", "có thể cưỡng chế bằng máy" hoặc "phán đoán không thể rút gọn".
2. **Cưỡng chế trước và xóa văn xuôi thừa**: Áp dụng `principle-encode-lessons-in-structure` để xóa phần văn xuôi đã được code, kiểu dữ liệu hoặc linter đảm bảo. Chuyển các quy tắc có thể kiểm tra thành kiểu dữ liệu, lint có thông báo lỗi chỉ rõ phương án thay thế, hoặc test; xác minh từng bước kiểm tra mới đều bắt được vi phạm thực tế, rồi xóa hoàn toàn phần văn xuôi đã được thay thế (không bao giờ giữ văn xuôi trùng lặp bên cạnh cơ chế kiểm tra, và không bao giờ xóa theo cảm tính các rào chắn runtime hoặc bảo mật). Thu gọn các file gốc luôn được nạp. Nếu không còn văn xuôi nào hoặc chỉ còn lại các rào chắn vận hành và chính sách ngắn gọn không thể mã hóa, hãy dừng lại mà không cần chạy ablation dư thừa.
3. **Chạy ablation mù ba nhánh**: Khi phần văn xuôi còn lại vẫn cần được chứng minh giá trị, hãy làm theo `eval` để chọn 1 hoặc 2 tác vụ thực tế có bộ tiêu chí đánh giá khách quan và các probe test tự động, đăng ký trước ngưỡng cắt tỉa, và chạy 3 lần lặp độc lập cho mỗi nhánh trên các commit sạch (A: đầy đủ hướng dẫn và skill, B: chỉ hướng dẫn theo miền nghiệp vụ, C: hướng dẫn gốc tối giản không kèm skill hay tài liệu phụ). Kiểm tra trực tiếp transcript thô để xác nhận việc mở file thực tế và phát hiện rò rỉ giữa các lượt chạy, đồng thời chạy probe test cùng phần chấm điểm mù chéo giữa các nhà cung cấp chỉ trên các bản diff và artifact đã được làm sạch.
4. **Cắt tỉa theo quy tắc và mã hóa dạng lỗi**: Tổng hợp giá trị trung vị, độ phân tán, tỷ lệ vượt qua probe test và chênh lệch byte giữa A/B/C, xóa phần nội dung không đạt ngưỡng, và chuyển các dạng lỗi lặp lại qua các lần chạy thành test, kiểu dữ liệu hoặc lint thay vì viết thêm văn xuôi.

```text
/no-prose Kiểm toán file AGENTS.md ở thư mục gốc và .cursor/rules/ trong repo này, chuyển các quy ước kiểm tra được thành lint hoặc test và xóa phần văn xuôi trùng lặp, sau đó chạy ablation mù ba nhánh trên phần nội dung còn lại.
```

## Biến bài học từ session thành bản chỉnh sửa skill bằng `/reflect`

`/correct` cập nhật repo sản phẩm của bạn; `/reflect` cập nhật các skill. Hãy chạy `/reflect` trước khi kết thúc session để nó đọc lại transcript nhằm tìm các chỗ bạn đã sửa sai cho agent, các điểm kỳ quặc của CLI mà agent phát hiện ra, ngữ cảnh repo bạn phải giải thích rõ, các bước kiểm tra thực tế bị bỏ sót và những skill đã không kích hoạt đúng lúc.

Nó chỉ giữ lại những bài học còn đúng sau sáu tháng nữa, làm thay đổi hành vi trong tương lai và thuộc về các skill đã dùng trong session, đồng thời lược bỏ các mã commit SHA, số phiên bản và những bước kiểm tra mà linter xử lý tốt hơn. Khi một skill đáng lẽ phải kích hoạt nhưng bị hụt, nó sẽ tinh chỉnh trường `description` của skill đó.

```text
/reflect Rà soát các lệnh test tôi đã sửa và những bước kiểm tra bị bỏ qua trong session này, rồi soạn các bản chỉnh sửa bền vững cho các skill tương ứng.
```

**Điều bạn sẽ thấy tiếp theo**:

1. Agent trình bày ba danh sách (**các chỉnh sửa đề xuất**, **các mục bị loại bỏ** và **các ứng viên để tự động hóa**) rồi chờ bạn phê duyệt trước khi sửa file.
2. Nó không bao giờ sửa trực tiếp cache plugin chỉ đọc. Thay vào đó, nó sao chép skill sang `.cursor/skills/<skill>/` hoặc `~/.cursor/skills/<skill>/` (`.agents/skills/` hoặc `~/.gemini/config/skills/` trong Antigravity) để sửa trên bản sao, và không bao giờ tự động push hoặc mở PR.

## Xây dựng skill workflow tùy biến và kiểm thử mù (`eval`)

### Tạo mode skill cá nhân và viết skill tác vụ

Để các agent tuân thủ nhất quán phong cách phản hồi, ngưỡng xác minh và thói quen tạo PR của bạn, hãy chạy `/automate-me`. Lệnh này kiểm tra xem đã có skill `-mode` cá nhân nào chưa (chỉ khai thác lịch sử kể từ lần chỉnh sửa cuối khi cập nhật), khởi chạy các subagent song song qua các lát cắt transcript trong workspace, giữ lại các pattern được xác nhận xuyên suốt các lát cắt và điền nốt khoảng trống bằng câu hỏi trắc nghiệm. Sau đó nó gọi `/create-skill` để sinh ra `<handle>-mode` (mặc định bật `disable-model-invocation: true`), chạy `/unslop` và mở PR từ một worktree sạch.

```text
/automate-me Quét các cuộc trò chuyện của tôi trong workspace này trong ba tuần qua và biến các thói quen lặp lại về xác minh, kích thước PR và cách trả lời ngắn gọn thành một mode skill cá nhân. Cho tôi xem bản nháp trước khi mở PR.
```

Để viết mới hoặc cập nhật một skill tác vụ đơn mục đích, hãy điều hướng qua `/poteto-mode` để Playbook `authoring-a-skill` được thực thi. Playbook này kiểm tra `name`, `description` và các tham chiếu đường dẫn, cắt bỏ phần văn xuôi không làm thay đổi quyết định, tham chiếu các skill anh em qua đường dẫn thay vì sao chép lại, bổ sung test case cho các skill có cấu trúc và bàn giao qua `opening-a-pr`.

```text
/poteto-mode Viết một project skill để kiểm tra tính tương thích ngược của database migration trước khi phát hành. Làm theo authoring-a-skill để xác thực trigger, đường dẫn và ví dụ, sau đó chuẩn bị trong một worktree độc lập.
```

### Kiểm thử mù các thay đổi của skill bằng `eval`

Việc hỏi thẳng một mô hình xem skill mới có tốt hơn không sẽ tạo ra câu trả lời thiên lệch vì nó phản chiếu lại tên các quy tắc. Hãy yêu cầu `/poteto-mode` chạy Playbook `eval` được điều chỉnh theo quy mô thay đổi (bỏ qua eval đầy đủ cho các bản sửa lỗi cơ học và chỉ dùng các nhóm đối chứng có thể làm thay đổi quyết định merge):

1. **Đăng ký trước và thiết kế nhóm đối chứng**: Đóng băng các biến thể, tác vụ, bước chấm điểm, quy tắc loại trừ và ngưỡng nâng cấp trước khi chạy. Ghép cặp từng biến thể với một nhánh đối chứng giữ nguyên trên các ô `(task, model)` giống hệt nhau, thêm một tác vụ đối chứng âm khi chỉnh sửa có nguy cơ kích hoạt quá mức hoặc làm phình file, và chạy ablation theo tập con tối thiểu hoặc bỏ từng phần (leave-one-out) đối với các chỉnh sửa nhiều phần. Định nghĩa các phép kiểm tra hành vi tất định trước và chỉ giữ một bộ tiêu chí riêng từ 3 đến 6 mục cho các khía cạnh định tính.
2. **Làm sạch môi trường và chạy thử baseline**: Chuẩn bị các thư mục làm việc cô lập và prompt người dùng tự nhiên (không bao giờ nhắc tới `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate` hoặc `arena`, và không bao giờ yêu cầu worker tự báo cáo skill). Chạy một lượt pilot baseline đơn lẻ trước khi mở rộng quy mô để loại trừ hiệu ứng trần hoặc hiệu ứng sàn.
3. **Chạy lặp song song với chấm điểm mù có kiểm soát thiên lệch**: Chạy nhiều mô hình song song qua `/arena`, dùng `k >= 2` lượt thử độc lập khi phương sai ngẫu nhiên có thể làm đảo ngược kết luận (báo cáo độ phân tán hoặc `pass^k`, và đánh dấu chưa đủ kết luận nếu khoảng cách nằm trong vùng nhiễu). Chạy các phép kiểm tra tất định trước (bỏ qua bước chấm điểm nếu chúng đã định đoạt kết quả); nếu không, hãy dùng mô hình giám khảo mù chéo nhà cung cấp, đảo thứ tự A/B qua hai lượt khi so sánh cặp (tính các ca đảo kết quả theo thứ tự là hòa) và kiểm tra thiên lệch ưa dài dòng.
4. **Kiểm toán transcript và rà soát các cặp mù**: Đọc trực tiếp thư mục `agent-transcripts/` của workspace đang hoạt động (không bao giờ glob qua `~/.cursor/projects/*/`) để xác nhận nhánh thử nghiệm đã mở biến thể và các nhánh đối chứng hoàn toàn không bị nhiễm chéo. Khi có ca bỏ dở hoặc không tuân thủ, hãy báo cáo tổng hợp theo nhóm phân bổ ban đầu (intention-to-treat) trước các lát cắt đúng quy trình (per-protocol). Với văn phong cho người đọc hoặc chất lượng phán đoán, hãy xuất các cặp đối chứng-biến thể ẩn danh và đọc duyệt thủ công để nâng cấp, cắt gọt hoặc loại bỏ.

## Giữ tài liệu gọn sắc với `/technical-writing`, `/unslop` và `/bro`

- **`/technical-writing`**: Kiểm toán tài liệu và RFC qua bốn tầng. Chọn một chế độ Diátaxis duy nhất (tutorial, how-to, reference hoặc explanation) mà không trộn lẫn, viết quy trình bằng ngôi "bạn" và thể chủ động (không bao giờ dùng "đơn giản", "dễ dàng" hay "nhanh chóng"), đặt điều kiện trước hành động, giữ mỗi câu một chỉ dẫn và cho đi qua `/unslop`.
- **`/unslop`**: Lược bỏ câu chữ đệm kiểu AI, bổ ngữ rỗng, dấu gạch ngang, emoji trang trí và biệt ngữ trừu tượng, thay thế các từ mơ hồ bằng cơ chế hoặc con số cụ thể.
- **`/bro`**: Khi câu trả lời vừa rồi của agent bị chôn vùi trong thuật ngữ rối rắm, hãy gõ `/bro` để nhận ngay một bản diễn giải lại ngắn gọn và dễ hiểu hơn.

```text
/technical-writing Kiểm toán docs/release.md, loại bỏ các đoạn giải thích nền bị trộn lẫn chế độ, viết lại các bước thành câu lệnh trực tiếp và xác minh mọi đường dẫn file.
```

```text
/unslop Loại bỏ câu chữ đệm kiểu AI, dấu gạch ngang và các phép ẩn dụ trừu tượng khỏi bản nháp postmortem này nhưng vẫn giữ nguyên các dữ kiện và con số cụ thể.
```

```text
/bro
```

## Bước tiếp theo

- Hiểu về cơ chế nạp lười (lazy loading), các adapter đa host và thiết kế bộ nhớ codebase: [Kiến trúc, adapter và tự động hóa an toàn](../explanation/02-architecture-and-safe-automation.md)
- Tìm hiểu giới hạn chi phí, khi nào nên thoát khỏi `/poteto-mode` và các câu hỏi thường gặp khi xử lý sự cố: [Giới hạn chi phí, nâng cấp và câu hỏi thường gặp về sự cố](./14-cost-boundaries-and-troubleshooting.md)
- Tra cứu chi tiết cấu hình Tailscale cho `/make-bot-ui`, 16 quy tắc TypeScript và bảng thuật ngữ: [Tài liệu tham chiếu chuyên sâu và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md)
