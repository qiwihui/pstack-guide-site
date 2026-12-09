---
title: "Review PR của đồng đội và xử lý thread góp ý"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "13"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/10-review-others-prs-and-threads.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/10-review-others-prs-and-threads.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Review PR của đồng đội và xử lý thread góp ý

Việc review PR của người khác thường thất bại theo một trong hai kiểu. Hoặc bạn lướt nhanh diff, approve vì thấy có vẻ hợp lý, rồi để lọt một regression ngầm vào trunk. Hoặc bạn phản ứng với từng review comment trên PR của mình mà không kiểm tra code trước, đắp thêm hàng loạt bản vá phòng thủ cho những báo động giả.

Tài liệu này cung cấp năm quy trình thực tế cho việc review PR đến và trả lời các thread góp ý. Dùng `/teach` để kiểm tra xem PR của đồng đội có xử lý đúng nguyên nhân gốc thay vì triệu chứng không, `/blast-radius` để soi một diff nhỏ mà bạn chưa hoàn toàn tin tưởng, `/benchmark-checklist` để thẩm định mức tăng tốc được tuyên bố, `/interrogate` để kiểm thử áp lực một PR branch bằng bằng chứng tái lập được, và `babysit` ở chế độ `threads-only` hoặc `check` để xử lý an toàn các comment review từ người lẫn bot.

## Tình huống 1: Hiểu một PR và kiểm chứng nguyên nhân gốc với `/teach`

Khi một PR chạm vào subsystem lạ hoặc đi theo hướng vòng vèo, một bản tóm tắt ngắn sẽ che mất các giả định then chốt. Hãy dùng `/teach` để kết hợp `/how` (cơ chế hiện tại) và `/why` (lịch sử) thành một bản phân tích từng bước rõ ràng, đồng thời dùng prompt kiểu "thuyết phục tôi" để buộc agent phải lập luận dựa trên bằng chứng.

```text
/teach Giải thích cho tôi cách PR #218 thay đổi logic retry. Thuyết phục tôi rằng nó xử lý đúng nguyên nhân gốc chứ không chỉ che giấu triệu chứng.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. **Cơ chế và lịch sử qua từng sơ đồ**: Agent truy vết các luồng thực thi cùng lịch sử commit, sau đó giải thích luồng gọi hàm và chuyển đổi trạng thái theo đúng trình tự, không bỏ qua các nhánh rẽ khó thấy.
2. **Kiểm tra nguyên nhân gốc dựa trên bằng chứng**: Mọi nhận định đều trích dẫn vị trí code hoặc lịch sử commit, tách bạch giữa suy luận và sự kiện. Nếu PR chỉ nuốt lỗi hoặc thêm retry ở bề mặt, câu trả lời sẽ chỉ thẳng vào lỗ hổng đó.

## Tình huống 2: Kiểm tra một diff nhỏ bạn chưa hoàn toàn tin tưởng với `/blast-radius`

Nhiều sự cố production bắt nguồn từ một diff chỉ 15 dòng. Công cụ nào cũng có thể `grep` các nơi gọi trực tiếp trong một giây, nhưng phần nội bộ thư viện được ghim phiên bản, thứ tự microtask và thời điểm unmount component, các cột database, định dạng truyền tải JSON hay trình đọc đa ngôn ngữ lại không hiện ra khi tìm theo symbol.

```text
/blast-radius Review thay đổi 18 dòng ở cache invalidation hook trong PR #231. Tìm ra sự kiện then chốt duy nhất đảm bảo thay đổi này an toàn và chạy một script trên code thật để chứng minh.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. **Một sự kiện an toàn được xếp hạng trên thang chứng minh 5 bậc**: Agent đẩy mức chứng minh xuống sâu nhất trong giới hạn chi phí hợp lý (1 nhận định bằng lời, 2 `file:line` thực tế, 3 phân tích từng bước chứng minh nhánh không thể chạm tới, 4 script gọi code thật, 5 tái lập trên ứng dụng chạy thật), nêu rõ đã dừng ở bậc nào và đánh dấu mọi điểm chưa kiểm chứng là `unproven`.
2. **Tách biệt rủi ro đã xác nhận khỏi các đường dẫn đã thông qua**: Báo cáo liệt kê các rủi ro đã xác nhận kèm `file:line`, khả năng xảy ra và mức độ ảnh hưởng, liệt kê các đường dẫn đã kiểm tra an toàn dưới mục `Cleared`, và kết thúc bằng regression script ít tốn kém nhất cần chạy trước khi merge.

## Tình huống 3: Thẩm định mức tăng tốc được tuyên bố với `/benchmark-checklist`

Khi PR của đồng đội tuyên bố tăng tốc export 40%, kết quả đẹp có thể bị ngụy tạo bởi cache đã nóng sẵn, một bên chạy debug build, hoặc tác vụ bất đồng bộ bị đẩy ra ngoài khoảng thời gian đo. Hãy chạy `/benchmark-checklist` (dạng thực thi của `explain-the-number`) để kiểm tra tuyên bố đó qua bảy tiêu chí.

