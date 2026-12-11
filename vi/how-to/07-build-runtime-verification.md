---
title: "Xây dựng skill xác minh runtime lặp lại cho dự án của bạn"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "10"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/07-build-runtime-verification.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/07-build-runtime-verification.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Xây dựng skill xác minh runtime lặp lại cho dự án của bạn

Mỗi khi bạn bắt đầu một cuộc hội thoại AI mới, agent hành xử như thể mới nhìn thấy repository của bạn lần đầu. Nó không biết cách khởi động các service local, tài khoản test lấy từ đâu, hay cách mô phỏng thao tác click và lệnh của người dùng thật. Kết quả là nó thường dừng lại sau khi chạy xong unit test hoặc để sót các tiến trình mồ côi chiếm giữ cổng (port) local.

`pstack` cung cấp hai skill đồng hành cho việc này. `/create-verification-skill` xây dựng một sổ tay điều khiển và thu thập bằng chứng dành riêng cho dự án ngay bên trong repository của bạn dưới dạng một skill local tên là `/verify-*`. `/maintain-verification-skill` kiểm tra mã nguồn và chạy lại các bước kiểm tra trên một instance đang chạy sau khi business logic thay đổi, giúp tài liệu xác minh luôn khớp với hành vi thực tế.

## Tạo sổ tay xác minh cho dự án với `/create-verification-skill`

Hãy chạy `/create-verification-skill` trong bất kỳ repository nào mà agent phải lặp đi lặp lại việc xác minh trang web, HTTP API hoặc công cụ CLI. Ở đây, "harness" là một công cụ có thể viết script để điều khiển như Playwright, `curl`, hoặc pseudo-terminal (PTY) dùng để vận hành ứng dụng thay cho người dùng.

