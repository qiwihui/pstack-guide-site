---
title: "Bắt đầu /poteto-mode, tinh chỉnh prompt và điều hướng giữa chừng"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần I · Khởi đầu & Tư duy cốt lõi"
chapter: "03"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/01-frame-prompts-and-steer.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/01-frame-prompts-and-steer.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Bắt đầu `/poteto-mode`, tinh chỉnh prompt và điều hướng giữa chừng

Hai lỗi phổ biến thường gặp khi prompt cho AI là nói quá mơ hồ hoặc chỉ đạo chi tiết từng bước. Chỉ nói "tối ưu hóa chỗ này" buộc agent phải đoán tiêu chí nghiệm thu, còn việc cứng hóa các bước và thứ tự skill lại phá vỡ các gate dựng sẵn trong Playbook. Tài liệu này hướng dẫn khi nào nên bật `/poteto-mode`, cách hỏi `/poteto-help` mà không tốn execution token, cách làm sắc nét prompt trước khi viết code và cách chỉnh hướng chỉ bằng một câu.

## Bắt đầu `/poteto-mode`, chuyển tác vụ và bỏ qua các sửa đổi nhỏ

Bạn có thể kích hoạt `/poteto-mode` theo hai cách:

- **Kích hoạt một lượt (nhấn `Enter`)**: Chọn `/poteto-mode` và nhấn `Enter`. Các quy tắc chỉ gắn vào lượt đó và nhạt dần khi cuộc hội thoại dài ra, phù hợp với các tác vụ nhỏ độc lập.
- **Custom Mode (nhấn `Option+Enter` hoặc `Alt+Enter`)**: Chọn `/poteto-mode` trong menu skills và nhấn `Option+Enter` trên macOS hoặc `Alt+Enter` trên Windows (hoặc nhấp "Use as Mode"). Chế độ này duy trì hiệu lực qua mọi lượt cho đến khi bạn thoát (được hỗ trợ trong cửa sổ Cursor Agents và CLI; với các client như Antigravity, hãy thêm `/poteto-mode` khi bắt đầu mỗi tác vụ mới).

**Bỏ qua `/poteto-mode` cho các chỉnh sửa nhỏ, hiển nhiên**: Sửa lỗi chính tả, điều chỉnh một dòng text hoặc sửa cục bộ rõ ràng nên làm trong chat thông thường. `/poteto-mode` sẽ khởi tạo subagent và chạy các gate xác minh, nên hãy dành nó cho những công việc cần sự chặt chẽ (xem [Kiểm soát chi phí, ranh giới và xử lý sự cố](14-cost-boundaries-and-troubleshooting.md)).

Khi chuyển sang một chủ đề không liên quan trong cùng cuộc hội thoại, hãy bắt đầu bằng `new task`:

```text
/poteto-mode new task. Tìm hiểu tại sao tùy chọn người dùng vẫn còn trong cache cục bộ sau khi đăng xuất. Chỉ chạy điều tra read-only, không chỉnh sửa bất kỳ code nào.
```

**Điều bạn sẽ thấy tiếp theo**: `new task` bỏ qua checklist trước đó và khớp với một Playbook điều tra read-only mới. Khi chủ đề vẫn giữ nguyên, các câu tiếp nối ngắn như `continue` hoặc `work until done` sẽ giữ checklist hiện tại tiếp tục chạy.

## Hỏi `/poteto-help` trước mà không tốn execution token

Khi chưa chắc skill, Playbook hay tùy chọn cài đặt nào phù hợp với tác vụ, hãy hỏi `/poteto-help` thay vì đoán mò bằng `/poteto-mode`. `/poteto-help` hoàn toàn read-only: nó không sửa code, không khởi chạy run và không tiêu tốn execution token cho subagent. Nó chọn đúng skill và trả về một prompt để bạn sao chép và gửi đi.

```text
/poteto-help Tôi cần thêm kiểm tra chống trùng lặp đồng thời cho endpoint payment webhook nhưng chưa biết nên bắt đầu với skill hay Playbook nào. Hãy đề xuất hướng tiếp cận và cho tôi một prompt có thể sao chép.
```

**Điều bạn sẽ thấy tiếp theo**: Agent chỉ giải thích nên chọn gì và cách đặt câu hỏi mà không bắt đầu làm việc. Nếu thiếu `/setup-pstack` hoặc skill xác minh cho dự án và chúng có liên quan, agent cũng sẽ nhắc, sau đó trả về một prompt dùng được ngay cho `/poteto-mode`.

## Nêu rõ mục tiêu và tiêu chí nghiệm thu thay vì liệt kê skill

