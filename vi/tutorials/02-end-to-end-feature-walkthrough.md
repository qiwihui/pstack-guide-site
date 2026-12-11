---
title: "Đi trọn một tính năng end-to-end từ ngữ cảnh đến khi merge PR"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần I · Khởi đầu & Tư duy cốt lõi"
chapter: "02"
canonical_html: "https://pstack.qiwihui.com/vi/tutorials/02-end-to-end-feature-walkthrough.html"
markdown_url: "https://pstack.qiwihui.com/vi/tutorials/02-end-to-end-feature-walkthrough.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Đi trọn một tính năng end-to-end từ ngữ cảnh đến khi merge PR

Sau khi hoàn thành tác vụ single-endpoint đầu tiên, bước tiếp theo là áp dụng `pstack` cho một tính năng thực tế xuyên suốt nhiều module. Sai lầm phổ biến nhất với các hạng mục lớn là yêu cầu AI viết code ngay lập tức. Khi ngữ cảnh chưa thống nhất và các điểm tương tác chưa được kiểm chứng, toàn bộ chỉnh sửa sẽ dồn vào một PR khổng lồ vừa khó review vừa dễ gãy.

Bài hướng dẫn này đi qua một ví dụ cụ thể từ lúc bắt đầu đến khi merge PR: thêm quy tắc tự động leo thang (escalation) và phân công lại cho các ticket hỗ trợ quá hạn chưa được xác nhận tiếp nhận. Bạn sẽ đi qua năm bước để thấy các pha của `pstack` nối với nhau ra sao từ đầu đến cuối, kèm liên kết tới các hướng dẫn chuyên sâu khi cần đào sâu tùy chọn.

## Bước 1: Đồng bộ ngữ cảnh, mã nguồn và các quyết định cũ

Trước khi đụng vào một tính năng liên module, hãy đồng bộ bốn dữ kiện với agent: những gì đã thảo luận trước đó, code hiện tại chạy ra sao, vì sao lại được xây theo cách đó, và agent có thực sự hiểu đúng mục tiêu của bạn hay không.

Bốn lệnh chỉ đọc đảm nhiệm từng việc riêng ở bước này: `/recall` tìm lại các cuộc hội thoại gần đây và ngữ cảnh còn sót; `/how` cử một subagent chỉ đọc để truy vết luồng chạy hiện tại cùng các kiểu dữ liệu chính; `/why` kiểm tra lịch sử commit và các luồng thảo luận PR, tách bạch sự thật với suy đoán; `/in-your-own-words` yêu cầu agent diễn đạt lại mục tiêu một cách mạch lạc.

```text
/recall cuộc thảo luận tuần trước về refactor định tuyến ticket, và kết hợp với yêu cầu mới này: chúng ta muốn thêm cơ chế tự động leo thang và phân công lại cho các ticket quá hạn chưa được xác nhận tiếp nhận. Trước tiên hãy dùng /how để giải thích state machine ticket và dispatch pipeline hiện tại. Sau đó dùng /why để kiểm tra vì sao hiện nay chỉ có phân công lại thủ công và liệu cơ chế tự kích hoạt có từng bị chặn có chủ đích hay không. Cuối cùng, dùng /in-your-own-words để diễn đạt lại mục tiêu theo cách bạn hiểu. Chưa viết code vội.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent tóm tắt các thảo luận gần đây, rồi truy vết từ điểm vào điều phối để chỉ ra luồng chạy hiện tại, các kiểu dữ liệu cốt lõi và ranh giới giữa các module.
2. Với các lựa chọn thiết kế trong quá khứ, agent trích dẫn commit thật hoặc luồng trao đổi trên PR. Khi không có lý do được ghi lại, agent nêu rõ "không có trong lịch sử" thay vì tự bịa câu chuyện.
3. Cuối cùng, agent diễn đạt lại mục tiêu và phạm vi trong vài câu. Hãy xác nhận bản tóm tắt khớp với ý định của bạn trước khi sang bước thiết kế.

Để xem quy trình sâu hơn về truy vết code lạ và phạm vi ảnh hưởng, xem [Hiểu code lạ và truy vết phạm vi ảnh hưởng](../how-to/02-understand-unfamiliar-code.md).

## Bước 2: Thăm dò bằng prototype dùng một lần và chốt giao diện

Đừng viết code production khi thiết kế vẫn còn bỏ ngỏ. Hãy dùng playbook `prototype` để dựng một **prototype dùng một lần** trong thư mục tạm (bỏ qua framework production, lớp trừu tượng và unit test; đặt các phương án cạnh tranh sau một công tắc chuyển đổi, thu thập ảnh chụp màn hình hoặc log để quyết định, rồi bỏ đi). Khi đã chọn được hướng, hãy gọi `/architect` để chốt cấu trúc dữ liệu và giao diện liên module.

```text
/poteto-mode Với cấu hình quy tắc leo thang quá hạn, chúng ta chưa chốt giữa bảng ngưỡng cố định và chính sách bậc thang nhiều tầng. Hãy dựng một prototype dùng một lần có thể chuyển đổi qua lại trong thư mục tạm, mô phỏng kết quả kích hoạt theo các mức độ ưu tiên của ticket, và gửi ảnh chụp màn hình để so sánh. Không sửa mã nguồn dự án. Sau khi chúng ta chọn một hướng, hãy dùng /architect để thiết kế mô hình dữ liệu chính thức và giao diện của scheduler.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent dựng hai biến thể có thể bật tắt trong một thư mục tạm cô lập, chạy với dữ liệu mẫu sát thực tế, và gửi ảnh chụp màn hình hoặc log kích hoạt kèm đánh dấu rõ prototype chỉ phục vụ ra quyết định và không thể merge.
2. Sau khi bạn chọn một phương án, `/architect` truy vết các phân hệ bị ảnh hưởng và đề xuất mô hình dữ liệu cùng giao diện scheduler gọn gàng.

