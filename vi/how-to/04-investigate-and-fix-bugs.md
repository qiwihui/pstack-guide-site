---
title: "Điều tra và sửa bug với /poteto-mode"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "07"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/04-investigate-and-fix-bugs.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/04-investigate-and-fix-bugs.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Điều tra và sửa bug với `/poteto-mode`

Khi bạn yêu cầu AI sửa thẳng một bug, nó thường chỉ đọc vài dòng code, đoán nguyên nhân rồi chắp vá bằng vài lệnh kiểm tra null. Các bản vá kiểu đó chỉ chặn lỗi trên bề mặt, nhưng lại che giấu vấn đề thực sự.

`/poteto-mode` là điểm khởi đầu tác vụ chính trong `pstack`. Công cụ này chọn Playbook phù hợp từ prompt của bạn và buộc agent phải chứng minh bug bằng output thực tế khi chạy (runtime output) trước khi tìm nguyên nhân gốc và xác minh bản sửa lỗi. Tài liệu này đi qua bốn giai đoạn debug: điều tra chỉ đọc, chẩn đoán tiến trình đang chạy, tái hiện và sửa bug, cùng với việc dùng `/tdd` và ranh giới xử lý flaky test.

## Kịch bản 1: Điều tra code ở chế độ chỉ đọc (`investigation`)

Hãy dùng điều tra chỉ đọc khi bạn muốn biết tại sao một đoạn logic bị lỗi hoặc một thay đổi ảnh hưởng tới những module nào trước khi quyết định sửa code. Nếu prompt của bạn ghi rõ "chỉ điều tra ở chế độ chỉ đọc, không sửa code", `/poteto-mode` sẽ khớp với Playbook `investigation`. Nó chỉ trả về kết quả phân tích và không thay đổi bất kỳ file nào.

```text
/poteto-mode Điều tra lý do endpoint đăng nhập người dùng thỉnh thoảng trả về 401. Chỉ thực hiện điều tra ở chế độ chỉ đọc, không sửa bất kỳ đoạn code nào. Liệt kê đường dẫn file liên quan, luồng xác thực token và các nhánh rẽ kích hoạt mã 401.
```

**Những gì sẽ diễn ra tiếp theo**:

1. Agent sẽ truy vết chuỗi lệnh gọi (call chain) từ hàm đầu vào. Nếu bạn hỏi vì sao code được viết theo cách đó, nó sẽ chạy `/why` để kiểm tra lý do thiết kế trong lịch sử.
2. Phản hồi cuối cùng đưa ra kết luận rõ ràng kèm đường dẫn file liên quan, hoặc bảng so sánh các phương án và đánh đổi. Trạng thái `git status` của repo vẫn sạch, và agent không tạo branch hay PR mới.

Nếu bạn chỉ muốn xem nhanh cách một module hoạt động mà không cần chạy một đợt điều tra đầy đủ, hãy gọi trực tiếp `/how` (xem [Hiểu codebase lạ, quyền sở hữu và lịch sử thiết kế](02-understand-unfamiliar-code.md)).

**Khi chưa gọi tên được vấn đề, hãy bắt đầu với `/reframe`**: có những bug bạn chỉ mô tả được qua triệu chứng, chẳng hạn "khi hai người cùng sửa một đơn hàng, ai lưu sau sẽ ghi đè mất thay đổi của người kia", mà chưa biết vấn đề đó gọi là gì hay tìm ở đâu. Hãy đưa triệu chứng đó cho `/reframe` trước:

```text
/reframe Khi hai người cùng chỉnh sửa một đơn hàng, người lưu sau sẽ ghi đè các trường mà người trước đã thay đổi mà không có cảnh báo nào.
```

Nó sẽ cho bạn biết tên gọi chuẩn trong ngành của loại lỗi này (ở đây là "lost update", thường xử lý bằng optimistic locking và kiểm tra version) rồi viết lại mô tả của bạn bằng các thuật ngữ đó. Đưa mô tả đã viết lại cho `/poteto-mode` để điều tra, agent sẽ đi thẳng vào kiểm tra xem endpoint lưu dữ liệu có đối chiếu version hay không, thay vì thêm một cảnh báo ở frontend rồi coi như xong.

## Kịch bản 2: Chẩn đoán tiến trình đang chạy (`runtime-forensics`)

