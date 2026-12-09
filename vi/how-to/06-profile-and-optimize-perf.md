---
title: "Đo điểm nghẽn và tối ưu hiệu năng với /poteto-mode"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "09"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/06-profile-and-optimize-perf.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/06-profile-and-optimize-perf.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Đo điểm nghẽn và tối ưu hiệu năng với `/poteto-mode`

Khi bạn yêu cầu AI tối ưu thẳng một đoạn code chậm, nó thường thêm vội một lớp cache hoặc tinh chỉnh một vòng lặp, thậm chí tuyên bố đã tăng tốc đáng kể mà không hề đo đạc. Tối ưu không đo đạc thường không giúp ích gì và còn có thể tạo ra các bug tinh vi.

Trong `pstack`, việc xử lý hiệu năng tuân theo nguyên lý `explain-the-number`: trước khi tin tưởng, báo cáo hay hành động dựa trên bất kỳ con số hiệu năng nào, hãy xác định đúng điểm nghẽn thực sự đang giới hạn nó và loại trừ lỗi đo đạc hoặc lỗi âm thầm. Hãy dùng `perf-issue` để sửa một endpoint hoặc job bị chậm, `trace-forensics` để kiểm tra các file profile đã lưu, `hillclimb` để tinh chỉnh qua nhiều vòng lặp, và `/benchmark-checklist` để thẩm định mọi bộ số liệu.

## Kịch bản 1: Sửa một endpoint hoặc job bị chậm (`perf-issue`)

Khi một endpoint hoặc job chậm rõ rệt, hãy nêu trực tiếp triệu chứng và mục tiêu của bạn. Trước tiên, agent sẽ thu thập một baseline trace (bản ghi độ trễ và phân bố lời gọi dưới tải thực tế trước khi tối ưu, dùng làm mốc so sánh trước và sau), sau đó mới định vị và xử lý điểm nghẽn.