Những câu đơn giản nêu rõ cần giải quyết gì và cách xác minh hiệu quả hơn một bản đặc tả dài dòng. Hãy đưa vào tối đa năm yếu tố:

1. **Mục tiêu**: Hiện tại cái gì đang hỏng, hoặc bạn muốn thêm tính năng gì.
2. **Tiêu chí nghiệm thu**: Một phép kiểm tra đạt/không đạt rõ ràng ("làm cho tốt hơn" hay "chạy trong hai giờ" không được tính).
3. **Bằng chứng xác minh**: Output thô của lệnh, video quay màn hình các bước UI, các dòng dữ liệu đã lưu trong database hoặc số liệu trước và sau khi sửa.
4. **Manh mối đã biết**: Triệu chứng quan sát được, các bước tái hiện, đoạn log hoặc ticket ID để tránh tìm kiếm mù quáng.
5. **Ràng buộc thực tế**: Các quy tắc như "tái hiện trước", "read-only, không sửa code", "không thay đổi hành vi bên ngoài" hoặc "xác nhận trước khi sửa".

```text
/poteto-mode Job đóng đơn hàng hết hạn gửi thông báo trùng lặp khi bị kích hoạt đồng thời; job 3042 ở môi trường test đã tái hiện lỗi này. Hãy tái hiện cục bộ trước, tìm nguyên nhân gốc và sửa mà không đoán mò lock. Tiêu chí nghiệm thu: chạy 20 lượt kích hoạt đồng thời chỉ gửi đúng một thông báo. Dán output của script load-test trước và sau khi sửa.
```

Hãy bỏ qua hai thứ: **đừng áp đặt cách làm hoặc liệt kê thứ tự skill** (Playbook đã sắp xếp sẵn các gate, và việc tự xếp thứ tự thường bỏ sót bước kiểm tra; chỉ nêu tên skill khi cần ghi đè một giai đoạn mặc định), và **giữ lại phán đoán của bạn về nguyên nhân** cho đến khi agent tóm tắt lại vấn đề để nó không thu hẹp phạm vi tìm kiếm xoay quanh giả định của bạn.

## Bốn cách làm sắc nét prompt trước khi sửa code

Khi yêu cầu còn sơ sài hoặc ngữ cảnh chưa rõ, hãy dùng bốn skill read-only sau để đóng khung vấn đề trước khi sửa code. Không skill nào trong số này động vào file; hãy chọn tùy theo chỗ bạn đang vướng:

| Chỗ bạn đang vướng | Dùng | Bạn nhận được gì |
| --- | --- | --- |
| Đầu vào lộn xộn (ticket dài, chuỗi chat) và bạn lo AI đọc nhầm | `/in-your-own-words` | Bản diễn đạt lại mục tiêu và ranh giới để bạn chỉnh sửa |
| Bạn biết cần làm gì nhưng nghi ngờ yêu cầu còn quá nông | `/sharpen` | Những điểm một kỹ sư senior sẽ cân nhắc thêm, kèm prompt đã viết lại |
| Bạn mô tả được triệu chứng nhưng không gọi tên được, nên không biết tìm kiếm gì | `/reframe` | Thuật ngữ chuyên môn, giải pháp từ các lĩnh vực lân cận và mô tả của bạn được viết lại bằng các thuật ngữ đó |
| Bạn chưa hiểu đoạn code sắp sửa | `/teach` | Cách code hiện tại vận hành và lý do thiết kế như vậy |

Bạn có thể nối chuỗi chúng: diễn đạt lại trước nếu đầu vào lộn xộn, chạy `/reframe` nếu không gọi tên được vấn đề, rồi dùng `/sharpen` để đào sâu yêu cầu trước khi gửi kết quả sang `/poteto-mode`. Bỏ qua bước trau chuốt khi yêu cầu đã rõ ràng.

### 1. Kiểm tra mức độ hiểu với `/in-your-own-words`

Với một báo cáo lỗi nhiễu thông tin hoặc chuỗi trao đổi dài, hãy yêu cầu agent diễn đạt lại mục tiêu và ranh giới bằng ngôn ngữ thông thường trước:

```text
/in-your-own-words Đọc chuỗi ticket ở trên và diễn đạt lại bằng ngôn ngữ đơn giản mục tiêu thực sự và vấn đề cần giải quyết. Chưa sửa code vội.
```

**Điều bạn sẽ thấy tiếp theo**: Agent không tạo file và không sửa code, chỉ trả về bản diễn đạt lại rõ ràng. Sửa một hiểu nhầm chỉ bằng một câu rẻ hơn rất nhiều so với việc bỏ đi đoạn code viết sai.

### 2. Đào sâu prompt với `/sharpen`

