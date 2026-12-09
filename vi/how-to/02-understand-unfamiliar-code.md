---
title: "Hiểu codebase lạ, quyền sở hữu và lịch sử thiết kế"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần II · Phát triển hằng ngày & Xác minh"
chapter: "05"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/02-understand-unfamiliar-code.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/02-understand-unfamiliar-code.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Hiểu codebase lạ, quyền sở hữu và lịch sử thiết kế

Sửa code khi chưa hiểu rõ là cách nhanh nhất để đẩy regression ngầm lên production, điều này đúng với cả con người lẫn agent. Bản sửa của AI thường hỏng vì một trong hai lý do: agent hiểu sai mục tiêu của bạn, hoặc hành động khi thiếu ngữ cảnh. [Đặt prompt và điều hướng công việc](01-frame-prompts-and-steer.md) giải quyết vấn đề thứ nhất. Tài liệu này giải quyết vấn đề thứ hai bằng năm skill chỉ đọc để tìm hiểu codebase trong `pstack`.

## Chọn đúng skill cho câu hỏi của bạn

Trước khi sửa code lạ, hãy chọn điểm bắt đầu chỉ đọc phù hợp với câu hỏi của bạn:

| Lệnh | Khi nào nên dùng | Nguồn dữ liệu đọc | Kết quả trả về |
| --- | --- | --- | --- |
| `/how` | Cách một subsystem vận hành, layer hoặc package nào nên giữ logic mới | Mã nguồn hiện tại và chuỗi lời gọi hàm | Phân tích kiến trúc, luồng runtime và gợi ý đặt code ở cấp senior |
| `/why` | Lý do thiết kế, postmortem sự cố, các ngưỡng cấu hình cũ | Git commit, thảo luận trên PR và lịch sử thay đổi | Chuỗi quyết định có trích dẫn, tách rõ sự kiện, suy luận và khoảng trống thông tin |
| `/teach` | Muốn hiểu sâu một subsystem, PR hoặc lựa chọn của agent | Chạy song song `/how` và `/why` rồi tổng hợp lại | Phần giải thích mạch lạc bằng ngôn ngữ tự nhiên kèm sơ đồ tăng tiến |
| `/recall` | Bắt nhịp lại công việc gần đây, quyết định trước đó và bug đang mở | Lịch sử chat local gần đây, ticket chung và trạng thái repo hiện tại | Bản tóm tắt trạng thái gọn nhẹ, các luồng gắn thẻ và một bước tiếp theo cụ thể |
| `/reframe` | Giải mã các pattern legacy lạ trước khi nhờ AI sửa code | Mô tả của bạn và các file liên quan trong repository | 8 đến 12 thuật ngữ chuyên ngành, pattern từ lĩnh vực lân cận và bản viết lại prompt |

## Truy vết hành vi runtime và quyền sở hữu (`/how`)

Khi tiếp quản một module lạ hoặc thêm logic mới vào repo có sẵn, các lỗi phổ biến nhất là đặt code sai layer, viết trùng một helper đã tồn tại, hoặc bỏ sót bất biến ẩn trong chuỗi lời gọi hàm. Hãy hỏi `/how` đúng câu hỏi bạn đang vướng, dù là về luồng runtime hay vị trí đặt code và quyền sở hữu.

```text
/how Hệ thống khử trùng lặp thông báo gửi đi như thế nào? Có bị N+1 query khi tải danh sách subscriber không? Nếu tôi thêm bộ lọc quiet-hours theo từng người dùng, package và layer nào nên sở hữu logic này?
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent khởi tạo một subagent chỉ đọc duy nhất để khảo sát codebase mà không sửa bất kỳ file nào.
2. Phản hồi giải thích luồng gọi hàm lúc runtime, các cấu trúc dữ liệu chính và những hành vi khó đoán ở mức một kỹ sư senior đang onboard bạn, đồng thời chỉ rõ package và layer nào nên sở hữu logic mới cùng lý do.

## Truy vết lý do thiết kế, postmortem và các ngưỡng cũ (`/why`)

Mã nguồn chỉ cho thấy hệ thống đang chạy như thế nào hôm nay. Nó không nói cho bạn biết vì sao giới hạn retry đặt là 5, hay liệu một nhánh fallback kỳ quặc có xuất phát từ một sự cố production cũ hay không. Thay vì để agent đoán mò từ code hiện tại, hãy dùng `/why` để đọc lại lịch sử.

```text
/why Tại sao giới hạn retry của payment webhook lại đặt là 5? Con số đó xuất phát từ postmortem sự cố hay ước lượng cảm tính, và ràng buộc này hiện tại còn đúng không?
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent đọc các commit đã đưa đoạn code đó vào, các cuộc thảo luận trên PR, những lần chỉnh sửa sau đó và các tài liệu liên kết thay vì chỉ đoán từ mã nguồn.
2. Phản hồi trích dẫn đúng những gì tác giả thực sự viết, đánh dấu rõ phần nào là suy luận của chính nó và nêu rõ lịch sử không trả lời được điểm nào. Việc phát hiện ra chưa từng có ai ghi lại lý do cũng là một kết quả quan trọng.

`/why` và `/how` kết hợp với nhau rất gọn. Khi nghi ngờ đoạn code rối rắm đang che giấu ràng buộc lịch sử, hãy bảo agent chạy `/why` trước rồi mới chạy `/how` để bạn nắm được cả bối cảnh quá khứ lẫn luồng runtime hiện tại.

## Xây dựng hiểu biết thực chất qua giải thích trực quan (`/teach`)