```text
/poteto-mode Endpoint tổng hợp đơn hàng GET /api/orders/summary đang có độ trễ P95 là 900 ms, mục tiêu là dưới 250 ms. Hãy thu thập baseline trace trước và kiểm tra bằng benchmark-checklist, sau đó định vị và sửa điểm nghẽn theo quy trình tối ưu hiệu năng, cuối cùng đối chiếu các file trace artifact trước và sau khi sửa.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Thu thập và xác minh baseline trước.** Agent chạy control skill tương ứng để thu thập baseline trace, kiểm tra độ tin cậy của trace bằng `/benchmark-checklist`, rồi dùng dữ liệu đó để định vị điểm nghẽn.
2. **Đi lần lượt qua 7 quy tắc tối ưu.** Agent thử nghiệm các thay đổi theo đúng thứ tự chi phí chỉnh sửa từ thấp đến cao, và dừng ngay khi một phương án nhẹ hơn đã đạt mục tiêu thay vì viết lại thuật toán một cách mù quáng:
   1. **Không làm gì cả.** Loại bỏ các phần việc mà kết quả của chúng không ai sử dụng, thay vì cố làm chúng chạy nhanh hơn.
   2. **Làm một lần, không lặp lại.** Tái sử dụng hoặc cache lại các kết quả đã được tính toán trước đó.
   3. **Làm ít đi.** Thu hẹp phạm vi xử lý, số lượng field hoặc kích thước batch.
   4. **Làm sau.** Trì hoãn phần việc bằng lazy loading cho đến khi thực sự cần đến.
   5. **Làm ở hậu trường.** Đẩy phần việc sang tác vụ nền bất đồng bộ (async) hoặc tính toán trước.
   6. **Làm song song.** Chạy đồng thời các bước chậm độc lập với nhau.
   7. **Làm theo cách rẻ hơn.** Chỉ thay đổi thuật toán hoặc cấu trúc dữ liệu nếu sáu bước đầu vẫn chưa đạt mục tiêu.
3. **Xác minh từng đơn vị và đối chiếu artifact.** Với các thay đổi vượt ra ngoài ranh giới một hàm, agent sẽ chạy `/architect` trước để chốt cấu trúc, giao phần triển khai cho một subagent, xác minh từng unit và thu thập trace sau khi sửa. Agent nạp cả hai file trace vào SQLite để so sánh. Kết quả chưa đủ cơ sở kết luận hoặc phép đo rơi vào sai nhánh code sẽ không vượt qua bước xác minh. Báo cáo cuối cùng nêu rõ giá trị baseline, giá trị sau khi sửa, tỷ lệ phần trăm thay đổi và đường dẫn các file trace.

**Khi bạn chỉ biết nó "chậm" nhưng không rõ chậm ở đâu**: một mô tả như "trang danh sách bị giật lag khi có nhiều dữ liệu, đặc biệt là lúc cuộn trang" rất khó chuyển thành tiêu chí nghiệm thu. Hãy dùng `/reframe` trước để biến triệu chứng thành thứ đo đếm được:

```text
/reframe Trang danh sách bị giật lag khi có nhiều dữ liệu, đặc biệt là lúc cuộn trang. Ít dữ liệu thì chạy bình thường.
```

Công cụ này tách bạch các nguyên nhân có khả năng xảy ra (render quá nhiều node, tính toán lại sau mỗi lần cuộn, long task làm nghẽn main thread), chỉ ra chỉ số cần đo cho từng trường hợp, và cung cấp các thuật ngữ tương ứng như "virtualized list" và "long task". Sau khi chọn nguyên nhân khả dĩ nhất, bạn viết một prompt `/poteto-mode` kèm giá trị baseline và giá trị mục tiêu theo đúng mẫu ở trên.

## Kịch bản 2: Phân tích các file trace đã lưu (`trace-forensics`)

Khác với `runtime-forensics` vốn gắn trực tiếp vào một tiến trình đang chạy, `trace-forensics` kiểm tra **các trace artifact đã lưu ở local** (chẳng hạn `.cpuprofile`, `.json.gz`, `.heapsnapshot` hoặc file hang dump). Nó chỉ đọc dữ liệu có sẵn và không chạy lại chương trình.

```text
/poteto-mode Thực hiện theo quy trình trace-forensics để phân tích artifacts/worker.cpuprofile. Tìm các nhánh gọi hàm chậm nhất kèm file mã nguồn và số dòng tương ứng. Chỉ đưa ra kết luận chẩn đoán, không sửa bất kỳ đoạn code nào.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Phân tích cú pháp trong một subagent tách biệt.** Với các file trace lớn, agent điều phối một subagent nạp các mẫu (sample), stack frame hoặc node vào SQLite để truy vấn, rồi chỉ trả về bản tóm tắt ngắn gọn cho cuộc hội thoại chính để dữ liệu thô không làm đầy context window.
2. **Định vị điểm nóng và chuỗi tham chiếu giữ bộ nhớ.** Với độ trễ, agent dựng cây lời gọi nóng (hot call tree). Với rò rỉ bộ nhớ, nó lần ngược chuỗi GC retainer (đường dẫn tham chiếu đang ngăn bộ thu gom rác giải phóng bộ nhớ) về tới nguồn. Với file hang dump, nó xác định các thread đang bị chặn và đối tượng mà chúng đang chờ.
3. **Ánh xạ về mã nguồn và nêu rõ mức độ tin cậy.** Các stack frame nóng được ánh xạ về file và số dòng thông qua thông tin symbol, và agent sẽ ghi nhận trung thực nếu thiếu bất kỳ symbol nào. Nếu có cặp file trước và sau, agent sẽ đối chiếu cả hai để xác nhận. Nếu chỉ có một file trace duy nhất, nó gắn nhãn phát hiện đó là giả thuyết mạnh nhất được dữ liệu trace ủng hộ và trả về bản chẩn đoán chỉ đọc mà không chỉnh sửa code.

## Kịch bản 3: Chạy tối ưu chỉ số qua nhiều vòng lặp (`hillclimb`)

