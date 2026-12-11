---
title: "Chạy tự động qua đêm, tạm dừng và bàn giao"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "15"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/12-overnight-and-handover.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/12-overnight-and-handover.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Chạy tự động qua đêm, tạm dừng và bàn giao

Khi để AI tự chạy hàng giờ liền, hai kiểu lỗi rất nhanh xuất hiện. Nếu không có điều kiện kết thúc khách quan, nó sẽ dừng sớm với một kết quả sơ sài. Hoặc nó để lại những phần sửa dang dở chưa commit, buộc session sau phải làm lại từ đầu.

`pstack` chia các lượt chạy dài thành những vòng lặp có thể xác minh, có thể ngắt giữa chừng và sẵn sàng bàn giao. Tài liệu này hướng dẫn cách chạy hàng đợi đơn tác vụ và đa PR an toàn qua đêm, thiết kế workflow tùy biến cho các đợt migration phức tạp, tạm dừng gọn gàng hoặc tiếp quản branch từ session khác, và nắm bắt nhanh tình hình khi bạn quay lại chỉ với bốn lệnh cụ thể.

## Chạy tự động một tác vụ qua đêm: `autonomous-run` và `/loop`

Khi muốn một agent tiếp tục lặp trên một mục tiêu duy nhất cho đến khi đạt, hãy nêu rõ một finish predicate có thể kiểm chứng (một bài test hoặc script khách quan trả về đạt hoặc trượt) trong `/poteto-mode` và yêu cầu nó không dừng lại. Cách này sẽ định tuyến vào Playbook `autonomous-run`.