Khi thấy yêu cầu còn quá nông, hãy dùng `/sharpen` để đào sâu mà không phình phạm vi:

```text
/sharpen Thêm cơ chế cache fallback cục bộ vào module nạp cấu hình của chúng ta.
```

**Điều bạn sẽ thấy tiếp theo**: Không triển khai gì cả, agent đưa ra bốn đánh giá (chi tiết phụ mà kỹ sư hàng đầu sẽ để ý, nguồn dữ liệu gốc cần đọc trước, phương pháp và công cụ phù hợp, cùng bằng chứng bên ngoài để xác minh kết quả), rồi xuất ra prompt viết lại để prototype xử lý các lựa chọn kiểm chứng được bằng thực nghiệm, còn các quyết định sản phẩm giao lại cho bạn.

Prompt sẽ thay đổi đại khái như sau (chỉ mang tính minh họa; kết quả thực tế phụ thuộc vào code của bạn):

```text
Trước: Thêm cơ chế cache fallback cục bộ vào module nạp cấu hình của chúng ta.

Sau: Khi dịch vụ cấu hình không khả dụng, bộ nạp cấu hình phải fallback về cache cục bộ để ứng dụng vẫn khởi động được.
Trước tiên hãy đọc code nạp cấu hình hiện tại và các ghi chú sự cố gần đây của dịch vụ cấu hình để xác nhận các chế độ lỗi (timeout, phản hồi rỗng, phiên bản cũ).
Với vị trí lưu cache, thời điểm hết hạn và cách xử lý khi file bị hỏng, hãy dựng một prototype tối giản cho từng lựa chọn có thể phân thắng bại bằng thực nghiệm rồi đề xuất một phương án.
Nghiệm thu: khi ngắt kết nối dịch vụ cấu hình, ứng dụng khởi động từ cache; sau khi dịch vụ khôi phục, ứng dụng nhận được cấu hình mới. Dán log runtime thực tế cho cả hai bước.
Việc có cảnh báo khi fallback hay không và cấu hình cũ đến mức nào thì chấp nhận được là quyết định sản phẩm. Hãy liệt kê để tôi chọn.
```

**Sau khi nhận được bản viết lại**: xóa những phần không cần thiết, trả lời các câu hỏi sản phẩm mà agent liệt kê rồi dán prompt đã chỉnh vào `/poteto-mode`. Nếu chuyển tiếp nguyên xi, các lựa chọn sản phẩm vẫn bị bỏ ngỏ nên agent sẽ lại dừng để hỏi.

### 3. Bổ sung thuật ngữ kỹ thuật với `/reframe`

Khi bạn mô tả được triệu chứng nhưng không gọi tên được bằng thuật ngữ chuyên ngành, hãy đưa mô tả và các file liên quan cho `/reframe`:

```text
/reframe Trên trang đồng bộ dữ liệu qua mạng yếu, dữ liệu form cục bộ chưa lưu và dữ liệu server đẩy xuống ghi đè lẫn nhau.
```

**Điều bạn sẽ thấy tiếp theo**: Nếu triệu chứng còn mơ hồ, agent sẽ liệt kê trước các nhóm vấn đề ứng viên và dấu hiệu phân biệt. Sau đó nó đưa ra 8 đến 12 thuật ngữ kỹ thuật được xếp hạng (kèm định nghĩa, link dự án mã nguồn mở hoặc bài báo đã xác minh, và cách dùng từng thuật ngữ trong prompt), mượn giải pháp từ 2 hoặc 3 lĩnh vực lân cận đồng thời chỉ rõ điểm nào phép loại suy không còn đúng, nhắc các khía cạnh còn thiếu và viết lại mô tả của bạn bằng các thuật ngữ mới.

Mô tả thay đổi đại khái như sau (chỉ mang tính minh họa):

```text
Trước: Trên trang đồng bộ dữ liệu qua mạng yếu, dữ liệu form cục bộ chưa lưu và dữ liệu server đẩy xuống ghi đè lẫn nhau.

Sau: Trang đồng bộ đang gặp xung đột ghi đồng thời (concurrent write conflict): bản nháp cục bộ của người dùng (optimistic update) và phiên bản do server đẩy xuống không có cơ chế phát hiện xung đột, nên bản nào đến sau sẽ ghi đè bản trước (last-write-wins).
Thêm số phiên bản (version number) vào từng bản ghi và đối chiếu với bản nháp cục bộ khi có bản cập nhật từ server. Tự động gộp các trường không xung đột; khi cùng một trường bị xung đột, giữ lại cả hai giá trị để người dùng chọn.
Chưa được nhắc tới nhưng cần xác nhận: nhiều thao tác chỉnh sửa thực hiện khi offline có bắt buộc phải phát lại (replay) đúng thứ tự hay không.
```

