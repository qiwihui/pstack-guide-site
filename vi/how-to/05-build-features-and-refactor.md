---
title: "Xây dựng tính năng và refactor an toàn với /poteto-mode"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "08"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/05-build-features-and-refactor.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/05-build-features-and-refactor.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Xây dựng tính năng và refactor an toàn với `/poteto-mode`

Khi bạn yêu cầu trực tiếp một AI thêm tính năng mới hoặc dọn dẹp code cũ, nó thường viết logic trước khi chốt cấu trúc dữ liệu và ranh giới module. Kết quả là tính năng mới bị chắp vá bằng đủ thứ cờ boolean, còn quá trình refactor lại âm thầm làm thay đổi hành vi hiện có hoặc để sót lại các lớp shim tương thích.

Nếu yêu cầu vẫn còn mơ hồ hoặc bạn cần một file README cho caller, ranh giới `/architect` từ đầu, hay một prototype dùng một lần, hãy hoàn thành [Chốt contract, kiến trúc và prototype trước khi viết code](03-design-contracts-and-prototypes.md) trước. Khi thiết kế đã ổn định, tài liệu này đi qua ba playbook triển khai cốt lõi trong `/poteto-mode`: `feature`, `refactoring` và `visual-parity`.

## Kịch bản 1: Xây dựng tính năng mới (`feature`)

Khi xây dựng một tính năng, agent dẫn dắt đảm nhận phần thiết kế và xác minh, còn các subagent đảm nhận việc viết code. Khái niệm then chốt ở đây là **data shape** (hình thái dữ liệu): mã hóa trạng thái nghiệp vụ vào các cấu trúc rõ ràng thay vì các điều kiện rẽ nhánh chắp vá. Hãy dùng state machine tường minh thay cho các biến boolean rải rác, bảng cấu hình hoặc registry thay cho các chuỗi `if/else` dài dòng, và các model có kiểu dữ liệu rõ ràng thay vì đoán định dạng trường tại từng call site. Khi chạm tới file `.ts` hoặc `.tsx`, hãy gọi tên `/typescript-best-practices` trong prompt để nạp tường minh các quy tắc TypeScript.