Một số sự cố không lộ ra trong mã nguồn tĩnh, ví dụ như CPU luôn ở mức 100% khi đang rảnh, bộ nhớ tăng đều không giảm, hoặc hiệu ứng trang bị giật lag. Trong các trường hợp này, hãy yêu cầu agent kiểm tra tiến trình đang chạy thay vì đoán mò từ file nguồn. Playbook `runtime-forensics` bắt buộc agent phải thu thập dữ liệu runtime thực tế trước rồi ánh xạ các điểm bất thường về đúng số dòng trong mã nguồn.

```text
/poteto-mode Tiến trình background worker ở local luôn giữ mức 100% CPU ngay cả khi rảnh. Hãy làm theo quy trình runtime forensics để thu thập CPU profile trực tiếp. Tìm các call stack bận nhất và số dòng mã nguồn tương ứng. Đưa ra bằng chứng chẩn đoán trước và không sửa bất kỳ đoạn code nào.
```

Ở đây, "CPU profile" ghi lại mẫu thời gian thực thi của các hàm, còn "heap snapshot" ghi lại mức sử dụng bộ nhớ tại thời điểm hiện tại.

**Những gì sẽ diễn ra tiếp theo**:

1. Agent khởi chạy hoặc gắn (attach) vào tiến trình mục tiêu để thu thập file profile hoặc snapshot thực tế. Nó chuyển dữ liệu thô cho một subagent trích xuất các call stack chính để output lớn không làm tràn cửa sổ hội thoại của bạn.
2. Phản hồi liệt kê đường dẫn file profile, tên các hàm điểm nóng (hotspot) và số dòng mã nguồn tương ứng. Agent không sửa code cho đến khi bạn xác nhận.

## Kịch bản 3: Tái hiện và sửa bug (`bug-fix`)

Khi bạn xác nhận cần sửa một bug, hãy cho `/poteto-mode` biết triệu chứng, các bước kích hoạt và kết quả kỳ vọng. Nó sẽ chọn Playbook `bug-fix` và cấm agent đoán bừa cách sửa.

```text
/poteto-mode Khi sắp xếp danh sách sản phẩm theo giá tăng dần có phân trang, một số mục bị biến mất ở trang 2 nếu nhiều sản phẩm có cùng mức giá. Hãy tái hiện lỗi này trên endpoint local trước, tìm nguyên nhân gốc, sửa nó và dán output curl trước và sau khi sửa.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Tái hiện ở local trước.** Agent tự kích hoạt bug trong môi trường thật, chẳng hạn gọi API local, chạy lệnh CLI hoặc mở trang web. Nó không đẩy việc chạy tái hiện sang cho bạn.
2. **Khoanh vùng theo kiểu tìm kiếm nhị phân.** Agent liệt kê các nguyên nhân tiềm năng và loại trừ từng cái bằng log hoặc breakpoint cho đến khi có bằng chứng runtime cụ thể. Nếu hai lần sửa theo cùng một giả thuyết đều không khắc phục được bug, nó sẽ dừng lại, bỏ giả thuyết đó và bắt đầu điều tra lại.
3. **Chốt interface trước khi sửa.** Nếu bản sửa làm thay đổi interface hàm qua nhiều file, agent sẽ chạy `/architect` để xác nhận cấu trúc trước khi chỉnh sửa. Khi có sẵn đường chạy test local gọn nhẹ, nó sẽ viết một regression test đang fail trước rồi mới commit bản sửa lên trên.
4. **Kiểm tra lại trên cùng môi trường.** Sau khi sửa, agent chạy lại bài kiểm tra trên đúng môi trường đã dùng để tái hiện bug. Nó dán output thô cho thấy lỗi trước khi sửa và thành công sau khi sửa.

## Kịch bản 4: Dẫn dắt việc sửa lỗi bằng `/tdd` và xử lý flaky test

Khi một bug có test target ở local rõ ràng và chi phí chạy thấp, hãy gọi `/tdd` để khóa bản sửa vào chu trình red, green và refactor. Một khi bug đã rõ trong ngữ cảnh, ngay cả prompt ngắn như `/tdd implement` cũng đủ dùng:

```text
/tdd implement Với lỗi mất mục khi phân trang các sản phẩm cùng giá, hãy viết regression test nhỏ nhất đang fail trước và xác nhận lý do nó fail, áp dụng bản sửa tối thiểu cho đến khi test xanh, rồi dọn dẹp và dán output test trước và sau khi sửa.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Red, green rồi gọn gàng.** Agent chọn file test hiện có gần nhất, viết một bài test tập trung mã hóa hành vi mong muốn (không sao chép lại cách cài đặt hiện tại), xác minh nó fail đúng lý do dự kiến, áp dụng bản sửa production nhỏ nhất, chạy lại đến khi xanh và refactor nhẹ nhàng mà không làm yếu đi các assertion sẵn có.
2. **Ranh giới rõ ràng: thà không thêm test còn hơn viết test tệ.** Nếu việc thêm unit test đòi hỏi dựng harness nặng nề, dùng mock dễ gãy, hạ tầng end-to-end chậm chạp hoặc sửa hàng loạt fixture không liên quan, `/tdd` sẽ không ép viết unit test mà chuyển sang bước kiểm tra thực thi thật gần nhất (script chuyên biệt, lệnh CLI tái hiện, tự động hóa trình duyệt hoặc kiểm tra assertion trên log).
3. **Xử lý flaky test.** Với các lỗi lúc có lúc không, agent sẽ biến bài test thành tất định (deterministic) trước (kiểm soát clock, seed hoặc thứ tự kích hoạt) và ghi lại chính xác tín hiệu được khóa chặt trước khi đưa bản sửa vào. Nếu không thể tạo bằng chứng fail trước khi sửa một cách tất định, nó sẽ nêu rõ lý do và chỉ ra bài kiểm tra hồi quy gần nhất được dùng thay thế.