```text
/create-verification-skill Tạo một local verification skill cho cổng quản lý ticket trong repository này. Giao diện chính là web admin portal (kèm một bộ lệnh CLI để import). Nó cần khởi động các service local từ một thư mục dữ liệu trống, xác minh việc tạo ticket và chuyển đổi trạng thái, đồng thời lưu ảnh chụp màn hình và terminal log làm bằng chứng.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Đọc repository trước khi đặt câu hỏi.** Agent kiểm tra các script khởi động, cấu hình test và tài liệu để trả lời năm câu hỏi: người dùng thực sự tương tác với giao diện nào (Surface), cách khởi động ở local (Run), công cụ nào điều khiển nó (Drive), cần thu thập bằng chứng gì (Observe), và nhiều instance có thể chạy song song cạnh nhau không (Isolate). Nó chỉ hỏi bạn những gì code không thể trả lời, chẳng hạn thông tin đăng nhập local bị thiếu hoặc các key bên ngoài. Nếu code hiện tại không thể khởi động, nó sẽ sửa lỗi khởi động hoặc báo cáo điểm nghẽn thay vì viết các bước dựa trên code đang lỗi.
2. **Tạo một skill cho agent tiếp theo chưa quen codebase.** File được tạo nằm tại `.cursor/skills/verify-<app>/SKILL.md` (hoặc `.agents/skills/verify-<app>/SKILL.md` trong Antigravity) và gồm sáu phần cố định:
   - **Launch**: Các lệnh khởi động từ một thư mục dữ liệu trống đến trạng thái sẵn sàng hoàn toàn, bao gồm migration, seed data và các tín hiệu sẵn sàng thực tế; các CLI chạy ngắn hạn sẽ build một lần và mở một phiên terminal mới cho mỗi lần chạy.
   - **Doctor**: Một lệnh health check chỉ đọc duy nhất để xác minh instance đang chạy, phiên bản build, tiến trình giữ port và trạng thái đăng nhập.
   - **Drive**: Các bước thao tác dựa trên nhãn nút thật, ARIA role, đường dẫn route hoặc command prompt thay vì tọa độ màn hình dễ gãy.
   - **Evidence**: Các quy tắc yêu cầu đi qua đường dẫn người dùng thật, ghi lại cả thao tác lẫn trạng thái kết quả (bao gồm ghi file hoặc bản ghi database), và chỉ rõ nơi lưu bằng chứng.
   - **Cleanup**: Chỉ dừng các tiến trình do chính lần chạy đó khởi tạo và dọn dữ liệu tạm, tuyệt đối không kill tiến trình theo tên và luôn giữ nguyên vẹn các file bằng chứng sau khi dọn dẹp.
   - **Helpers**: Cấp quyền thực thi cho các script trợ giúp kèm hướng dẫn sử dụng trong tài liệu chính.
3. **Khởi tạo bản đồ tính năng (feature map).** Agent tạo `features/README.md` làm mục lục cùng 3 đến 5 file tính năng cốt lõi, mỗi file dùng bốn phần cố định: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, và `Gotchas`. Nếu việc thiếu seed data làm tắc một luồng, agent sẽ đánh dấu luồng đó thất bại và ghi rõ lý do vào `Gotchas` thay vì nới lỏng các bước kiểm tra.
4. **Chạy một lượt kiểm tra end-to-end đầy đủ trước khi bàn giao.** Agent chạy Launch, Doctor, điều khiển ít nhất một tính năng, thu thập bằng chứng và Cleanup, sau đó xác minh rằng bằng chứng vẫn còn nguyên sau bước Cleanup. Nếu lượt kiểm chứng đó thất bại, đừng dùng kết quả vừa tạo.

## Gọi `/verify-*` trong quá trình phát triển hằng ngày

Sau khi sổ tay xác minh đã được tạo và vượt qua lượt chạy thử, bạn có thể tham chiếu nó ngay trong các tác vụ `/poteto-mode` khi xây dựng tính năng hoặc sửa bug, hoặc gọi trực tiếp lệnh đã tạo (ví dụ: `/verify-order-portal` cho dự án tên `order-portal`):

```text
/verify-order-portal Xác minh "ticket assignment" và "status transitions" dựa theo feature map, đồng thời lưu ảnh chụp màn hình trước và sau cùng bản ghi thay đổi trong database.
```

**Những gì sẽ diễn ra tiếp theo**:

1. Agent chạy bước kiểm tra `Doctor` từ sổ tay, sau đó đi theo các điểm vào của người dùng và các lệnh điều khiển trong `features/` cho các luồng được yêu cầu.
2. Nếu một nút trên trang, trường API hoặc cờ CLI khác với feature map, nó sẽ dừng lại và báo cáo chính xác chỗ không khớp hoặc bằng chứng lỗi thay vì tự đoán một đường vòng.

## Thiết kế CLI nội bộ và ops script cho cả người và agent (`build-the-lever`)

Commit skill xác minh mới chỉ là bước một; tiếp theo, hãy áp dụng nguyên lý `build-the-lever`. Bất cứ khi nào các agent qua nhiều phiên cứ phải viết đi viết lại các script dùng một lần để click qua UI, seed test data hoặc kiểm tra trạng thái database, hãy ngừng trả khoản thuế token đó và commit một CLI điều khiển gọn nhẹ để `/verify-*` gọi thay thế.

Một CLI điều khiển nội bộ mà cả con người lẫn agent đều sử dụng tin cậy có sáu đặc điểm:

- **Một vài subcommand có thể kết hợp**: mỗi lệnh làm việc thực chất thay vì phơi bày hàng tá wrapper mỏng.
- **`--dry-run` cho các thao tác phá hủy**: xem trước tác động trước khi xóa sạch trạng thái, rollback theo lô hoặc gửi thông báo.
- **Khám phá tính năng theo từng bước**: các subcommand hé lộ dần các tùy chọn chuyên sâu thay vì đổ toàn bộ cờ lệnh ra cùng một lúc.
- **Thông báo lỗi chỉ rõ hướng xử lý**: lỗi cho người gọi biết cần sửa cờ nào hoặc cần chạy lệnh điều kiện tiên quyết nào tiếp theo.
- **Nội dung `--help` đầy đủ**: nêu rõ các cờ, điều kiện tiên quyết và ví dụ tối thiểu chạy được ngay.
- **Output JSON dễ đọc cho máy**: có cờ `--json` để agent phân tích các trường có cấu trúc một cách sạch sẽ thay vì dùng regex dễ gãy.

Trong khi xây dựng công cụ đòn bẩy đó, hãy làm cho bước thiết lập môi trường dev local cũng có thể lặp lại được: bao gồm dữ liệu seed sẵn, các tài khoản test cố định, và một lệnh duy nhất đưa môi trường lên giống hệt nhau mỗi lần chạy. Hãy yêu cầu agent xây dựng trực tiếp:

```text
/poteto-mode Các agent cứ phải viết script dùng một lần để seed ticket fixture và kiểm tra trạng thái chuyển đổi. Hãy áp dụng build-the-lever để thêm một control CLI nhỏ (với các subcommand seed, reset, và inspect) hỗ trợ --help, --json, và --dry-run cho reset, sau đó nối nó vào /verify-order-portal và chứng minh nó chạy được trên môi trường thật.
```

## Giữ feature map luôn đồng bộ với `/maintain-verification-skill`

Khi business code phát triển, các feature map và script điều khiển sẽ bị lỗi thời (gọi là doc drift). Hãy chạy `/maintain-verification-skill` ít nhất mỗi ngày một lần (lý tưởng nhất là chạy theo lịch tự động) hoặc sau các đợt cập nhật lớn để agent đối chiếu lại tài liệu với mã nguồn và chạy lại toàn bộ xác minh trên môi trường thật.

```text
/maintain-verification-skill Kiểm tra verification skill trong repository này, rà soát endpoint batch export mới và các thông báo lỗi phân quyền, cập nhật các mục feature map đã lỗi thời, và chạy một lượt đầy đủ trên môi trường thật.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Ranh giới chỉnh sửa nghiêm ngặt: tuyệt đối không chạm vào code ứng dụng.** Mọi chỉnh sửa chỉ nằm gọn trong thư mục verification skill (`SKILL.md`, `features/`, và các script trợ giúp). Tài liệu sai hoặc script cũ được sửa lại; lỗi hồi quy thực sự của ứng dụng được ghi nhận thành lỗi sản phẩm mà không sửa code ứng dụng hay nới lỏng tài liệu để che giấu.
2. **Kiểm tra chéo mã nguồn song song trước, rồi chạy mọi tính năng trên môi trường thật.** Sau khi kiểm tra `features/README.md`, các subagent chỉ đọc sẽ kiểm tra từng file tính năng song song với mã nguồn, rồi agent chính điều khiển **mọi tính năng** trực tiếp trên môi trường thật, giữ nguyên vẹn bằng chứng và không để sót tiến trình nào.
3. **Chỉ có đúng ba kết quả rõ ràng:** `clean` (bao phủ đầy đủ, không sửa gì và không mở PR), `changed` (một PR chỉ chứa các bản sửa tài liệu hoặc script đã được xác minh trên môi trường thật), hoặc `blocked` (nêu đích danh quyền, biến môi trường hoặc phụ thuộc bên ngoài bị thiếu và không mở PR).