```text
/poteto-mode Khắc phục lỗi crash hết bộ nhớ (out-of-memory) với file lớn tại endpoint import đơn hàng. Tiếp tục chạy cho đến khi hoàn tất và không dừng lại. Hoàn tất nghĩa là script stress test CSV 50k dòng chạy đạt 3 lần liên tiếp với mức bộ nhớ đỉnh dưới 256MB.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Khóa chặt finish predicate trước tiên**: Agent ghi lại điều kiện kết thúc có thể xác minh trước khi chỉnh sửa code. Khi gặp bế tắc, nó đổi hướng tiếp cận chứ không nới lỏng phép kiểm tra.
2. **Đánh thức theo lịch bằng `/loop`**: Nó dùng lệnh `/loop` tích hợp sẵn của môi trường host (không phải skill của `pstack`) làm bộ đếm giờ. Khi chờ CI hoặc merge, nó kết hợp một watcher subagent với heartbeat dự phòng dài hơn; các trường hợp khác sẽ khớp theo chu kỳ chạy lại test.
3. **Commit nhỏ và tách riêng các lỗi phụ**: Mỗi vòng chỉ áp dụng thay đổi nhỏ nhất có bằng chứng hỗ trợ, xác minh từng đơn vị một theo `sequence-verifiable-units`, commit phần tiến độ đạt được và revert các hướng đi cụt. Skill bị hỏng hoặc các bug nhỏ bên cạnh sẽ được tách thành PR riêng, và mỗi vòng ghi một dòng log qua `/show-me-your-work`. Nó chỉ dừng lại khi gặp hành động không thể hoàn tác, quyết định sản phẩm hoặc ngõ cụt thực sự.

## Ship song song theo lô: `autopilot-full` và `autopilot-stack`

Khi có một hàng đợi gồm nhiều PR để các agent thực thi song song, hãy chọn giữa hai chế độ dựa trên quyền auto-merge và quyền tạo PR stack:

- **`autopilot-full` (triển khai song song kèm auto-merge cho các mục được cấp quyền trong hàng đợi)**: Một coordinator phân công mỗi PR cho một owner phụ trách, mỗi branch tách trực tiếp từ trunk (không stack). Sau khi owner chạy `/deslop` và `/no-comments` rồi rebase lên trunk mới nhất, một nhóm xác minh `/swarm` độc lập không tham gia viết code sẽ chạy kiểm tra thực tế và audit. Coordinator kiểm tra định kỳ mỗi giờ qua `/loop 1h`, thay thế worker bị treo dựa trên tác động thực tế từ push hoặc log, báo cáo thay đổi qua `/ketchup` (hoặc giữ im lặng nếu không có gì thay đổi), và đóng băng toàn bộ sang chế độ read-only ngay khi bạn yêu cầu dừng. Các PR được cấp quyền trong hàng đợi sẽ tự động auto-merge khi các commit mới nhất trên trunk được xác nhận an toàn.
- **`autopilot-stack` (cho phép PR stack, tất cả dừng ở bước người dùng tự merge)**: Việc xác minh và polling bằng `/loop` tuân theo cùng quy tắc nhưng có hai điểm khác biệt. Thứ nhất, chế độ này không bao giờ auto-merge; mọi PR đã xác minh và xanh CI đều giữ nguyên ở commit đó chờ quyết định của bạn. Thứ hai, các PR phụ thuộc nhau có thể xếp stack; khi một PR bên dưới cập nhật, các PR phía trên tự động rebase và tái sử dụng bằng chứng xác minh trước đó nếu `git patch-id` của chúng không đổi.

## Workflow tùy biến khi không có Playbook nào khớp: `/figure-it-out`

Với các đợt migration xuyên nhiều module hoặc tác vụ lớn mà bạn dự định quay lại kiểm tra sau khi rời máy và không có Playbook chuẩn nào phù hợp, hãy chạy `/figure-it-out` để agent tự thiết kế workflow trước khi chạm vào code.

```text
/figure-it-out Chuyển đổi auth middleware từ session cũ sang stateless token mà không làm gián đoạn đăng nhập trên desktop hay mobile, đồng thời để lại lịch sử quyết định có thể kiểm tra.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Đóng khung phạm vi và sắp xếp theo rủi ro (Phase A và B)**: Agent ước lượng khối lượng công việc, viết finish predicate có thể kiểm chứng sai đúng, tách thành các đơn vị độc lập với rủi ro chưa rõ cao nhất làm trước, dựng harness và baseline trước khi sửa code, và chỉ chạy `/architect` tại các ngã rẽ không thể hoàn tác. Các lượt chạy nhiều giờ sẽ trình bày danh sách các phase trước khi bắt đầu.
2. **Vòng lặp bằng chứng và lịch sử kiểm toán (Phase C đến E)**: Mỗi đơn vị đối chiếu artifact thực tế với baseline để đưa ra kết luận `VERIFIED`, `NOT VERIFIED` hoặc `INCONCLUSIVE` (thiếu bằng chứng không bao giờ được tính là đạt), ghi nhận từng bước qua `/show-me-your-work`, và cuối cùng đóng gói các bài học lặp lại thành script hoặc bước kiểm tra tự động.

## Tạm dừng gọn gàng và tiếp quản branch: `pause-safely` và `session-pickup`

### Tạm dừng an toàn với `pause-safely`

Playbook này chỉ chạy khi bạn chủ động yêu cầu tạm dừng (nó không bao giờ tự kích hoạt khi bạn đã bảo agent tiếp tục chạy). Agent sẽ hoàn tất hoặc revert về một ranh giới atomic sạch sẽ, hủy các subagent lồng nhau, và không bao giờ tự ý mở PR hoặc push khi chưa được yêu cầu. Nó lưu các chỉnh sửa trong workspace thành một commit `wip:` rõ ràng (ghi chú ngay dòng đầu tiên nếu working tree đang lỗi) và ghi lại mục đích, tiến độ đã xác minh, các bước tiếp theo cùng những file trọng tâm vào một ghi chú bàn giao bên ngoài chat (ví dụ `/tmp/auth-migration-resume.md`), đồng thời dẫn link tới log `/show-me-your-work` hiện có thay vì sao chép lại.

### Tiếp tục một branch cũ với `session-pickup`

