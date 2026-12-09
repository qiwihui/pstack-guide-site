---
title: "Bắt bug concurrency và state machine bằng xác minh hình thức và statechart"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "11"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/08-formal-verification-and-statecharts.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/08-formal-verification-and-statecharts.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Bắt bug concurrency và state machine bằng xác minh hình thức và statechart

Unit test và xác minh khi chạy thực tế bao phủ các luồng bạn chủ động kích hoạt. Những bug concurrency như hai request cùng trừ tồn kho của một mặt hàng xuống mức âm, hoặc lease của một job hết hạn ngay giữa lúc ghi dữ liệu, rất hiếm khi tái hiện ổn định trong các bài test thông thường.

Trước khi thêm lock hoặc mô hình hóa một giao thức khóa, hãy áp dụng `separate-before-serializing-shared-state`: tự hỏi liệu các actor chạy đồng thời có thực sự cần cùng ghi vào một file, key hoặc state object hay không. Khi các actor chỉ công bố các sự kiện độc lập, hãy cấp cho mỗi actor một file, key hoặc thư mục riêng rồi gộp lại khi đọc để loại bỏ ghi đè dùng chung ngay từ đầu. Chỉ khi một đích ghi dùng chung thực sự là bất biến bắt buộc (chẳng hạn tồn kho không âm hoặc không bao giờ chạy đồng thời cùng một job hai lần), bạn mới tuần tự hóa có cấu trúc bằng lock, single writer hoặc compare-and-swap, sau đó kiểm chứng bằng xác minh hình thức trên mọi thứ tự đan xen trong giới hạn đã đặt.

Trong `pstack`, ba lệnh tạo thành một vòng lặp khép kín: `/create-formal-verification-skill` tạo tài sản xác minh, `/maintain-formal-verification-skill` giữ cho mô hình luôn đồng bộ khi code thay đổi, và `/statechart` chuyển đổi mô hình TLA+ thành statechart dễ đọc theo ngôn ngữ nghiệp vụ đồng thời trực quan hóa trực tiếp các chứng minh Lean 4.

## Kịch bản 1: Tạo xác minh hình thức cho các bất biến trọng yếu (`/create-formal-verification-skill`)

Với các logic có mức độ rủi ro cao mà unit test hiếm khi chạm tới như lock, gia hạn lease, tính idempotent khi retry hay workflow có trạng thái, hãy giao phạm vi đó cho `/create-formal-verification-skill` để sinh ra một skill xác minh có thể chạy lặp lại ở cấp dự án.

```text
/create-formal-verification-skill Logic giữ chỗ tồn kho và nhả giữ chỗ khi quá hạn của repository có thể gây bán quá số lượng khi các đơn hàng và yêu cầu hủy chạy đồng thời. Hãy xây dựng xác minh hình thức cho đoạn code này và kiểm tra xem bất biến "tồn kho đang giữ chỗ cộng tồn kho còn lại luôn bằng tổng tồn kho" có đúng hay không.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Chọn đúng công cụ cho thuộc tính cần kiểm tra.** Agent nhắm vào cam kết nghiệp vụ mạnh nhất trong code thay vì một hàm biên dễ kiểm tra. Với thứ tự sự kiện đồng thời, nó mặc định dùng kiểm tra mô hình **TLA+**. Với các thuộc tính trên đầu vào hoặc cấu trúc dữ liệu ngay trong code, nó ưu tiên trình xác minh ở cấp độ ngôn ngữ lập trình đó, hoặc chuyển sang generative input testing trên code thật và giải thích rõ lý do.
2. **Tạo skill cục bộ trong repo gắn với mã nguồn.** Nó sinh ra một skill riêng (ví dụ `/verify-stock`) trong đó từng bước nguyên tử của mô hình ánh xạ trực tiếp tới các hàm và đường dẫn file thật, đồng thời ghi lại giới hạn xác minh, các giả định và `sync commit` tại thời điểm mô hình khớp với code.
3. **Cố tình làm hỏng code để chứng minh bài kiểm tra bắt được bug.** Trước khi bàn giao, agent chạy skill mới một lần, tạm thời làm sai một dòng code cục bộ (như xóa bỏ lock hoặc đảo thứ tự trừ tồn kho), xác nhận bài kiểm tra phát hiện ra lỗi rồi hoàn tác chỉnh sửa thử nghiệm đó. Nếu code hiện tại vốn đã vi phạm bất biến, nó sẽ xuất từng bước phản ví dụ bằng thuật ngữ của code mà không làm yếu đi quy tắc hay tự ý sửa code sản phẩm.

## Kịch bản 2: Giữ mô hình đồng bộ sau khi refactor (`/maintain-formal-verification-skill`)

Rủi ro lớn nhất trong xác minh hình thức không phải là một lần chạy báo đỏ, mà là một mô hình lỗi thời vẫn âm thầm báo xanh sau khi code nghiệp vụ đã thay đổi. Sau các đợt merge lớn hoặc refactor trong phần code lõi có trạng thái, hãy chạy `/maintain-formal-verification-skill` để căn chỉnh lại xác minh cho khớp với code hiện tại.

```text
/maintain-formal-verification-skill Chúng tôi vừa merge PR refactor cho luồng đóng đơn hàng hết hạn. Hãy kiểm tra xem xác minh hình thức của tồn kho và đơn hàng có còn khớp với code hiện tại không, đồng thời phân biệt rõ giữa mô hình bị lỗi thời và bug mới phát sinh.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Tôn trọng ranh giới, chạy trước rồi mới đối chiếu diff.** Agent chỉ chỉnh sửa mô hình, script hỗ trợ và chính skill xác minh, không bao giờ sửa code sản phẩm. Nó chạy các bài kiểm tra hiện có nguyên trạng, sau đó rà soát mọi thay đổi mã nguồn kể từ `sync commit` trở đi, bao gồm các hàm bị đổi tên, tách nhỏ và các đường ghi mới vào cùng trạng thái.
2. **Cập nhật mô hình và xác minh lại bằng chèn lỗi giả lập.** Sau khi đồng bộ mô hình theo code mới và chạy đạt, agent lại chèn tạm một lỗi giả lập để xác nhận bài kiểm tra đã cập nhật vẫn bắt được hồi quy.
3. **Trả về một trong bốn kết luận rõ ràng.** Mỗi bài kiểm tra trả về `in sync` (vẫn khớp), `updated` (đã đồng bộ với code mới và xác minh lại), `bug` (mô hình khớp code hiện tại nhưng code phá vỡ bất biến, kèm các bước phản ví dụ và commit gây lỗi) hoặc `blocked` (nêu chính xác điểm chặn). Các cập nhật về xác minh được tách thành một thay đổi riêng.