**Sau khi có các thuật ngữ**: gửi thẳng prompt đã viết lại sang `/poteto-mode`, hoặc chạy `/sharpen` thêm một lần nữa. Những thuật ngữ như "concurrent write conflict" và "version check" giúp định hướng agent theo các mẫu thiết kế chuẩn thay vì vá víu tạm thời.

### 4. Tìm hiểu code và các đánh đổi thiết kế với `/teach`

Trước khi sửa một module lạ, hoặc khi muốn có bằng chứng rằng bản sửa đề xuất xử lý đúng nguyên nhân gốc, hãy chạy `/teach`. Nó chạy song song `/how` (cơ chế hoạt động) và `/why` (lịch sử thiết kế) rồi giải thích cả hai bằng trực quan hóa từng bước:

```text
/teach Giải thích cách auth middleware hiện tại xác thực session, và tại sao danh sách quyền không được đặt thẳng vào trong token.
```

**Điều bạn sẽ thấy tiếp theo**: Agent vẫn ở chế độ read-only, giải thích rành mạch luồng chạy runtime và các đánh đổi thiết kế trước đây, giúp bạn đặt logic mới vào đúng tầng.

## Chỉnh hướng chỉ bằng một câu khi quá trình chạy bị lệch

`/poteto-mode` nạp chỉ mục Principles ngay khi bắt đầu cuộc hội thoại. Nếu quá trình thực thi đi tắt hoặc lệch hướng giữa chừng, hãy gửi một dòng ngắn nhắc lại mục tiêu hoặc gọi tên nguyên tắc; agent sẽ báo lại quyết định nào đã thay đổi:

| Độ lệch quan sát thấy | Phản hồi bằng tin nhắn này |
| --- | --- |
| Agent bắt đầu sửa file trước khi bạn yêu cầu đổi code | `Mục tiêu của tôi lúc này chỉ là tái hiện lỗi, không phải sửa code. Hãy hoàn tác các chỉnh sửa của bạn và quay lại bước tái hiện.` |
| Agent chỉ báo build thành công, không có output runtime thực tế | `Áp dụng nguyên tắc prove-it-works. Dán output thực tế của lệnh hoặc endpoint, đừng chỉ dán build log.` |
| Agent thêm kiểm tra null ở các điểm gọi mà không tìm nguyên nhân gốc | `Áp dụng nguyên tắc fix-root-causes. Dùng bằng chứng runtime để xác định nơi lỗi phát sinh đầu tiên, rồi sửa tận gốc.` |
| Agent dừng lại xin xác nhận cho một thay đổi nhỏ có thể hoàn tác | `Áp dụng nguyên tắc never-block-on-the-human. Chọn một phương án hợp lý cho các thay đổi có thể hoàn tác, làm tiếp và báo cáo kết quả.` |
| Agent đắp thêm code mới lên trên dead code hoặc các lớp kiểm tra suy đoán | `Áp dụng nguyên tắc subtract-before-you-add. Xóa dead code và các validator dư thừa trước, rồi mới xây dựng trên nền tảng đơn giản hơn.` |
| Agent thêm các wrapper chỉ có một nơi gọi hoặc mutable state khó lần vết | `Áp dụng nguyên tắc minimize-reader-load. Inline các wrapper chỉ truyền tiếp và thu hẹp phạm vi mutable state.` |
| Agent giữ lại một lớp shim API nội bộ cũ thay vì migrate các điểm gọi | `Áp dụng nguyên tắc migrate-callers-then-delete-legacy-apis. Migrate toàn bộ các điểm gọi và xóa API cũ trong cùng một đợt.` |

## Đọc tiếp ở đâu

- Lần vết luồng code lạ và kiểm tra phạm vi ảnh hưởng trước khi sửa trong [Hiểu code lạ và lần vết phạm vi ảnh hưởng](02-understand-unfamiliar-code.md).
- Chốt interface và các phương án cạnh tranh trước khi viết code trong [Thiết kế contract và prototype trước](03-design-contracts-and-prototypes.md).
- Tinh chỉnh ngân sách model, kiểm soát chi phí token và xử lý lỗi thiết lập thường gặp trong [Kiểm soát chi phí, ranh giới và xử lý sự cố](14-cost-boundaries-and-troubleshooting.md).
- Xem toàn bộ 24 nguyên tắc kỹ thuật và ngữ cảnh áp dụng từng nguyên tắc trong [Tham chiếu bộ nguyên tắc](../reference/03-principles-reference.md).