Khi bắt đầu một session mới hoặc bàn giao một branch đang làm dở, hãy tiếp tục trực tiếp bằng `session-pickup`:

```text
/poteto-mode Tiếp quản branch feat/token-migration theo ghi chú bàn giao /tmp/auth-migration-resume.md đúng theo session-pickup, và hoàn thành phần chuyển đổi còn lại.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Chỉ đọc lịch sử thuộc phạm vi workspace**: Nó chỉ kiểm tra thư mục `agent-transcripts/` của workspace hiện tại, link cloud session hoặc lịch sử branch đã push, đồng thời dùng subagent để nén các bản log dài.
2. **Tiếp nối đúng điểm tạm dừng**: Nó đối chiếu `git log` và `git diff` để tách biệt phần đã xong với phần còn lại, coi lịch sử quyết định trước đó là nguồn chuẩn thay vì làm lại những việc đã hoàn thành, nhưng vẫn xác minh lại các kết luận kế thừa trên artifact thực tế trước khi báo hoàn tất.

## Nắm bắt nhanh tình hình và kiểm tra lại quyết định khi quay lại

Sau một lượt chạy qua đêm hoặc khi quay lại một luồng cũ, hãy sao chép và chạy trực tiếp bốn lệnh dưới đây:

```text
/ketchup
```

```text
/ketchup-video
```

```text
/show-me-your-work Kiểm tra đối chiếu decisions.tsv với transcript của session này, sau đó chạy subagent review chéo giữa các model và xuất ra mục Attention.
```

```text
/recall Tóm tắt nhanh công việc tuần trước về xuất đơn hàng và hàng đợi thử lại (retry queue), xác minh trạng thái git và PR hiện tại, rồi đề xuất cho tôi một bước tiếp theo.
```

| Công cụ | Khi nào dùng | Kết quả chính và hành vi |
| --- | --- | --- |
| `/ketchup` | Quay lại sau khi rời máy để đưa ra quyết định | Bản tóm tắt read-only mọi việc diễn ra từ tin nhắn cuối của bạn, ưu tiên hình ảnh trực quan, phần văn bản thuần dưới 100 từ, kèm mọi mục đang chờ bạn xử lý với bằng chứng, rủi ro và đề xuất. |
| `/ketchup-video` | Các lô lớn dễ xem hơn đọc | Cùng khoảng thời gian như `/ketchup`, được render thành video slide ngang không tiếng có phụ đề (như `.mp4`) kèm danh sách hành động đang chờ bên dưới dưới dạng văn bản. |
| `/show-me-your-work` | Ghi log và kiểm tra lại quyết định chạy qua đêm | File `decisions.tsv` chỉ ghi nối thêm (timestamp, phase, decision, why, evidence pointer, result) nơi các sai sót được thay thế bằng dòng mới; tự kiểm tra đối chiếu với transcript và chạy review chéo giữa các model khác hãng cho mục `Attention`. |
| `/recall` | Dựng lại ngữ cảnh xuyên nhiều chat trước khi bắt đầu | Tìm song song các cuộc hội thoại gần đây trong workspace cùng với Git, issue và lịch sử lỗi, kiểm tra trạng thái thực tế hiện tại và trả về bản tóm tắt ngắn, các thread đã gắn thẻ cùng một bước tiếp theo. |

## Đọc tiếp

- Quay lại phần tạo PR, theo dõi CI và merge PR stack: [Ship PR, theo dõi CI và merge an toàn](./11-pr-shipping-and-babysit.md)
- Đóng gói bài học từ các lượt chạy qua đêm thành guardrail cho repository và skill cá nhân: [Tiêu chuẩn đội ngũ và custom skill](./13-team-standards-and-custom-skills.md)
- Hiểu vì sao bộ nhớ bền vững nằm trong codebase và bốn giai đoạn hướng tới tự động hóa an toàn: [Kiến trúc, adapter và tự động hóa an toàn](../explanation/02-architecture-and-safe-automation.md)
