---
title: "Chốt contract, kiến trúc và prototype trước khi viết code"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "06"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/03-design-contracts-and-prototypes.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/03-design-contracts-and-prototypes.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Chốt contract, kiến trúc và prototype trước khi viết code

Khi thiết kế một module mới hoặc một thay đổi xuyên biên giới giữa các thành phần, các nhóm thường rơi vào một trong hai cái bẫy: chấp nhận ngay cấu trúc đầu tiên mà agent nghĩ ra, hoặc mài giũa mãi một bản đề xuất thuần văn bản mà chưa hề chạm tới code chạy được.

`pstack` biến việc thiết kế thành các quyết định có code kiểm chứng theo một trình tự rõ ràng. Bắt đầu với file README hướng về caller để chốt contract, dùng `/architect` để định hình ranh giới module và cấu trúc dữ liệu, kiểm chứng các câu hỏi còn mở bằng những biến thể `prototype` dùng một lần trong thư mục tạm, kiểm tra áp lực trên code chạy được với `/interrogate`, rồi mới chia công việc thành kế hoạch triển khai có thể xác minh. Nếu yêu cầu ban đầu vẫn còn mơ hồ, hãy dùng `/in-your-own-words` và `/sharpen` từ [Định hình prompt và điều hướng công việc](01-frame-prompts-and-steer.md) trước khi bắt đầu các bước dưới đây.

Tài liệu này đi qua toàn bộ vòng lặp trước khi viết code thông qua ví dụ `webhook-guard`, một package nội bộ dùng chung để xác thực chữ ký webhook và khử trùng lặp có tính idempotent.

## Viết README cho caller trước để chốt contract

Khi xây dựng một thư viện cho đồng đội hoặc các service khác, hãy khoan tạo thư mục mã nguồn. Áp dụng nguyên lý `experience-first` (xem đồng nghiệp gọi package của bạn như người dùng cuối, và ưu tiên ít interface được trau chuốt hơn là nhiều tùy chọn sơ sài) bằng cách viết trước một file README hoặc hướng dẫn lấy caller làm trung tâm. Nếu package này thay thế một pattern cũ, hãy kết hợp với `/teach` để giải thích vì sao API mới tốt hơn. Khi cấu trúc tài liệu quan trọng, hãy thêm `/technical-writing` để bài hướng dẫn gọn gàng và không bị lan man sang các ghi chú bối cảnh dàn trải.

```text
/poteto-mode Chúng ta muốn tách một package dùng chung tên là webhook-guard cho các service nội bộ để xác thực chữ ký request và khử trùng lặp khi retry. Trước tiên, hãy viết một bài hướng dẫn README hướng về caller tuân theo /technical-writing làm contract mục tiêu, bao gồm cài đặt, thiết lập, cách dùng middleware xác thực và quy ước lỗi. Sau đó dùng /teach để giải thích vì sao cách này tốt hơn việc tự viết logic xác thực ở từng service. Chưa viết code cài đặt vội.
```

**Điều bạn sẽ thấy tiếp theo**:

1. Agent giữ nguyên các thư mục mã nguồn nghiệp vụ và chỉ tạo ra file README hướng về caller.
2. Tài liệu này định nghĩa chính xác các câu lệnh import, tùy chọn cấu hình, mã lỗi và các đoạn code sử dụng tối giản, đóng vai trò mục tiêu duy nhất cho mọi bước thiết kế kiến trúc, dựng prototype và kiểm tra xác minh về sau.

Khi bản nháp contract đã có, nếu các trường hợp biên như biến đổi raw body, cửa sổ replay hoặc xoay vòng khóa vẫn còn chưa đủ rõ ràng, hãy chạy nhanh một lượt `/in-your-own-words` và `/sharpen` từ [Định hình prompt và điều hướng công việc](01-frame-prompts-and-steer.md) trước khi đi tiếp.

## Định hình interface và quyền sở hữu trạng thái với `/architect`