Để tìm hiểu chi tiết về thiết kế README theo hợp đồng trước, đánh đổi của prototype và `/architect`, xem [Thiết kế hợp đồng và prototype trước](../how-to/03-design-contracts-and-prototypes.md).

## Bước 3: Chia nhỏ thành các chặng PR có thể kiểm chứng với `multi-phase-plan`

Khi thiết kế đã chốt và thay đổi chạm tới nhiều hơn hai hoặc ba tệp, hãy dùng playbook `multi-phase-plan` để chia nhỏ công việc trước khi code. Playbook này yêu cầu các câu hỏi kỹ thuật còn mở phải được giải quyết xong bằng prototype trước, và chỉ bàn giao tệp kế hoạch rồi dừng chờ bạn phê duyệt.

```text
/poteto-mode Hãy tách thiết kế leo thang ticket quá hạn đã xác nhận thành kế hoạch PR nhiều pha. Chia thành các đơn vị nhỏ, độc lập, có thể merge được, nêu rõ phụ thuộc và ba cổng kiểm chứng cho từng PR, rồi dừng chờ tôi xác nhận sau khi giao đường dẫn tệp kế hoạch.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Bản kế hoạch mở đầu bằng tổng quan thay đổi, số thứ tự PR theo trật tự merge, và đồ thị phụ thuộc chỉ rõ PR nào có thể tách nhánh song song, PR nào phụ thuộc vào PR trước đó, cùng phạm vi tệp được phép sửa của từng PR.
2. Mỗi PR có một mục riêng với một mục tiêu duy nhất, kết quả nhìn thấy được, và ba cổng kiểm chứng: unit test (`unit`), kiểm chứng trực tiếp trên UI hoặc CLI thật (`live`), và kiểm tra hiệu năng với đường cơ sở trên `main` cùng ngưỡng thất bại (`perf`). Hãy duyệt kế hoạch trước khi bắt đầu triển khai.

## Bước 4: Triển khai theo từng pha, dọn sạch và chạy review đối kháng

Sau khi duyệt, thực thi từng PR một bằng playbook `feature`. Agent điều phối chính giữ vững các giao diện và tiêu chí nghiệm thu, giao việc viết code cho các subagent, thu thập bằng chứng chạy thật và tổ chức thành các commit nhỏ. Chạy hai lượt kiểm tra trước khi commit:

- **Lọc nhiễu**: Dùng `/deslop` (từ plugin đồng hành `cursor-team-kit`; nếu chưa cài, hãy yêu cầu trực tiếp việc bỏ các lớp phòng vệ vô căn cứ và chỉnh sửa ngoài lề) cùng `/unslop` để siết gọn code và câu chữ, rồi chạy `/no-comments` để một reviewer độc lập gỡ bỏ các comment thừa và chuyển các ràng buộc thực sự thành kiểu dữ liệu hoặc test.
- **Review đối kháng**: Chạy `/interrogate` để các mô hình khác nhau chạy lệnh trực tiếp trên code thật nhằm tìm lỗi, chỉ giữ lại những khiếm khuyết có tái hiện chứng minh.

```text
/poteto-mode Thực thi PR-1 trong kế hoạch (mô hình quy tắc leo thang và scheduler lõi). Khi xong, kiểm chứng bằng lệnh scheduler thật, chạy /no-comments để làm sạch diff, và chạy /interrogate tập trung vào kích hoạt trùng lặp cùng các tình huống biên về đồng thời. Trả về các thay đổi và bằng chứng kiểm chứng.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. Agent bám sát phạm vi tệp và các cổng kiểm chứng của PR-1, đính kèm kết quả trước và sau từ các lệnh scheduler thật, và chuẩn bị các commit nhỏ.
2. `/no-comments` xóa bỏ các comment chỉ tường thuật lại code và đề xuất chuyển các cảnh báo kiểu "không được sửa" thành test hoặc kiểu dữ liệu.
3. `/interrogate` báo cáo các rủi ro có thật kèm tái hiện trực tiếp (cùng các cảnh báo giả đã loại bỏ), sẵn sàng để ưu tiên xử lý.