## Kịch bản 3: Biến mô hình TLA+ thành statechart dễ đọc theo ngôn ngữ nghiệp vụ (`/statechart`)

Các phản ví dụ dạng text thuần thuyết phục được kỹ sư, nhưng PM và designer cần nhìn thấy hành vi hệ thống bằng ngôn ngữ quen thuộc của họ. `/statechart` chạy `TLC` trong một thư mục tạm bên ngoài repo (tự động cài đặt `TLC` và Java qua `mise` ở lần chạy đầu tiên), dịch các trường nội bộ qua module `--view` sang ngôn ngữ nghiệp vụ tự nhiên và xuất ra statechart Mermaid có phân màu.

```text
/statechart Tạo statechart cho mô hình TLA+ duyệt hoàn tiền và chi trả. Thay tên biến bằng thuật ngữ nghiệp vụ thông thường, hiển thị phần duyệt và chi trả dưới dạng hai vùng song song, làm nổi bật đường đi ngắn nhất vi phạm quy tắc "đơn hàng đã hoàn tiền không thể bị chi trả lại", rồi phát lại trên code thật.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Chọn đúng dạng biểu đồ và giữ độ dễ đọc.** Module view tự động chọn biểu đồ phẳng, biểu đồ lồng cha-con hoặc biểu đồ các vùng song song dựa trên `state()`, gộp các trạng thái trung gian và kết quả tương đương để giữ số mũi tên ở mức khoảng 20 trở xuống. Khi vượt quá 500 trạng thái và có quy tắc bị phá vỡ, nó chỉ vẽ đường vi phạm ngắn nhất để biểu đồ vẫn dễ theo dõi.
2. **Làm nổi bật rõ ràng các nút bị lỗi.** Các nút gắn nhãn `breaks` vi phạm quy tắc ở mọi trạng thái mô hình bên dưới, `mayBreak` nghĩa là chỉ một số trạng thái bên dưới bị lỗi, còn `bugPath` lần theo đường ngắn nhất dẫn tới lỗi. Tránh gộp trạng thái bình thường và trạng thái lỗi chung một nhãn để `breaks` không bị hạ cấp thành `mayBreak`.
3. **Phát lại phản ví dụ trên code thật.** Với mỗi đường dẫn bug được đánh dấu, agent phát lại từng bước trong bài test hoặc môi trường local. Nếu code thật không thể đi tới đường đó, nó coi mô hình đang sai trước tiên và ghi chú lại mọi chi tiết ngoại vi mà mô hình đã bỏ sót.

## Kịch bản 4: Trực quan hóa trực tiếp các chứng minh Lean 4 (`v0.15.50`)

Từ phiên bản `v0.15.50`, `/statechart` tích hợp khả năng biên dịch chứng minh Lean 4 trực tiếp cho các file `.lean` gắn với Lean `v4.34.1` hoặc các file `.lean` độc lập, nhờ đó bạn không phải viết tay lại các chứng minh sang TLA+.

```text
/statechart Phân tích định lý refund_preserves_balance trong refund_proof.lean. Chuyển đồ thị phụ thuộc bổ đề và cây chứng minh thành biểu đồ dễ hiểu bằng ngôn ngữ thông thường, đồng thời kiểm tra xem có sorry, native code chưa kiểm chứng hay custom axiom nào không.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Build cô lập và ưu tiên đồ thị bổ đề dễ hiểu.** Với các Lake package, agent sao chép package sang một thư mục tạm bên ngoài bản checkout của bạn trước khi chạy để `.lake/` không bao giờ làm bẩn repo. Một lần chạy sẽ sinh ra `lemmas.mmd` (đồ thị phụ thuộc bổ đề hiển thị đầu tiên, với các nét đậm lần theo các nhánh chưa chứng minh xong), cây chứng minh chi tiết tùy chọn `proof.mmd` (ẩn các tactic thô trừ khi truyền `--tactics`), và báo cáo kiểm toán đầy đủ trong `report.md`.
2. **Quy tắc tính đúng đắn do trình biên dịch cưỡng chế.** Một module `--view` có thể dịch tên hoặc ẩn các bổ đề phụ trợ đã sạch, nhưng trình biên dịch cấm ẩn định lý mục tiêu, mọi nút có `sorry` hoặc bước đang lỗi, native code chưa kiểm chứng (như `native_decide`), hay bất kỳ custom axiom nào, và không bao giờ cho phép view biến một nhánh chưa được chứng minh thành màu xanh.

