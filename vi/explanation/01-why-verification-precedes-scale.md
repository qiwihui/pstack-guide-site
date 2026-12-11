---
title: "Vì sao cần kiểm chứng trước khi mở rộng song song"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần I · Khởi đầu & Tư duy cốt lõi"
chapter: "04"
canonical_html: "https://pstack.qiwihui.com/vi/explanation/01-why-verification-precedes-scale.html"
markdown_url: "https://pstack.qiwihui.com/vi/explanation/01-why-verification-precedes-scale.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Vì sao cần kiểm chứng trước khi mở rộng song song

Khi mới tiếp cận các công cụ AI viết code, nhiều người thường có chung một trực giác: nếu một agent viết code nhanh, chạy song song năm hay mười agent sẽ nhân tốc độ bàn giao lên gấp bội. Khi thiếu cổng kiểm chứng, việc thêm agent song song lại cho kết quả ngược lại. Số dòng code thay đổi tăng vọt, kéo theo khối lượng việc thủ công để review từng dòng, truy tìm bug ẩn và dọn dẹp các đoạn viết lại bị lỗi.

Lượng việc sửa tay tồn đọng này chính là **nợ review (review debt)**. `pstack` chọn cách tiếp cận tiết chế: thông lượng cao mà không có đảm bảo chất lượng chỉ là lãng phí. Muốn đi nhanh, trước tiên phải làm cho vòng lặp kiểm chứng của một agent đơn lẻ thật vững. Khi một agent có thể tự mình bàn giao kết quả kiểm chứng được một cách ổn định, việc mở rộng song song mới thực sự nhân tốc độ bàn giao.

## Chạy song song mở rộng tốc độ bàn giao hay nợ review?

Giả sử nhóm của bạn cần cập nhật 30 endpoint backend để tất cả đều xác thực header auth bằng một hàm parser mới. Nếu bạn khởi chạy song song năm agent thông thường, mỗi agent chỉ đọc lướt vài dòng ngữ cảnh, tự ý sửa rồi báo cáo lại: "Xong, build đã pass." Nhìn bề ngoài, bạn sửa được 30 file trong năm phút. Trên thực tế, thứ bạn nhận về là năm bản đoán mò không đồng nhất: có bản bỏ sót nhánh token hết hạn, có bản thêm kiểm tra null dư thừa làm che giấu lỗi, và có bản chưa từng gửi một request thật nào.

Một tác vụ đáng lẽ chỉ mất 30 phút nhanh chóng biến thành hai giờ review code và debug trên môi trường production. `pstack` chặn đứng kiểu lỗi này bằng hai quy tắc. Thứ nhất, mọi tác vụ không tầm thường đều bắt đầu trong `/poteto-mode`, chế độ này khớp với một Playbook để khóa chặt các bước tái hiện, kiểm chứng và dọn dẹp. Thứ hai, khi chia nhỏ công việc cho các subagent song song, bạn dùng `poteto-agent` tích hợp sẵn thay vì một subagent chung chung. Trước khi sửa bất kỳ thứ gì, `poteto-agent` đọc toàn bộ `/poteto-mode` cùng danh mục 24 nguyên tắc kỹ thuật, nhờ đó mọi subagent đều giữ cùng một chuẩn nghiệm thu khi chạy `/swarm` (chia khối lượng việc lớn thành các phần song song theo file hoặc module) hoặc `/arena` (chạy nhiều phương án độc lập trên cùng một đề bài rồi hợp nhất phần tốt nhất; xem [Làm việc song song và code review đối kháng](../how-to/09-parallel-work-and-code-review.md)).

## Thay niềm tin vào model bằng bằng chứng tái hiện được

Lớp phòng thủ đầu tiên để ngăn agent làm ẩu là `prove-it-works` (chứng minh code chạy đúng bằng đầu ra thực thi thực tế). Một cái bẫy phổ biến trong phát triển phần mềm là tin vào các **tín hiệu đại diện (proxy signals)**, tức những dấu hiệu gián tiếp cho thấy có thay đổi nhưng không chứng minh được tính năng hoạt động, chẳng hạn như:

- Dấu thời gian chỉnh sửa của file được cập nhật, tạo cảm giác file đã được sửa
- Terminal in ra "compile succeeded" hoặc "build passed"
- Chỉ các unit test cũ dựa trên mock (dữ liệu giả lập) chạy pass
- Agent kết luận "đã sửa và kiểm chứng" trong phần tóm tắt

Không dấu hiệu nào trong số đó được tính là bằng chứng. `prove-it-works` yêu cầu kiểm tra trực tiếp tạo tác thực tế. Nếu bạn sửa một endpoint API, hãy khởi động server, gửi request thật và kiểm tra response body. Nếu bạn sửa một trang giao diện, hãy mở UI lên và kiểm tra phần hiển thị. Để xem lại các chỉnh sửa, hãy kiểm tra `git diff`. Nếu một bước kiểm tra bị lỗi, hãy xem phương pháp test hoặc môi trường của bạn có khớp với thực tế không trước khi đổ lỗi cho bản thân hệ thống.

Hãy viết script cho mọi bước kiểm tra mà bình thường bạn phải tự nhìn bằng mắt. Dùng `/create-verification-skill` (tạo một skill kiểm chứng end-to-end có thể chạy lặp lại cho dự án của bạn; xem [Xây dựng skill kiểm chứng runtime](../how-to/07-build-runtime-verification.md)) để biến các bước kiểm tra endpoint hoặc UI thực tế thành script dùng lại được. Dù bạn chạy một agent hay nhiều agent song song, người review vẫn có thể chạy lại các script đó để so sánh trước và sau.

## Biến thao tác lặp lại thủ công thành đòn bẩy chạy lại được

Khi đã có tiêu chí kiểm chứng rõ ràng, lớp phòng thủ thứ hai là `build-the-lever` (xây dựng công cụ trước khi làm việc). Một "đòn bẩy" ở đây là script nhỏ nhất, bộ sinh code, hoặc **codemod** (script biến đổi mã nguồn viết lại cây cú pháp chính xác trên diện rộng) có thể tự động chạy hoặc kiểm chứng tác vụ.

Việc quyết định có nên dựng đòn bẩy hay không không phụ thuộc vào số lần bạn lặp lại thao tác sửa. Nó phụ thuộc vào việc tác vụ có đủ đơn giản để sửa ngay chỉ qua một cái nhìn hay không. Bất cứ khi nào thay đổi vượt quá một hai dòng hiển nhiên, hãy viết một công cụ nhỏ thay vì sửa tay hoặc thả hàng chục agent vào đoán mò. Thực hiện theo ba bước:

1. **Giải quyết thủ công một mẫu trước**: Chọn một file hoặc endpoint điển hình, cập nhật theo đúng luồng thực tế, chạy thử và nắm rõ các trường hợp biên.
2. **Viết công cụ nhỏ nhất có tính lũy đẳng và kiểm tra lại**: Chuyển các bước đó thành một script tối giản (không dựng framework cồng kềnh), đảm bảo nó có tính **lũy đẳng (idempotent)** (chạy nhiều lần vẫn cho cùng một kết quả chính xác), rồi chạy lại trên mẫu đầu tiên để chứng minh nó hoạt động.
3. **Chỉ chạy song song phần công cụ không xử lý được**: Khi vẫn cần nhiều subagent xử lý từng phần việc riêng lẻ, hãy ghi chính xác các bước, hợp đồng nghiệm thu và ranh giới không được vượt qua vào một Skill chỉ đọc cho các subagent đó trước khi chạy song song.

Tuân theo nguyên tắc này sẽ để lại dấu vết rõ ràng trong diff của bạn: một script chạy lại được, một codemod, hoặc một file kiểm chứng. Công cụ tất định luôn đáng tin cậy hơn việc ném thêm agent song song vào giải quyết vấn đề.

## Mã hóa bài học lặp lại thành hàng rào cấu trúc