Đôi khi một bản tóm tắt ngắn là chưa đủ. Bạn cần một mô hình tư duy vững trước khi thực hiện thay đổi rủi ro, hoặc muốn kiểm chứng xem một PR có xử lý đúng nguyên nhân gốc thay vì chỉ vá triệu chứng. Hãy chạy `/teach` và đặt yêu cầu theo hướng "thuyết phục tôi" để phần giải thích trở thành một lập luận có thể kiểm chứng.

```text
/teach Giải thích từng bước cách PR này thay đổi cơ chế retry job. Thuyết phục tôi rằng nó xử lý đúng nguyên nhân gốc thay vì chỉ che giấu triệu chứng.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent định vị trong phần code bị tác động, chạy song song `/how` và `/why` (hoặc chỉ chạy một lệnh nếu thay đổi nhỏ), rồi gộp các phát hiện thành lời giải thích dễ hiểu mà vẫn giữ nguyên các mức độ chắc chắn của `/why`.
2. Bất cứ khi nào có từ ba thành phần trở lên tương tác với nhau, nó dựng một chuỗi sơ đồ tăng tiến ngắn, mỗi bước thêm một mảnh ghép thay vì ném ra một biểu đồ khổng lồ ở cuối.

`/teach` cũng phát huy tác dụng với chính các quyết định của agent, chẳng hạn yêu cầu nó giải thích vì sao lại chọn cấu trúc dữ liệu này thay vì dùng queue và đã đánh đổi những gì. Bắt agent tự giảng giải lựa chọn của mình buộc nó phải quay lại mã nguồn để chứng minh từng nhận định bằng bằng chứng.

## Khôi phục ngữ cảnh trước khi sửa code (`/recall`)

Khi bạn hoặc cả nhóm đã làm trên một mảng nào đó vào tuần trước và hôm nay có bug mới hoặc đầu việc nối tiếp, việc mở một đoạn chat mới tinh sẽ khiến agent mù tịt về các quyết định cũ, các lần thử thất bại và các bản sửa từng bị revert. Hãy chạy `/recall` trước khi chạm vào code.

```text
/recall Tóm tắt giúp tôi phần việc export tuần trước, những gì đã hỏng hoặc bị revert, và các lỗi vẫn đang bắn ra trên prod, rồi đọc ticket mới này.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent khóa phạm vi tìm kiếm (mặc định là 7 ngày gần nhất trong workspace hiện tại), quét đồng thời các bản ghi chat local gần đây cùng với dữ liệu chung (issue, các bản sửa trước đó, hệ thống theo dõi lỗi), rồi kiểm chứng trực tiếp tình trạng branch và PR bằng `git` và `gh`.
2. Nó trả về bản tóm tắt bốn phần: phần tổng hợp tối đa 5 gạch đầu dòng, mỗi luồng công việc một dòng kèm thẻ trạng thái cố định (như `[merged #N]`, `[open PR #N]`, `[in flight <branch>]`, hoặc `[reverted #N]`), các vấn đề lặp lại cùng những lần thử bị revert, và một bước đi tiếp theo cụ thể.

Nếu bạn muốn nối lại một phiên chat hoặc một branch cụ thể đang làm dở thay vì gom ngữ cảnh từ nhiều luồng, hãy dùng playbook `session-pickup` bên trong `/poteto-mode` thay cho `/recall`.

## Gọi tên đúng pattern legacy lạ trước khi sửa (`/reframe`)

Khi đọc code cũ, bạn thường gặp những pattern lạ mà mình chỉ mô tả được theo cơ chế vận hành, chẳng hạn như ghi một dòng vào bảng trạng thái ngay trong business transaction rồi cho background worker poll bảng đó. Nhờ AI sửa pattern đó bằng ngôn ngữ thông thường rất dễ dẫn tới các bản vá chắp vá và dễ gãy. Hãy chạy `/reframe` trước để lấy đúng bộ thuật ngữ chuẩn của ngành.

```text
/reframe Mỗi lần order service cập nhật bảng order, nó lại chèn thêm một dòng vào pending_events trong cùng transaction, rồi một cron worker poll bảng đó để đẩy cập nhật xuống downstream. Pattern này gọi là gì, và cần tránh những bẫy nào khi sửa nó?
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Nếu mô tả của bạn có thể khớp với nhiều bài toán khác nhau, nó liệt kê các ứng viên và dấu hiệu phân biệt trước, sau đó giải thích 8 đến 12 thuật ngữ cốt lõi gắn trực tiếp với code của bạn (trong ví dụ này là transactional outbox pattern, at-least-once delivery và idempotent consumer) kèm tài liệu tham khảo đã kiểm chứng.
2. Nó mượn giải pháp từ 2 đến 3 lĩnh vực lân cận kèm ghi chú điểm giới hạn của từng phép so sánh, chỉ ra các điểm mù bạn chưa nhắc tới, và viết lại mô tả của bạn bằng thuật ngữ chuyên môn để prompt `/architect` hoặc `/poteto-mode` tiếp theo nhắm trúng cơ chế thật.

## Bước tiếp theo

- Khi đã hiểu code và sẵn sàng viết một prompt giao việc sắc nét, hãy chuyển sang [Đặt prompt và điều hướng công việc](01-frame-prompts-and-steer.md).
- Khi đã sẵn sàng thiết kế interface hoặc ranh giới mới trên nền module đó, hãy đọc [Chốt contract, kiến trúc và prototype trước khi code](03-design-contracts-and-prototypes.md).
- Nếu quá trình đọc code chỉ ra một lỗi đang tồn tại, hãy chuyển sang [Điều tra và sửa bug với `/poteto-mode`](04-investigate-and-fix-bugs.md).
- Nếu bạn đang review PR của đồng đội hoặc một luồng thảo luận dài, hãy xem [Review PR của người khác, phân loại thread và kiểm chứng cam kết tăng tốc](10-review-others-prs-and-threads.md).