Khi mục tiêu không phải là một bản sửa lỗi đơn lẻ mà là kéo một chỉ số cốt lõi xuống dưới ngưỡng mục tiêu, hãy dùng vòng lặp `hillclimb`. Nó áp đặt kỷ luật thực nghiệm từng bước nghiêm ngặt: **mỗi vòng chỉ thay đổi một giả thuyết và đo một lần; chỉ giữ lại và commit riêng thay đổi đó khi chỉ số vượt qua ngưỡng nhiễu và toàn bộ kiểm tra hồi quy đều đạt, ngược lại thì revert hoàn toàn**. Nó không bao giờ chồng chất các chỉnh sửa chưa được kiểm chứng.

```text
/poteto-mode Job đối soát thanh toán ban đêm hiện có thời gian chạy trung vị là 48 giây. Mục tiêu là tinh chỉnh lặp đi lặp lại cho tới khi thời gian chạy giảm hơn 50%, chạy ít nhất 10 vòng. Thực hiện theo quy trình hillclimb: xây dựng và đóng băng bộ đo lường (measurement harness) trước, đồng thời ghi nhận mọi lần thử vào decision.tsv.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Hiệu chỉnh và đóng băng bộ đo lường.** Agent chọn một workload thực tế tái hiện được tình trạng chậm, khóa cố định một chỉ số cùng chiều hướng cải thiện, và đặt quy tắc dừng kết hợp mức cải thiện mục tiêu với số vòng tối thiểu để tránh dừng sớm do nhiễu. Bộ đo lường phải vượt qua kiểm tra độ nhạy cao/thấp và `/benchmark-checklist`, in ra số lượng lỗi và khối lượng công việc thực sự đã thực hiện trước khi được đóng băng. Các vòng tiếp theo lấy giá trị trung vị qua nhiều lần chạy phía sau một cổng kiểm tra hồi quy đạt xanh toàn bộ.
2. **Duy trì nhật ký quyết định.** Dùng `/show-me-your-work`, agent duy trì một file `decision.tsv` chưa commit để ghi lại giả thuyết của từng vòng, thay đổi đã thực hiện, chỉ số trước và sau, trạng thái kiểm tra hồi quy cùng quyết định giữ lại hay revert.
3. **Lặp lại và vượt qua điểm bão hòa.** Mỗi vòng đề xuất một giả thuyết cụ thể bám sát kiến trúc (tuân theo thứ tự 7 quy tắc, không dừng sớm cho tới khi đạt điều kiện dừng). Các giả thuyết không xung đột được giao cho các subagent trong các worktree tách biệt để thăm dò song song. Khi chạm điểm bão hòa, agent chuyển sang nhóm quy tắc khác, kết hợp các cải thiện tiệm cận ngưỡng hoặc đơn giản hóa code, luôn đặt tính đúng đắn và sự đơn giản lên trên con số thuần túy.

## Kiểm tra mọi bộ số liệu với `/benchmark-checklist`

`/benchmark-checklist` là hình thức thực thi của nguyên lý `explain-the-number`. `perf-issue` và `hillclimb` tự động chạy bước này; hãy gọi trực tiếp bất cứ khi nào bạn chạy benchmark bên ngoài hai Playbook đó, dự định đưa một con số tăng tốc vào PR, hoặc muốn kiểm chứng nhận định của ai đó nghe có vẻ quá tốt đến mức khó tin (xem [Review PR của đồng đội và xử lý thread phản hồi](10-review-others-prs-and-threads.md) khi review số liệu của đồng đội):

```text
/benchmark-checklist Thẩm định tuyên bố tăng tốc 40% của luồng xuất đơn hàng trước khi đưa vào PR: xác nhận yếu tố giới hạn đang hoạt động, cấu hình production ở cả hai phía, cùng giá trị trung vị và biên độ dao động qua 5 vòng chạy xen kẽ.
```

Ngay cả khi chỉ kiểm tra nhanh một lần chạy, hãy xác minh mục 4 và mục 7 rồi nêu rõ rằng mới chỉ thực hiện một lần chạy. Trước khi chạy, hãy ghi lại nhận định kỳ vọng, đọc xem bộ đếm thời gian của script thực sự đo cái gì, và kiểm tra tải máy cùng số core bằng `uptime` và `nproc`. Sau đó trả lời 7 câu hỏi dưới đây bằng bằng chứng từ lần chạy thực tế:

1. **Tại sao nó không nhanh gấp đôi?** Xác định yếu tố đang giới hạn thông lượng (chẳng hạn CPU đơn nhân, I/O, syscall hoặc công cụ tạo tải đã bão hòa). Các lần chạy có gắn profiler không được tính vào kết quả cuối cùng.
2. **Cả hai phía có chạy với cấu hình production không?** Bản build release, batch transaction, connection pool và trạng thái cache nóng/lạnh phải khớp nhau để cấu hình mặc định không giả dạng thành khác biệt về code.
3. **Kết quả có vượt quá giới hạn vật lý không?** Kiểm tra băng thông, giới hạn tính toán và giới hạn Amdahl (loại bỏ một bước chiếm 10% thời gian chỉ cho mức tăng tốc tổng thể tối đa khoảng 11%). Vượt quá giới hạn này đồng nghĩa với việc một phần công việc thực tế đã bị bỏ qua.
4. **Có lỗi âm thầm nào xảy ra không?** Đếm tỷ lệ thất bại và kiểm tra tính đúng đắn của dữ liệu đầu ra. Việc thoát sớm do lỗi thường tạo ra mức tăng tốc giả.
5. **Kết quả có tái lập được không?** Chạy ít nhất 5 vòng A/B xen kẽ rồi xem xét giá trị trung vị và biên độ dao động. Mức chênh lệch nhỏ hơn nhiễu đồng nghĩa với việc không có khác biệt đo được.
6. **Nó có tạo ra khác biệt ở mức end-to-end không?** Kết hợp microbenchmark với độ trễ end-to-end dưới dung lượng dữ liệu và mức độ đồng thời thực tế để xác nhận mức cải thiện cục bộ thực sự giúp giảm thời gian chờ.
7. **Công việc có thực sự chạy bên trong khoảng thời gian được đo không?** Xác nhận request đã tới được server, code đã đọc và ghi dữ liệu, đồng thời kết quả đã được sử dụng, nhằm loại trừ các generator chưa được duyệt, các lời gọi async chưa await hoặc cơ chế loại bỏ dead code.

Mở đầu báo cáo cuối cùng bằng kết luận (nhanh hơn, chậm hơn, không có khác biệt đo được hoặc chưa đủ cơ sở kết luận), tiếp theo là các con số kèm đơn vị, số vòng chạy, biên độ dao động và yếu tố giới hạn đang hoạt động. Nếu bạn không thể gọi tên yếu tố giới hạn hoặc một phía chạy ở trạng thái chưa tinh chỉnh, hãy đánh dấu kết luận là chưa đủ cơ sở kết luận.

## Đọc tiếp ở đâu

- Nếu tình trạng chậm còn đi kèm lỗi chập chờn hoặc hiện tượng CPU quay không tải ở một tiến trình đang chạy, hãy quay lại [Điều tra và sửa bug với `/poteto-mode`](04-investigate-and-fix-bugs.md) để xem phần `runtime-forensics`.
- Khi thẩm định các con số benchmark của đồng đội trong lúc code review, hãy đọc [Review PR của đồng đội và xử lý thread phản hồi](10-review-others-prs-and-threads.md).
- Để cân đối chi phí chạy `hillclimb` nhiều vòng với hiệu quả mang lại và biết khi nào nên dừng, hãy xem [Giới hạn chi phí, nâng cấp và câu hỏi thường gặp khi xử lý sự cố](14-cost-boundaries-and-troubleshooting.md).