Để xem đầy đủ chữ ký export của `--view`, quy tắc ẩn mũi tên khi vượt quá 20 chuyển trạng thái, giới hạn render Pele SVG cùng giao diện dark mode và bảng mã thoát đầy đủ của Lean 4, hãy xem [Tham khảo chuyên sâu, thiết lập đa nền tảng và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md).

## Sai lầm thường gặp và cách chỉnh nhanh

| Những gì bạn thấy | Chuyện gì đã sai | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Agent tuyên bố code không còn bug concurrency sau khi mô hình chạy đạt | Xác minh hình thức chỉ đúng trong phạm vi giới hạn và giả định đã nêu, không bao trùm toàn bộ hệ thống | `Hãy liệt kê các giới hạn, giả định và những nhánh code chưa được bao phủ của lần xác minh này.` |
| Sau khi xuất hiện phản ví dụ, agent đề xuất nới lỏng bất biến hoặc lọc bỏ bớt trường hợp | Làm yếu quy tắc sẽ che giấu lỗi thật thay vì phơi bày nó | `Không được làm yếu bất biến hay sửa code nghiệp vụ. Hãy liệt kê đầy đủ các bước phản ví dụ bằng thuật ngữ của code.` |
| Sau khi logic có trạng thái được refactor, xác minh cũ vẫn chạy qua ngay lập tức | Mô hình đã lệch khỏi code hiện tại và bỏ sót các đường ghi mới | `Hãy chạy /maintain-formal-verification-skill để kiểm toán mọi thay đổi kể từ sync commit gần nhất và chạy lại bước chèn lỗi giả lập.` |
| Nhiều actor cùng ghi vào một file trạng thái và agent nhảy thẳng vào thiết kế lock phức tạp | Đã bỏ qua `separate-before-serializing-shared-state` trước khi kiểm tra xem có thể loại bỏ việc ghi chung không | `Trước tiên hãy kiểm tra xem mỗi actor có thể ghi vào file hoặc key riêng rồi gộp khi đọc hay không; chỉ thiết kế và xác minh lock nếu việc có một single writer dùng chung thực sự là bất biến bắt buộc.` |

## Đọc tiếp ở đâu

- Để thiết lập các bài chạy thực tế ứng dụng và kiểm tra bằng chứng cho các thay đổi hằng ngày trước, hãy quay lại [Xây dựng skill xác minh runtime lặp lại cho dự án của bạn](07-build-runtime-verification.md).
- Để song song hóa các tác vụ triển khai phức tạp và chạy review đối kháng đa model, hãy tiếp tục với [Phát triển song song và code review đa góc nhìn](09-parallel-work-and-code-review.md).
- Để xem chính xác chữ ký view của `/statechart`, tham số render Pele và mã thoát của Lean 4, hãy tra cứu [Tham khảo chuyên sâu, thiết lập đa nền tảng và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md).
