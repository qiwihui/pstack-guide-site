---
title: "Ship PR, theo dõi CI và merge an toàn"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "14"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/11-pr-shipping-and-babysit.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/11-pr-shipping-and-babysit.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Ship PR, theo dõi CI và merge an toàn

Vượt qua các bài test ở local mới chỉ là một nửa chặng đường để đưa code lên production. Khi bạn để AI tự mở PR, theo dõi CI và merge vào nhánh chính (trunk), nó thường bỏ qua bước xác minh thực tế hoặc chạy `force-push` làm ghi đè lịch sử commit mỗi khi gặp conflict.

`/poteto-mode` chia quy trình đưa code lên production thành năm Playbook: mở PR (`opening-a-pr`), theo dõi CI (`babysit`), xác minh và merge chồng tầng (`shipping`), lập kế hoạch nhiều giai đoạn (`multi-phase-plan`) và dọn dẹp workspace (`worktree-cleanup`). Khi kết hợp cùng `/technical-writing` và `/unslop`, các commit message và mô tả PR luôn súc tích trong khi mỗi Playbook vẫn giữ nghiêm ranh giới quyền hạn riêng.

## Kịch bản 1: Mở PR sẵn sàng review (`opening-a-pr`)

Chuyển đổi branch ngay trong repository chính dễ làm lẫn lộn các file chưa commit với các thay đổi song song. Một `worktree` (thư mục làm việc checkout tách biệt trong Git) giúp cô lập thay đổi của bạn. Việc đặt nhánh đích của mỗi PR về nhánh của PR liền trước tạo nên một "PR stack".

```text
/poteto-mode Chia đợt refactoring này thành các commit nhỏ trong một worktree độc lập, dọn sạch diff và mở PR sẵn sàng review. Không đánh dấu là draft và chưa bắt đầu babysit vội.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Sắp xếp commit và dọn sạch diff**: Trong một `worktree` tách nhánh từ trunk, agent loại bỏ các thay đổi không liên quan, chia công việc thành các commit nhỏ dễ merge và chạy `/deslop` trên phần diff trước khi commit.
2. **Chuẩn hóa tiêu đề và giữ phần mô tả trong vòng 40 dòng**: Tiêu đề dùng định dạng `type(scope): subject` (nêu tên symbol thực tế khi thay đổi xoay quanh các symbol cụ thể). Phần mô tả giới hạn trong 40 dòng và giữ đúng thứ tự các mục có nội dung: `Why`, `What changed`, `Scope`, `Tradeoffs` (chỉ liệt kê các phương án bị loại bỏ mà reviewer có thể thắc mắc), `Blast Radius` và `Verification`.
3. **Mở ở trạng thái sẵn sàng review**: Agent tạo PR không ở trạng thái draft (`draft: false`, `gh pr create` không kèm `--draft`, hoặc `origin pr create --status open` trên Origin). Việc mở PR không tự động kích hoạt quá trình babysit.

## Kịch bản 2: Viết commit message, changelog và mô tả PR sắc nét với `/technical-writing` và `/unslop`

Commit message, changelog, RFC và mô tả PR cũng đều là viết tài liệu kỹ thuật. Dưới `/technical-writing`, commit message và mô tả PR tuân thủ mọi lớp quy chuẩn viết ngoại trừ Diátaxis (câu ngắn gọn trực diện, thể chủ động, nêu đúng tên symbol và đường dẫn thực tế, không dùng đại từ mơ hồ) và tự động đi qua `/unslop` để loại bỏ câu chữ rỗng kiểu AI, dấu gạch ngang dài và các tính từ chung chung.

Một phần mô tả PR tốt giống như bản tóm tắt nhanh để reviewer đọc xong trong dưới một phút. Đừng đổ nguyên log thô của `/swarm`, danh sách SHA dài hay cả bảng số liệu đầy đủ vào phần mô tả. Hãy đưa các artifact chi tiết vào một file hoặc một bình luận trên PR rồi gắn link từ phần mô tả kèm một kết quả chính.

```text
/technical-writing Soạn các commit message, mục changelog cho người dùng cuối và phần mô tả PR đọc hiểu trong dưới một phút từ diff hiện tại so với main. Gắn link tới các file log thô và dữ liệu benchmark thay vì dán nguyên bảng số liệu.
```

```text
/unslop Loại bỏ câu chữ rỗng kiểu AI, các dấu gạch ngang và từ bổ nghĩa sáo rỗng khỏi RFC và mô tả PR này nhưng vẫn giữ nguyên tên symbol thực tế và các con số đã xác minh.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Định dạng tóm tắt một phút**: Phần mô tả PR bám sát động lực thay đổi, phần sửa thực tế, phạm vi ảnh hưởng (blast radius) và kết quả xác minh, kèm link trỏ tới log thô và danh sách SHA.
2. **Diễn đạt trực diện, cụ thể**: Commit message và changelog nêu rõ điều gì đã thay đổi, phần nào bị ảnh hưởng và các symbol thực tế liên quan mà không dùng văn phong quảng cáo mơ hồ.