## Cách chỉnh lại AI khi nó bỏ qua các bước

Ngay cả khi đã bật `/poteto-mode`, đôi lúc agent vẫn bỏ qua bước. Khi thấy bất kỳ dấu hiệu nào dưới đây, bạn chỉ cần sao chép câu phản hồi tương ứng và gửi đi mà không phải viết lại toàn bộ prompt:

| Những gì bạn thấy | Chuyện gì đã sai | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Bạn chỉ yêu cầu điều tra, nhưng agent bắt đầu sửa file | Nó đã vượt quá ranh giới chỉ đọc và sửa code trước khi được xác nhận | `Tôi chỉ yêu cầu điều tra nguyên nhân gốc, không yêu cầu sửa code. Hãy hoàn tác các chỉnh sửa và quay lại xác định nguyên nhân.` |
| Agent báo "build passed" hoặc "đã sửa" nhưng không có output khi chạy thật | Nó đã đánh tráo bước kiểm tra build cho bước xác minh chức năng thực tế | `Hãy áp dụng nguyên tắc prove-it-works. Dán output trước và sau khi sửa từ endpoint hoặc trang thực tế, đừng chỉ dán log build.` |
| Agent thêm lệnh kiểm tra null bằng `if` mà không tái hiện bug | Nó đang che giấu triệu chứng thay vì sửa nguyên nhân gốc | `Hãy áp dụng nguyên tắc fix-root-causes. Đưa ra bằng chứng runtime kích hoạt lỗi trước khi sửa nguyên nhân gốc.` |
| Agent viết test phụ thuộc nhiều mock dễ gãy hoặc xóa một assertion bị flaky | Nó đã vi phạm nguyên tắc "thà không thêm test còn hơn viết test tệ" và các rào chắn về tính tất định | `Hãy bỏ các test lạm dụng mock gắn chặt với chi tiết nội bộ và dùng bước kiểm tra thực thi gần nhất. Với lỗi flaky, hãy làm cho điều kiện kích hoạt tất định trước rồi ghi lại tín hiệu đã khóa.` |

## Đọc tiếp ở đâu

- Để mô tả triệu chứng và điều kiện nghiệm thu sắc nét hơn ngay từ prompt đầu tiên, hãy quay lại [Đặt khung prompt và điều hướng công việc](01-frame-prompts-and-steer.md).
- Để nắm một phân hệ lạ hoặc lịch sử thiết kế của nó trước khi debug, hãy đọc [Hiểu codebase lạ, quyền sở hữu và lịch sử thiết kế](02-understand-unfamiliar-code.md).
- Để biến các bước tái hiện và kiểm tra bằng chứng lặp đi lặp lại ở local thành một skill tái sử dụng được trong repo, hãy xem [Xây dựng skill xác minh runtime lặp lại cho dự án](07-build-runtime-verification.md).
- Để chuẩn hóa các bước kiểm tra debug định kỳ và quy tắc kỹ thuật cho cả nhóm, hãy xem [Chuẩn hóa tiêu chuẩn nhóm, quy tắc TypeScript và custom skill](13-team-standards-and-custom-skills.md).