Bất cứ khi nào một thay đổi đi qua nhiều file hoặc module, hãy chạy `/architect` trước khi viết code production. Lệnh này đưa hai nguyên lý thiết kế cốt lõi vào thực tế: `model-the-domain` mã hóa các quy tắc thành cấu trúc có kiểu dữ liệu, state machine hoặc registry để các trạng thái không hợp lệ không thể được biểu diễn, thay vì rải rác các biến boolean và chuỗi `if/else`; `redesign-from-first-principles` tích hợp yêu cầu mới một cách gọn gàng thay vì vá thêm cờ vào một interface đã cũ, bằng cách đặt câu hỏi bạn sẽ xây dựng gì nếu làm lại từ đầu rồi chuyển đổi dần từng bước.

```text
/architect Dựa trên contract README của webhook-guard ở trên, hãy thiết kế ranh giới module nội bộ và cấu trúc dữ liệu cho phần kiểm tra chữ ký và trạng thái idempotency. Lần theo các service hiện có sẽ áp dụng package này, đề xuất hai phương án thiết kế interface và quyền sở hữu cạnh tranh nhau kèm phân tích đánh đổi, và chưa viết code production vội.
```

**Điều bạn sẽ thấy tiếp theo**:

1. Agent lần theo mọi service, chuỗi middleware và dependency lưu trữ sẽ tích hợp package.
2. Nó trình bày các kiểu dữ liệu, chữ ký hàm và trách nhiệm module cho hai phương án ứng viên, chọn phương án mà mỗi phần trạng thái có một chủ sở hữu duy nhất, mỗi tác vụ có một luồng xử lý rõ ràng và caller cần biết ít nhất. Với các thiết kế lớn hoặc còn tranh cãi, nó tự động leo thang sang `/arena` để so sánh nhiều đề xuất và tổng hợp những phần mạnh nhất qua đánh giá chéo.

## Khám phá các phương án bằng prototype dùng một lần (`prototype`)

Khi bạn đối mặt với một tương tác UI mới, thứ tự hook của framework hoặc lựa chọn thuật toán chưa có tiền lệ trong codebase, hãy áp dụng `exhaust-the-design-space`: ngừng tranh luận trên văn bản và chạy Playbook `prototype` trong một thư mục tạm để dựng song song 2 đến 3 biến thể nhẹ có thể chuyển đổi qua lại. Đây là giai đoạn duy nhất bạn bỏ qua các tiêu chuẩn sạch đẹp của code và cổng kiểm thử. Mục tiêu là chốt các câu hỏi thiết kế bằng bằng chứng thực nghiệm với chi phí tối thiểu, bỏ prototype đi, rồi xây dựng tính năng thật một cách gọn gàng sau đó.

```text
/poteto-mode Dựng một prototype dùng một lần cho việc tích hợp webhook-guard trong một thư mục tạm để so sánh hai phương án Express: một middleware đọc raw-body ở cấp route so với một body parser tùy chỉnh toàn cục. Đo lường hành vi xác thực chữ ký và các trường hợp biên của cửa sổ replay cho cả hai, trình bày kết quả quan sát được và đề xuất một phương án. Không chạm vào các file mã nguồn của dự án.
```

**Điều bạn sẽ thấy tiếp theo**:

1. Agent xây dựng các biến thể nhẹ có thể chuyển đổi qua lại bên trong một thư mục tạm riêng biệt, không có bộ khung production hay các tầng trừu tượng.
2. Nó chạy thử trực tiếp từng biến thể (chụp ảnh màn hình với các phương án UI, hoặc gửi request thật cùng các trường hợp biên với các phương án backend), so sánh đánh đổi dựa trên dữ liệu quan sát được, báo cáo đường dẫn thư mục tạm và nêu rõ ràng rằng prototype này dùng để bỏ đi và không được phép đưa lên production.

## Kiểm tra áp lực với `/interrogate` và chốt kế hoạch

Đừng bao giờ dùng `/interrogate` cho một tài liệu thiết kế thuần văn bản. Quy tắc của nó là chỉ những lỗi được chứng minh bằng kết quả chạy thất bại trên code thật mới được giữ lại. Không có code chạy được, các bên phản biện không thể xác minh phát hiện và cuối cùng sẽ tự bịa ra các rủi ro giả định. Hãy chạy `/interrogate` ngay khi bạn đã có prototype chạy được hoặc diff trên branch:

```text
/interrogate Thực hiện rà soát hoài nghi đối với prototype và contract hiện tại của webhook-guard. Chỉ giữ lại các lỗi trường hợp biên có thể tái hiện bằng câu lệnh thực tế và thực sự phá vỡ contract README, bỏ qua các góp ý nhỏ nhặt về phong cách code hay đặt tên.
```

Khi contract, kiến trúc và các trường hợp biên đã hội tụ, hãy yêu cầu `/poteto-mode` chốt thiết kế cuối cùng thành một danh sách triển khai có thể thực thi được. Với công việc trải dài qua nhiều PR, nó sẽ tự động định tuyến sang Playbook `multi-phase-plan`:

```text
/poteto-mode Thiết kế đã được chốt. Hãy chia lộ trình triển khai webhook-guard thành các PR nhỏ, có thể xác minh độc lập. Mỗi bước phải ánh xạ tới một cách sử dụng cụ thể trong README và kèm theo một câu lệnh nghiệm thu chạy lúc runtime thực thi được, không chỉ ghi chung chung là "pass unit tests". Chưa bắt đầu viết code vội.
```

**Điều bạn sẽ thấy tiếp theo**:

1. `/interrogate` điều phối nhiều model đã cấu hình đóng vai bên phản biện tìm cách phá vỡ prototype, chia báo cáo thành `Findings` (chỉ gồm các lỗi đáng tin cậy, tái hiện được bằng câu lệnh và vi phạm chủ ý thiết kế) và `Dropped` (các phỏng đoán đã bị lọc kèm lý do, để bạn có thể kiểm tra và ghi đè nếu muốn).
2. Kế hoạch triển khai liệt kê thứ tự thực hiện, các phụ thuộc, file bị tác động và bước kiểm tra nghiệm thu lúc runtime mà không sửa code production quá sớm. Việc thực thi chỉ bắt đầu khi bạn yêu cầu agent tiến hành một cách rõ ràng.

## Các lỗi lệch hướng thường gặp và cách chỉnh nhanh

| Điều bạn thấy | Nguyên nhân sai lệch | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Agent bắt đầu viết file production trước khi README và ranh giới module ổn định | Bỏ qua bước chốt contract và kiến trúc, làm cứng cấu trúc nội bộ quá sớm | `Dừng viết code production. Hãy thống nhất contract README cho caller và so sánh hai phương án /architect trước.` |
| Agent chạy `/interrogate` trên đề xuất thuần văn bản trước khi dựng prototype | Chưa có code chạy được để kiểm chứng phản biện bằng câu lệnh | `Hãy dựng một prototype tối giản chạy được trong thư mục tạm trước, rồi chạy /interrogate trên kết quả chạy thực tế.` |
| Agent sao chép trực tiếp code tạm của `prototype` vào thư mục production | Trộn lẫn code dùng một lần để chọn hướng với tiêu chuẩn production | `Prototype đó chỉ để chọn hướng đi. Hãy giữ lại các kết luận và cài đặt lại sạch sẽ trong thư mục production theo Playbook feature.` |
| Các đầu việc được chia chỉ ghi "cài đặt module và pass unit test" | Tiêu chí nghiệm thu mơ hồ và tách rời khỏi contract README | `Hãy ánh xạ mọi đầu việc tới một kịch bản caller thực tế trong README và thêm một câu lệnh nghiệm thu runtime thực thi được.` |

## Đi tiếp tới đâu

- Để làm sắc nét một ý tưởng còn mơ hồ và bộc lộ các ràng buộc ẩn trước khi viết contract, hãy quay lại [Định hình prompt và điều hướng công việc](01-frame-prompts-and-steer.md).
- Khi thiết kế đã ổn định và bạn sẵn sàng cài đặt hoặc refactor sạch sẽ, hãy tiếp tục tới [Xây dựng tính năng và refactor an toàn với `/poteto-mode`](05-build-features-and-refactor.md).
- Để triển khai đồng thời các phương án cạnh tranh, chia lát công việc song song hoặc rà soát phản biện ở quy mô lớn hơn, hãy đọc [Công việc song song, cuộc đua giải pháp và rà soát phản biện](09-parallel-work-and-code-review.md).