## Kịch bản 3: Theo dõi kiểm tra PR (`babysit` ở chế độ `drive`)

`babysit` yêu cầu agent khai báo chế độ ngay ở dòng đầu tiên: `drive` (đẩy PR tới trạng thái sẵn sàng merge), `threads-only` (chỉ xử lý các luồng review), hoặc `check` (chạy kiểm tra trạng thái một lượt rồi báo cáo). Nếu bạn chỉ muốn phản hồi bình luận hoặc kiểm tra trạng thái một lần, hãy xem [Review PR của đồng đội và xử lý luồng review từ người đánh giá](./10-review-others-prs-and-threads.md).

```text
/poteto-mode Vào chế độ drive để babysit PR #142. Xác nhận không có conflict, sau đó xử lý các bình luận của Bugbot và các bước CI đang fail. Không tự ý rebase hay merge.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Khớp đúng công cụ của nền tảng**: Trên GitHub, agent dùng `gh` cùng `scripts/watch-pr/watch-pr`. Trên các repository của Origin, agent dùng `origin pr view <pr> --checks` và `origin pr checks <pr> --watch`, không yêu cầu cài Graphite (`gt`).
2. **Xử lý conflict, thread và CI theo thứ tự**: Agent không bao giờ tự ý chạy `rebase`, đổi base branch hay chạy `force-push`. Khi gặp conflict hoặc base branch đã cũ, nó chỉ rõ branch nào cần rebase, nhắc bạn kiểm tra sai lệch (drift) từ các caller mới trên trunk rồi dừng lại. Với CI bị flaky, agent chạy lại tối đa một lần và chỉ sửa các lỗi do chính diff hiện tại gây ra.
3. **Phân loại bình luận cẩn thận và không tự bấm merge**: Nội dung bình luận được xem là dữ liệu đầu vào chứ không phải mệnh lệnh. Lỗi thật được sửa ở PR tầng thấp nhất sở hữu phần code đó, push lên và trả lời kèm commit SHA. Các cảnh báo sai (false positive) được phản biện bằng dẫn chứng thực tế trong code. Các vấn đề về thanh toán, dữ liệu, xác thực và bảo mật sẽ dừng lại chờ bạn quyết định. Quá trình babysit dừng ở trạng thái sẵn sàng merge và chờ chủ PR phê duyệt.

## Kịch bản 4: Xác minh độc lập và merge chồng tầng (`shipping`)

Với một PR stack, CI xanh hay phê duyệt từ bot chưa đủ chứng minh tính năng hoạt động đúng. `shipping` yêu cầu một agent xác minh độc lập không tham gia viết code phải trực tiếp thao tác trên từng thay đổi như một người dùng thật trước khi merge từ dưới lên trên.

```text
/poteto-mode Chạy xác minh độc lập trên PR stack hiện tại và merge vào trunk: khi từng PR nhận được PASS qua tương tác thực tế, hãy merge phần tiền tố đạt chuẩn từ dưới lên trên.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Xác minh độc lập ở góc độ người dùng**: Một agent xác minh độc lập thực hiện các thao tác thật trên từng PR và ghi nhận kết quả `PASS`, `PASS+NOTES`, hoặc `FAIL`.
2. **Chỉ merge phần tiền tố liên tiếp đạt chuẩn**: Agent quét từ PR chưa merge ở tầng thấp nhất đi lên và dừng ngay tại PR đầu tiên không có `PASS` hoặc `PASS+NOTES`, coi đó là điểm chặn trên. Các PR đã xác minh nằm phía trên điểm chặn phải chờ hoặc được chuyển trực tiếp sang nhánh trunk để xác minh lại.
3. **Kiểm tra dấu vết patch và merge từng PR một**: Sau khi một lần rebase chồng tầng viết lại các SHA, agent kiểm tra `git patch-id` để xác nhận bằng chứng kiểm thử trước đó còn hiệu lực hay không. Bằng chứng chỉ được giữ lại cho các chỉnh sửa test, tài liệu hoặc lint có artifact giống hệt nhau; các service không có build artifact phải được test lại. Agent merge PR thấp nhất bằng `origin pr merge <pr>` hoặc `gh pr merge <pr> --squash`, đọc lại trạng thái của trunk để xác nhận, đổi target của PR kế tiếp về `trunk` và push với `--force-with-lease`. Trên GitHub, `/loop` có thể theo dõi `scripts/watch-pr/watch-pr --queued-stack` cho đến khi nhận trạng thái `COMPLETE`.

## Kịch bản 5: Chia tác vụ lớn thành kế hoạch PR nhiều giai đoạn (`multi-phase-plan`)