Để xem quy trình đầy đủ về review đa mô hình và thực thi song song, xem [Làm việc song song và code review đối kháng](../how-to/09-parallel-work-and-code-review.md).

## Bước 5: Mở PR, trông chừng CI và kiểm chứng trước khi merge

Khi các kiểm tra chạy thật ở máy cục bộ đã đạt, chuyển sang khâu bàn giao. `opening-a-pr` sắp xếp các commit trong một `worktree` cô lập (một thư mục làm việc Git riêng biệt), dọn sạch diff và mở một PR ở trạng thái sẵn sàng review. `babysit` xử lý lần lượt xung đột, các luồng review và CI cho đến khi sẵn sàng merge (không tự ý rebase, force-push hay bấm merge). Với một PR stack (mỗi PR tách nhánh từ PR ngay trước nó), `shipping` điều phối một agent kiểm chứng độc lập để test từng PR trên bề mặt chạy thật và merge lần lượt phần đạt chuẩn từ dưới lên.

```text
/poteto-mode Làm theo opening-a-pr trong một worktree cô lập để mở PR sẵn sàng review cho pha hiện tại, sau đó dùng babysit ở chế độ chủ động để xử lý các luồng review và CI cho tới khi sẵn sàng merge. Khi PR stack đã sẵn sàng, chạy shipping để kiểm chứng độc lập và merge từ dưới lên.
```

**Những gì bạn sẽ thấy tiếp theo**:

1. PR được mở không ở trạng thái draft, giữ dưới 40 dòng, và chỉ giữ lại ngữ cảnh liên quan, thay đổi, phạm vi ảnh hưởng và bằng chứng kiểm chứng.
2. `babysit` lọc bỏ các cảnh báo nhiễu sai, sửa các vấn đề thật và phản hồi kèm mã hash commit. Khi gặp xung đột hoặc nhánh gốc đã cũ, nó dừng lại và chỉ rõ nhánh cần rebase.
3. `shipping` không merge chỉ vì CI xanh; một agent độc lập sẽ chạy luồng người dùng thật trước khi merge từ dưới lên, và dừng ngay tại PR đầu tiên không qua kiểm chứng.

Để xem quy tắc đầy đủ về mở PR, xử lý luồng review và merge xếp chồng, xem [Bàn giao PR, trông chừng CI và merge xếp chồng](../how-to/11-pr-shipping-and-babysit.md).

## Cách kéo lại khi quy trình bị trôi

| Những gì bạn thấy | Cổng nào đã bị bỏ qua | Phản hồi bằng câu này |
| --- | --- | --- |
| Agent đề xuất thiết kế trước khi kiểm tra code hiện tại hoặc mục tiêu | Đồng bộ ngữ cảnh và mục tiêu | `Tạm dừng thiết kế. Hãy kiểm tra trạng thái hiện tại bằng /recall, /how và /why, rồi diễn đạt lại mục tiêu bằng /in-your-own-words.` |
| Agent thử nghiệm ý tưởng ngay trong thư mục production với kiến trúc đầy đủ | Trộn lẫn prototype dùng một lần với code production | `Hướng tiếp cận chưa được chốt. Hãy chuyển phần này sang thư mục tạm dưới dạng prototype có công tắc chuyển đổi, và không sửa code production.` |
| Agent bắt đầu sửa code nghiệp vụ ngay sau khi viết xong kế hoạch | Vượt qua cổng tạm dừng của `multi-phase-plan` | `multi-phase-plan chỉ bàn giao tệp kế hoạch. Hãy hoàn tác các chỉnh sửa code và chờ tôi xác nhận trước khi bắt đầu.` |
| Còn sót comment nhiễu trước khi commit, hoặc PR bị merge thẳng | Bỏ qua bước dọn sạch hoặc kiểm chứng độc lập | `Hãy chạy /no-comments và /interrogate trên diff trước, rồi chạy kiểm chứng độc lập qua shipping trước khi merge.` |

## Đi tiếp từ đây

- Học cách viết prompt sắc nét hơn và chỉnh hướng chỉ trong một câu ở [Khởi động `/poteto-mode`, mài sắc prompt và điều hướng giữa chừng](../how-to/01-frame-prompts-and-steer.md).
- Hiểu cơ sở kỹ thuật đứng sau nguyên tắc kiểm chứng đơn agent trước khi mở rộng quy mô ở [Vì sao kiểm chứng phải đi trước mở rộng](../explanation/01-why-verification-precedes-scale.md).
- Đi sâu vào quy trình làm tính năng hằng ngày và các mẫu refactor tăng dần ở [Xây dựng tính năng, refactor và kiểm soát phạm vi](../how-to/05-build-features-and-refactor.md).