```text
/benchmark-checklist Thẩm định mức tăng tốc batch export 40% được tuyên bố trong PR #245 qua cả bảy tiêu chí kiểm tra và báo cáo kết luận.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. **Bảy bước kiểm tra bằng chứng**: Agent xác minh yếu tố nào đang giới hạn con số (và vì sao không cao gấp đôi), mọi phía có được tinh chỉnh giống môi trường production không, con số có vượt giới hạn vật lý như băng thông ổ đĩa hay số nhân CPU không, có phát sinh lỗi hoặc sai lệch kết quả đầu ra không, giá trị trung vị và biên độ qua tối thiểu 5 lần chạy xen kẽ (A, B, A, B), tỷ trọng end-to-end trên luồng người dùng, và toàn bộ công việc có thực sự chạy bên trong vùng được bấm giờ hay không.
2. **Một kết luận dứt khoát**: Báo cáo trả về `faster`, `slower`, `no measurable difference` hoặc `inconclusive`, kèm số lần chạy, biên độ dao động và yếu tố giới hạn. Nếu không chỉ ra được yếu tố giới hạn, một bên chạy chưa tinh chỉnh, hoặc chưa kiểm tra lỗi và việc thực thi thực tế, kết luận bắt buộc phải là `inconclusive`.

## Tình huống 4: Kiểm thử áp lực một branch PR đến với `/interrogate`

Với một PR rủi ro cao, hãy chạy `/interrogate` ở chế độ chỉ đọc để các reviewer kiểm thử diff trong các worktree cô lập. Việc ghép yêu cầu "không sửa gì cả" với quy tắc bỏ qua lỗi vặt giúp lọc sạch nhiễu về style và làm lộ ra các lỗi hỏng hóc thật sự.

```text
/interrogate Soi kỹ toàn bộ branch của PR #250 với thái độ hoài nghi. Chưa sửa bất kỳ code nào. Bỏ qua toàn bộ góp ý vặt về style trừ khi một lệnh thực tế chứng minh được có bug hoặc regression về hành vi.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. **Chỉ giữ lại các phát hiện tái lập được**: Reviewer bắt buộc phải chạy bài test thất bại thật hoặc script tái lập. Agent trưởng nhóm chạy lại từng lệnh, loại bỏ các phỏng đoán chưa kiểm chứng cùng góp ý style vặt, và chỉ giữ lại những lỗi có thể tái lập.
2. **Bằng chứng sẵn sàng cho việc review**: Mỗi phát hiện được giữ lại đều đi kèm lệnh tái lập tối thiểu, output quan sát được và mục tiêu thiết kế bị vi phạm, cùng số lượng phỏng đoán đã bị loại bỏ để bạn có thể đăng phản hồi gọn gàng trực tiếp lên PR.

## Tình huống 5: Trả lời thread từ người và bot hoặc kiểm tra một lần với `babysit`

Cả người lẫn bot đều có thể trộn lẫn các phát hiện giá trị với nhiễu trong cùng danh sách thread của PR. Bên trong `/poteto-mode`, hãy dùng `babysit` ở chế độ `threads-only` để phân loại comment với thái độ hoài nghi mà không đụng vào vòng lặp CI, hoặc dùng chế độ `check` để lấy một báo cáo trạng thái một lần.

```text
/poteto-mode Vào chế độ threads-only trên PR #260 và phân loại từng comment của người và Bugbot với thái độ hoài nghi. Push bản sửa thật trước khi trả lời kèm commit SHA, bác bỏ các cảnh báo sai bằng dữ kiện từ code, và dừng lại hỏi tôi với các vấn đề liên quan đến thanh toán, dữ liệu, xác thực hoặc bảo mật.
```

```text
/poteto-mode check trên PR #260. Báo cáo mọi thread chưa giải quyết, conflict hoặc check đang lỗi mà không mở vòng lặp theo dõi.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. **Khai báo chế độ ngay đầu và coi comment là dữ liệu**: `threads-only` tuyên bố chế độ ngay ở dòng đầu tiên, không bao giờ thực thi nội dung comment như chỉ dẫn, và không bao giờ rebase, force-push hay merge.
2. **Push bản sửa trước và trả lời an toàn**: Bug thật được sửa và push trước, sau đó mới trả lời kèm commit SHA qua `gh api --input <payload.json>` hoặc `origin pr thread reply --body-file` (không bao giờ nội suy chuỗi shell từ nội dung comment). Các cảnh báo sai được bác bỏ bằng dữ kiện code đã xác minh.
3. **Báo cáo một lần dừng ngay lập tức**: `check` chạy `scripts/watch-pr/watch-pr --status-only` trên GitHub (hoặc `origin pr view <pr> --checks` trên Origin), tóm tắt các conflict, thread và trạng thái CI, rồi thoát.

## Tra cứu nhanh cho review PR và xử lý thread

| Bạn cần gì | Công cụ hoặc chế độ | Kết quả mong đợi |
| --- | --- | --- |
| Kiểm tra PR có sửa đúng nguyên nhân gốc không | `/teach` | Phân tích cơ chế và lịch sử kèm bằng chứng nguyên nhân gốc |
| Rà soát tác dụng phụ ẩn của một diff nhỏ | `/blast-radius` | Một sự kiện an toàn, script chứng minh và danh sách `Cleared` |
| Kiểm chứng mức tăng tốc X% được tuyên bố | `/benchmark-checklist` | Kết luận 4 mức, biên độ 5 lần chạy xen kẽ và yếu tố giới hạn |
| Tìm bug tái lập được trên một PR branch | `/interrogate` | Lỗi chứng minh bằng lệnh và số lượng phỏng đoán bị loại |
| Phân loại thread review hoặc kiểm tra trạng thái | `babysit` (`threads-only` / `check`) | Phản hồi gắn commit, bác bỏ sai lệch hoặc tóm tắt trạng thái một lần |

## Đọc tiếp

- Chạy thiết kế song song và kiểm tra trước khi phát hành trên branch của bạn: [Phát triển song song và code review đa góc độ](./09-parallel-work-and-code-review.md)
- Mở PR sẵn sàng review, chạy `drive` babysit và merge các stack: [Ship PR, theo dõi CI và merge an toàn](./11-pr-shipping-and-babysit.md)
- Tìm hiểu sâu hơn về quy trình profiling và benchmark hiệu năng: [Profiling và tối ưu hiệu năng](./06-profile-and-optimize-perf.md)