Ngay cả khi kiểm chứng chặt chẽ cho từng tác vụ, quá trình phối hợp dài hạn vẫn vấp phải một trở ngại lặp đi lặp lại: lỗi bạn đã nhắc AI tuần trước lại tái diễn trong một phiên mới hoặc khi chạy song song. Nhiều nhóm phản ứng bằng cách viết prompt ngày càng dài, cho đến khi tràn context window và agent vẫn bỏ sót quy tắc như thường.

`encode-lessons-in-structure` đòi hỏi một cách phản ứng khác. Đến lần thứ hai bạn phải lặp lại cùng một quy tắc trong prompt, hoặc sửa cùng một loại lỗi, hãy ngừng viết thêm văn xuôi. Chuyển quy tắc đó thành **hàng rào cấu trúc (structural guardrail)**, chẳng hạn như quy tắc lint, ràng buộc kiểu dữ liệu, thẻ metadata, assertion khi runtime hoặc script kiểm chứng. Sau khi gom được vài lần sửa sai, bạn cũng có thể dùng `/correct` (chuyển các lần sửa lặp lại thành quy tắc của repo hoặc bước kiểm tra tự động; xem [Chuẩn mực nhóm và custom skill](../how-to/13-team-standards-and-custom-skills.md)) để khóa chặt các bài học đó vào hệ thống.

Chỉ giữ lại quy tắc dạng văn bản (kèm ví dụ sai) cho những phán đoán cần ngữ cảnh mà máy móc không thể tự quyết định. Bất cứ khi nào một công cụ hoặc hệ thống kiểu có thể cưỡng chế một ràng buộc, hãy thay lời nhắc bằng cấu trúc.

## Ba lớp phòng thủ hỗ trợ chạy song song tin cậy như thế nào

| Nguyên tắc | Lỗi phổ biến được chặn | Tạo tác để lại | Giá trị khi chạy song song |
| --- | --- | --- | --- |
| `prove-it-works` | Đánh tráo "build thành công" và tóm tắt bằng lời thành code chạy đúng | Đầu ra thực thi thực tế hoặc script kiểm chứng chạy lại được | Mỗi branch tự chứng minh độc lập mà không đẩy việc debug sang cho người |
| `build-the-lever` | Để nhiều agent sửa hàng loạt bằng sức trâu thành các bản triển khai lệch nhau | Script tối giản có tính lũy đẳng, codemod hoặc Skill chỉ đọc | Biến việc đoán mò đồng thời thành thực thi hàng loạt có tính tất định |
| `encode-lessons-in-structure` | Dựa vào prompt ngày càng dài khiến agent quên trong các phiên bận rộn | Quy tắc lint, ràng buộc kiểu dữ liệu và kiểm tra runtime | Khi quy mô song song tăng lên, máy móc tự động cưỡng chế quy tắc |

Khi ba lớp phòng thủ này được tích hợp sẵn vào `/poteto-mode`, việc thực thi song song không còn là canh bạc. Bạn có thể chạy `/swarm` để chia các đợt refactor lớn thành nhiều mảnh, hoặc chạy `/interrogate` (cho các model khác nhau review đối kháng một diff và chỉ báo cáo những bug đã tái hiện được; xem [Làm việc song song và code review đối kháng](../how-to/09-parallel-work-and-code-review.md)) để bảo vệ chất lượng review. Hãy làm vòng lặp của một agent đơn lẻ thật vững trước, rồi quy mô song song sẽ trở thành hệ số nhân tốc độ thực sự.

## Bước tiếp theo

- Áp dụng tư duy kiểm chứng này vào bước đầu tiên của công việc kỹ thuật hằng ngày trong [Đọc hiểu code lạ và truy vết phạm vi ảnh hưởng](../how-to/02-understand-unfamiliar-code.md).
- Xây dựng các bước kiểm tra runtime dùng lại được ở cấp dự án trong [Xây dựng skill kiểm chứng runtime](../how-to/07-build-runtime-verification.md).
- Tìm hiểu cách `pstack` xử lý định tuyến, tải lười, phân công model và tự động hóa an toàn trong [Kiến trúc: định tuyến, vai trò model và tự động hóa an toàn](02-architecture-and-safe-automation.md).