```text
/poteto-mode Thêm quy tắc cộng dồn coupon cho endpoint thanh toán thương mại điện tử: cho phép áp dụng một coupon sàn và một coupon cửa hàng, loại trừ các mặt hàng khuyến mãi được đánh dấu, và giữ nguyên từng byte của response khi không dùng coupon. Hãy xác nhận data shape và ranh giới module trước, sau đó mới triển khai và xác minh trực tiếp trên endpoint local.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Xác nhận ranh giới và các điểm kiểm soát thông lượng trước.** Agent truy vết các phân hệ bị ảnh hưởng (tự động gọi `/architect` cho phần việc xuyên biên giới để chốt data shape) và liệt kê bốn điểm kiểm soát cho chạy song song: các điều kiện tiên quyết mang tính chặn, các file hoặc tầng không xung đột, cách tách trạng thái có thể thay đổi dùng chung, và lát cắt nhỏ nhất đủ an toàn.
2. **Giao phần triển khai độc lập cho các subagent.** Agent dẫn dắt đưa cho subagent đúng đường dẫn file, data shape đã chọn và các bước kiểm tra nghiệm thu. Khi có nhiều phương án triển khai tốt cạnh tranh nhau, nó so sánh chúng qua `/arena` rồi hợp nhất những phần mạnh nhất.
3. **Xác minh thực tế và dọn sạch trước khi commit.** Sau khi triển khai, agent xác minh hành vi trên endpoint hoặc UI thật, loại bỏ dead code và các comment mang tính tường thuật trước khi commit (bạn cũng có thể chạy `/no-comments` để giao phần rà soát comment cho một bên đánh giá độc lập), đồng thời tổ chức diff thành các commit nhỏ sao cho mỗi commit đều build và xác minh gọn gàng.

## Kịch bản 2: Refactor cấu trúc mà không làm thay đổi hành vi (`refactoring`)

Refactor chỉ thay đổi cấu trúc code, tuyệt đối không làm thay đổi hành vi bên ngoài. Nếu quá trình dọn dẹp phát hiện ra một tính năng bị thiếu hoặc một bug thực sự, hãy tách phần đó thành một tác vụ riêng và hoàn tất đợt dọn dẹp cấu trúc trước. Dùng `/figure-it-out` cho việc tái cấu trúc trên toàn repo, và dùng playbook `refactoring` cho các đợt refactor tập trung hằng ngày.

Hai thước đo chi phối workflow này. **Characterization pin** (điểm ghim đặc trưng hành vi) khóa chặt hành vi thực tế hiện tại bằng các characterization test, snapshot output hoặc script đối chiếu tương đương trước khi chạm vào cấu trúc; chỉ biên dịch và lint tĩnh thôi thì không được tính. **Reader load** (tải nhận thức người đọc) đo số lượng nhánh rẽ, bước nhảy và điều kiện ẩn mà một người phải giữ trong đầu khi đọc code. Giảm được tải nhận thức người đọc là thước đo duy nhất cho một đợt refactor thành công.

```text
/poteto-mode Bộ gửi thông báo đang gộp chung logic email, SMS và tin nhắn trong ứng dụng vào một hàm dài 400 dòng và rất khó bảo trì. Hãy tách nó thành từng kênh riêng biệt mà không thay đổi bất kỳ hành vi gửi nào: thêm characterization test trước, xóa code không dùng tới trước khi sắp xếp lại cấu trúc, chuyển đổi toàn bộ caller và xóa interface cũ trong cùng một đợt, đồng thời chứng minh output trước và sau hoàn toàn khớp nhau.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Ghim đường cơ sở trước, rồi áp dụng `subtract-before-you-add`.** Agent truy vết toàn bộ caller và khóa một đường cơ sở đặc trưng hành vi. Trước khi đưa cấu trúc mới vào, nó xóa dead code, inline các lớp bọc mỏng chỉ dùng một lần và gỡ bỏ các lệnh kiểm tra phòng ngừa mang tính phỏng đoán để hình thái mới được dựng trên một nền tảng đơn giản hơn.
2. **Chuyển đổi dứt điểm bằng `migrate-callers-then-delete-legacy-apis`.** Khi định hình lại một interface nội bộ, agent chuyển toàn bộ caller sang API mới trong cùng một đợt, cập nhật test để kiểm tra contract mới, xóa interface cũ cùng các test chi tiết nội bộ đã lỗi thời thay vì giữ lại shim tương thích, và rà soát toàn bộ chuỗi ký tự cũng như comment để dọn sạch tên gọi cũ.
3. **Hội tụ với `outcome-oriented-execution` và chứng minh tính tương đương.** Trong các đợt viết lại có kế hoạch với ranh giới giai đoạn rõ ràng, agent tối ưu cho một trạng thái cuối gọn gàng và xác minh được thay vì viết lớp keo tương thích dùng một lần cho các bước trung gian (cho phép gián đoạn tạm thời, có thể hoàn tác trong phạm vi ranh giới đã khai báo, đồng thời giữ các bước kiểm tra có tín hiệu cao trên vùng đã chạm và chạy xác minh tĩnh lẫn runtime đầy đủ khi hoàn tất). Phản hồi cuối cùng ghi rõ những gì đã thay đổi về mặt cấu trúc, yếu tố nào bảo vệ đường cơ sở, và tải nhận thức người đọc đã giảm ra sao, đồng thời hoàn tác bất kỳ thay đổi nào không làm giảm được tải nhận thức người đọc.

## Kịch bản 3: Chuyển đổi UI chuẩn xác từng pixel (`visual-parity`)