## Các lỗi thường gặp và cách chỉnh lại

| Những gì bạn thấy | Chuyện gì đã sai | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Agent dừng lại sau khi viết tài liệu mà không có bằng chứng chạy thật | Nó đã giao một bản nháp chưa được kiểm thử | `Hãy làm theo bước 4 của create-verification-skill: chạy một lượt đầy đủ gồm Launch, Doctor, Drive, thu thập bằng chứng và Cleanup, và xác nhận các file bằng chứng vẫn còn sau bước Cleanup.` |
| Trong lúc bảo trì, nó sửa code ứng dụng hoặc xóa bỏ các bước bị fail | Nó đã vượt qua ranh giới chỉnh sửa của thư mục xác minh | `Quá trình bảo trì không được sửa code ứng dụng hay làm yếu đi các tiêu chí nghiệm thu. Hãy ghi nhận riêng mọi lỗi hồi quy sản phẩm thành khoảng trống sản phẩm, và chỉ sửa tài liệu hoặc script bên trong thư mục verify.` |
| Hai instance đụng độ nhau và làm rối loạn trạng thái local | Các bước kiểm tra cô lập không chặn được việc điều khiển một instance đang dùng chung | `Ứng dụng này không hỗ trợ chạy song song nhiều instance. Hãy cập nhật Doctor và các quy tắc cô lập trong SKILL.md để từ chối rõ ràng việc dùng lại một shared instance đang chạy.` |

## Đọc tiếp ở đâu

- Đưa ngay lệnh `/verify-*` mới của bạn vào quy trình debug hằng ngày trong [Điều tra và sửa bug với `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Với các lỗi tranh chấp đồng thời (concurrency race) và trường hợp biên của state machine mà các lượt chạy thực tế hiếm khi chạm tới, hãy đọc tiếp [Bắt bug concurrency và state machine bằng xác minh hình thức và statechart](08-formal-verification-and-statecharts.md).
- Để chuẩn hóa quy chuẩn nhóm và đóng gói thêm các skill cho repository, hãy đọc [Chuẩn hóa tiêu chuẩn nhóm, quy tắc TypeScript và custom skill](13-team-standards-and-custom-skills.md).
- Để hiểu vì sao xác minh tin cậy phải đi trước việc mở rộng agent song song, hãy xem [Vì sao cần kiểm chứng trước khi mở rộng song song](../explanation/01-why-verification-precedes-scale.md).