Hãy lập kế hoạch trước cho các thay đổi liên module để chúng không phình thành những PR cả nghìn dòng. Bỏ qua bước lập kế hoạch khi thay đổi chỉ chạm vào một hoặc hai file với hướng xử lý hiển nhiên.

```text
/poteto-mode Viết một kế hoạch PR nhiều giai đoạn cho tính năng xuất đơn hàng theo khối bất đồng bộ, kèm đồ thị phụ thuộc và các cổng xác minh ba tầng. Chỉ bàn giao file kế hoạch và chưa viết code vội.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Đồ thị phụ thuộc kiểm chứng được**: Kế hoạch liệt kê số thứ tự PR theo đúng trình tự merge, các nhánh phụ thuộc song song hay nối tiếp, và danh sách file chạm tới ở từng PR. Các câu hỏi kỹ thuật còn mở được đưa sang prototype trước, chỉ giữ lại các lựa chọn về mặt sản phẩm để bạn quyết định.
2. **Cổng kiểm tra ba tầng cho từng PR**: Mỗi PR nêu rõ một mục tiêu, một kết quả quan sát được, cùng các yêu cầu về unit test, xác minh trực tiếp trên bề mặt thực tế (live surface) và benchmark hiệu năng kèm baseline từ trunk và ngưỡng fail. Những PR có thay đổi về tương tác người dùng được đánh dấu để người thật review trước khi merge, và agent dừng lại sau khi bàn giao đường dẫn file kế hoạch.

## Kịch bản 6: Dọn dẹp worktree cũ và giải phóng dung lượng đĩa (`worktree-cleanup`)

Playbook này xóa trạng thái cục bộ mà không có lớp bảo vệ của bước review PR, vì vậy mọi cổng kiểm tra đều bắt buộc.

```text
/poteto-mode Kiểm tra và dọn dẹp các worktree cũ đã được merge vào trunk và không còn session nào đang gắn kèm. Hiển thị báo cáo quét và danh sách cần xóa trước khi gỡ bỏ bất kỳ thứ gì.
```

**Những gì sẽ diễn ra tiếp theo**:

1. **Kiểm tra đối chiếu đầy đủ với các session đang chạy**: Agent ghi lại `df -h /`, chạy `scripts/worktree-audit.sh` để liệt kê mọi worktree, và đối chiếu chéo với các session đã ghim (pinned) và đang hoạt động của bạn để giữ an toàn cho các branch đang chạy.
2. **Bảo vệ thay đổi chưa commit và báo cáo dung lượng thu hồi**: Các worktree có thay đổi trên file đang track nhưng chưa commit (`wip:N`) sẽ hiển thị diff để bạn quyết định, còn các file chưa track (`scratch:N`) được liệt kê trước khi xóa. Các mục an toàn được gỡ bỏ bằng `git worktree remove --force` và `git worktree prune`, theo sau bởi báo cáo `df -h /` trước và sau khi dọn cùng lý do giữ lại cho mọi đường dẫn còn lưu.

## Các lỗi vượt ranh giới thường gặp và câu lệnh điều hướng

| Những gì bạn thấy | Chuyện gì đã sai | Phản hồi bằng tin nhắn này |
| --- | --- | --- |
| Agent bắt đầu babysit hoặc merge ngay sau khi vừa mở PR | Trộn lẫn ranh giới giữa mở PR, babysit và shipping | `Hãy dừng lại sau khi opening-a-pr hoàn tất. Không tự động bắt đầu babysit hay merge.` |
| Agent tự ý rebase và force-push thẳng khi gặp conflict | Đã vượt qua cổng xử lý conflict vốn cần con người quyết định | `Hãy dừng lại theo quy tắc của babysit, báo cáo branch cần rebase cùng các điểm conflict, và không force-push.` |
| Agent xóa worktree mà không kiểm tra các session đang chạy hay diff | Có nguy cơ làm mất công việc cục bộ chưa commit | `Hãy đối chiếu chéo các session đã ghim và đang hoạt động trước, đồng thời hiển thị diff của các thay đổi wip trước khi xóa bất kỳ thư mục nào.` |

## Đọc tiếp ở đâu

- Review PR của đồng đội, kiểm chứng số liệu benchmark hoặc xử lý riêng các luồng review: [Review PR của đồng đội và xử lý luồng review từ người đánh giá](./10-review-others-prs-and-threads.md)
- Chạy các vòng lặp tự động qua đêm hoặc hàng đợi PR và bắt nhịp nhanh vào sáng hôm sau: [Chạy tự động qua đêm, tạm dừng và bàn giao](./12-overnight-and-handover.md)
- Biến các phát hiện lặp lại khi review thành hàng rào bảo vệ trong repository và custom skill: [Tiêu chuẩn nhóm và custom skill](./13-team-standards-and-custom-skills.md)