Khi chuyển đổi một thư viện component cũ sang hệ thống styling mới hoặc dựng lại các trang frontend, việc kiểm tra bằng mắt thường rất dễ bỏ sót một khoảng margin lệch 1 pixel hoặc sai lệch trạng thái. `visual-parity` dùng so sánh ảnh (image diff) làm tiêu chuẩn nghiệm thu duy nhất và nghiêm cấm chỉnh sửa ảnh chụp tham chiếu hoặc test harness chỉ để các bước kiểm tra đi qua.

```text
/poteto-mode Chuyển đổi các component modal và pagination cũ sang hệ thống design token mới. Hãy chụp và khóa ảnh chụp màn hình cơ sở cho mọi trạng thái tương tác trước, chuyển đổi các thành phần nguyên thủy dùng chung trước khi xử lý dứt điểm từng component một, và lặp với image diff cho đến khi độ lệch pixel về bằng không.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Khóa đường cơ sở trước tiên.** Agent chụp ảnh màn hình cơ sở trên mọi trạng thái tương tác của các component cũ như một điều kiện tiên quyết mang tính chặn, và không bao giờ sửa đổi ảnh cơ sở hay script kiểm thử trong quá trình chuyển đổi. Nếu bản thân ảnh cơ sở trông có vấn đề, nó sẽ dừng lại và hỏi bạn xác nhận.
2. **Chuyển đổi các thành phần nguyên thủy dùng chung trước, sau đó xử lý từng component một.** Các thành phần nguyên thủy dùng chung được chuyển đổi trước, tiếp theo là từng component đơn lẻ (dùng các worktree song song khi độc lập) được lặp với `/loop` cho đến khi image diff bằng không.

## Các lỗi lệch hướng thường gặp và cách chỉnh nhanh

| Điều bạn thấy | Nguyên nhân sai lệch | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Agent bắt đầu sửa tính năng trên nhiều file khi chưa định nghĩa interface | Nó đã bỏ qua bước thiết kế ranh giới và nhảy thẳng vào viết code | `Dừng viết code triển khai. Hãy chạy /architect trước để chốt data shape và ranh giới module.` |
| Agent bắt đầu tách code trước khi thêm các test hành vi | Nó thiếu characterization pin và chỉ dựa vào build hoặc lint | `Hãy khôi phục cấu trúc ban đầu trước. Làm theo playbook refactoring để thêm characterization test trước khi tách code.` |
| Code sau khi refactor vẫn giữ lại wrapper chuyển tiếp và cờ tương thích | Nó đã vi phạm `migrate-callers-then-delete-legacy-apis` | `Hãy xóa các shim tương thích và đường dẫn cũ. Chuyển đổi toàn bộ caller sang interface mới trong cùng một đợt và xóa các test đã lỗi thời.` |
| Agent sửa ảnh chụp tham chiếu hoặc nới lỏng ngưỡng diff để pass | Nó đã làm sai lệch tiêu chuẩn nghiệm thu duy nhất trong `visual-parity` | `Hãy khôi phục ảnh chụp cơ sở gốc và test harness, rồi sửa đúng phần styling bị lệch cho tới khi image diff về bằng không.` |

## Đi tiếp tới đâu

- Nếu thay đổi trải qua nhiều module hoặc vẫn còn câu hỏi thiết kế bỏ ngỏ, hãy quay lại [Chốt contract, kiến trúc và prototype trước khi viết code](03-design-contracts-and-prototypes.md).
- Để tự động xác minh các tính năng mới và phần refactor trên ứng dụng chạy thật, hãy tiếp tục tới [Xây dựng skill xác minh runtime lặp lại cho dự án của bạn](07-build-runtime-verification.md).
- Để chia các module độc lập cho các worker song song và chạy rà soát phản biện trước khi ship, hãy đọc [Phát triển song song và code review đa góc nhìn](09-parallel-work-and-code-review.md).
