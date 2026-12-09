---
title: "Phát triển song song và code review đa góc nhìn"
lang: "vi"
version: "pstack v0.15.51"
part: "Phần III · Cộng tác song song, Bàn giao & Chuẩn nhóm"
chapter: "12"
canonical_html: "https://pstack.qiwihui.com/vi/how-to/09-parallel-work-and-code-review.html"
markdown_url: "https://pstack.qiwihui.com/vi/how-to/09-parallel-work-and-code-review.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/vi/llms.txt"
---

# Phát triển song song và code review đa góc nhìn

Khi một AI duy nhất viết code theo một mạch suy nghĩ, nó thường chọn sai cấu trúc ngay từ bước đầu hoặc chỉ vá lỗi trước mắt mà bỏ sót tác dụng phụ ở các thành phần phía sau. Chia công việc cho các agent độc lập chạy song song giúp phơi bày những điểm mù thiết kế sớm hơn.

Tài liệu này tập trung vào thiết kế song song và tự review trước khi phát hành ngay trên branch của bạn, bao gồm sáu công cụ của `pstack`. Dùng `/arena` để cho các phương án cài đặt cạnh tranh trực tiếp rồi gộp phần tốt nhất, `/swarm` để chạy hàng loạt kiểm tra song song, và `/interrogate` để review phản biện chỉ giữ lại lỗi có bằng chứng. Dùng `/blast-radius` để xác minh các ranh giới ảnh hưởng ẩn, `/no-comments` cùng `comment-sicko` để dọn các comment che giấu code tệ, và `/typescript-best-practices` để siết chặt ràng buộc kiểu. Để review PR của đồng đội hoặc xử lý các thread phản hồi từ bên ngoài, xem [Review PR của đồng đội và xử lý thread phản hồi](./10-review-others-prs-and-threads.md).

## Kịch bản 1: Cho các phương án cạnh tranh và gộp phần tốt nhất (`/arena`)

Khi một module không có lời giải chuẩn duy nhất, chẳng hạn refactor authentication middleware hoặc thiết kế job retry queue, `/arena` mang lại hướng đi an toàn hơn một lượt sinh code đơn lẻ. Nó định nghĩa trước một **rubric**, tức là tập nhỏ các tiêu chí nghiệm thu được chấm điểm khách quan. Sau đó nhiều model độc lập triển khai thay đổi trong các workspace tách biệt, và một judge chéo model chấm điểm từng phương án theo rubric đó. Cuối cùng, agent điều phối chọn base branch rõ ràng nhất rồi ghép thủ công những ý tưởng hay từ các phương án còn lại.

```text
/arena Thiết kế tầng kiểm tra idempotency cho luồng hoàn tiền đơn hàng. Phải hỗ trợ khử trùng lặp đồng thời và callback thanh toán đến sai thứ tự, đồng thời kèm theo unit test độc lập. Mỗi phương án cần nêu rõ đánh đổi thiết kế trước, sau đó chấm điểm và gộp dựa trên khả năng mở rộng và độ rõ ràng của ranh giới.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Chốt rubric và cô lập workspace**: Agent liệt kê 3 đến 6 tiêu chí chấm điểm được và tuân thủ `separate-before-serializing-shared-state`, cấp cho mỗi phương án một Git worktree hoặc thư mục đầu ra riêng để các chỉnh sửa không ghi đè lên trạng thái dùng chung.
2. **Triển khai song song và chấm chéo**: Các agent ứng viên chạy cùng lúc và ghi lại những hướng tiếp cận thay thế mà chúng đã loại bỏ. Khi hoàn tất, các agent judge ở chế độ read-only chấm điểm từng tiêu chí trên rubric và đề xuất một base branch.
3. **Ghép phần tốt nhất và xác minh**: Agent điều phối đọc mọi branch, chọn branch dễ bảo trì nhất và chép thủ công một hoặc hai ý tưởng đắt giá từ các ứng viên khác vào đó. Nếu các ứng viên gần như đồng thuận, nó áp dụng trực tiếp phương án chung. Nếu phân kỳ quá xa, nó siết chặt yêu cầu và chạy lại. Cuối cùng nó chạy test trên code hoàn chỉnh.

## Kịch bản 2: Chia shard phạm vi kiểm tra và chạy tác vụ hàng loạt song song (`/swarm`)

`/arena` trả lời câu hỏi ai viết một tác vụ tốt nhất. `/swarm` xử lý trường hợp có nhiều kiểm tra tương tự hoặc tác vụ con độc lập chạy đơn luồng quá lâu. Bạn có thể chia công việc thành các shard không chồng lấn, chẳng hạn nhóm theo thư mục hoặc endpoint, hoặc cho nhiều agent chạy đua theo một quy tắc chọn định sẵn như `first pass`, `rank all`, hoặc `best-of`.

Việc thực thi đồng thời cũng tuân thủ `separate-before-serializing-shared-state`. Hãy cấp cho mỗi worker file, branch hoặc thư mục kết quả riêng và chỉ gộp khi đọc đầu ra. Chỉ tuần tự hóa truy cập về mặt cấu trúc bằng lockfile, một single writer hoặc các pha nối tiếp khi một đích ghi dùng chung thực sự là bất biến bắt buộc, tuyệt đối không dựa vào lời dặn trong prompt.

```text
/swarm Kiểm tra xem toàn bộ 12 admin endpoint dưới src/api/ tại commit 8f3a21c có áp dụng xác thực quyền admin và giới hạn phân trang hay không. Chia công việc thành 4 shard theo module chạy song song, và đính kèm lệnh tái hiện cùng phản hồi thực tế cho mỗi lỗi tìm thấy.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Khóa phạm vi và neo commit**: Agent thiết lập điều kiện hoàn thành và quy tắc phân nhóm. Khi tác vụ liên quan đến xác minh hoặc đo hiệu năng, prompt ghi rõ Git commit SHA chính xác và quy tắc lấy mẫu.
2. **Báo cáo độc lập**: Mỗi subagent chỉ trả về trạng thái `PASS`, `ISSUES` hoặc `BLOCKED` kèm bằng chứng runtime. Khi phát hiện vấn đề, nó liệt kê mọi lỗi có thể chứng minh được.
3. **Tổng hợp thành bảng tóm tắt**: Mọi kết quả thiếu commit SHA hoặc phạm vi đo đều bị trả về để chạy lại một lượt. Nếu vẫn thiếu các chi tiết đó, agent điều phối ghi nhận đó là khoảng trống kiểm tra thay vì đánh pass, rồi xuất ra bảng tổng hợp và danh sách vấn đề một dòng.

## Kịch bản 3: Săn lỗi phản biện và phân tích tác động (`/interrogate` và `/blast-radius`)

Trước khi merge PR, đoạn code "trông có vẻ ổn" thường che giấu các lỗi tinh vi. `pstack` tách bước tự review sâu trước phát hành thành hai giai đoạn:

- **`/interrogate` (review phản biện)**: Trước tiên agent diễn đạt lại mục đích thay đổi bằng `/in-your-own-words`, sau đó sao chép branch diff và các thay đổi chưa commit vào các worktree riêng biệt. Các agent review phải chạy test thật hoặc script tái hiện để chứng minh một lỗi thực sự phá vỡ hành vi dự kiến. Các góp ý lặt vặt về style và suy đoán chưa kiểm chứng bị loại bỏ.
- **`/blast-radius` (phân tích tác động)**: Bước kiểm tra này truy lùng những chỗ gãy mà `grep` không tìm thấy được, chẳng hạn hành vi nội bộ của dependency dưới các phiên bản đã ghim, thứ tự thời gian của async microtask và component unmount, các trường database, định dạng JSON truyền qua mạng hoặc thao tác đọc ghi liên ngôn ngữ. Nó xác định sự thật cốt lõi duy nhất giữ cho thay đổi an toàn rồi chạy một script trên code thật để kiểm chứng.

```text
/interrogate Review các thay đổi payment callback trên branch hiện tại so với main, và chỉ giữ lại những lỗi tái hiện được bằng lệnh thật. Sau đó chạy /blast-radius để kiểm tra xem định dạng serialize và các lượt retry bất đồng bộ có ảnh hưởng đến các job đối soát phía sau hay không.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Chỉ giữ bằng chứng đã tái hiện**: `/interrogate` chạy lại từng lệnh tái hiện, chỉ giữ các phát hiện tái hiện được và vi phạm mục đích thiết kế, gộp các phát hiện có cùng nguyên nhân gốc và báo cáo số suy đoán đã bị loại bỏ. Nếu không có gì hỏng, nó báo không có phát hiện nào được xác minh và giữ nguyên code.
2. **Thay lời đảm bảo suông bằng kiểm tra thực tế**: `/blast-radius` nêu rõ mức độ đã chứng minh được sự thật an toàn cốt lõi (từ khẳng định bằng lời hoặc dòng file cho tới chạy script hay tái hiện trong ứng dụng thật), tách biệt rủi ro đã xác nhận khỏi các điểm kiểm tra đã thông qua, và đính kèm script regression trước khi merge ít tốn kém nhất. Với thay đổi diện rộng, nó chạy `/arena` qua nhiều model.

## Kịch bản 4: Dọn comment nhiễu và siết chặt kiểu TypeScript

Code do AI sinh ra thường để lại các dòng tường thuật quy trình, dead code bị comment lại hoặc các chỉ thị `eslint-disable` và `@ts-ignore` che giấu lỗi thật. Khi bạn chạy `/no-comments`, subagent `comment-sicko` quét các file đã sửa hoặc diff so với `main` và chỉ cho phép năm loại comment: header bản quyền, đặc thù của dependency bên ngoài đã được xác nhận qua `/why` hoặc ngữ cảnh xung quanh, `// prettier-ignore` hoặc chỉ thị format thuần túy, doc comment của public API, và đường dẫn tới issue hoặc RFC. Nó xóa mọi thứ còn lại và gắn cờ `MUST KILL` cho code xử lý tạm tệ.

Agent điều phối kiểm tra lại báo cáo và chặn các chỉnh sửa ngoài phạm vi. Nếu cần refactor cấu trúc, nó gọi `/architect` trước và sửa nguyên nhân gốc. Khi gặp comment ràng buộc kiểu "cấm xóa", nó đề xuất mã hóa quy tắc đó vào hệ thống kiểu, test hoặc CI trước, và chỉ xóa comment sau khi bạn xác nhận code đã đáp ứng.

Với file `.ts` và `.tsx`, hãy kết hợp cùng `/typescript-best-practices` để bắt lỗi ngay lúc biên dịch:

- **Discriminated union**: Phân biệt các trạng thái bằng tag `kind` và thêm `const _exhaustive: never = x;` trong nhánh mặc định của `switch` để trường hợp bị thiếu gây lỗi biên dịch ngay.
- **Kiểm tra ranh giới ở đầu vào**: Coi dữ liệu đầu vào từ bên ngoài là `unknown` và parse nó ngay tại điểm vào bằng một thư viện schema (như `z.infer`) thành domain type hoặc branded type, giữ `any`, `Record<string, unknown>` và ép kiểu `as` nằm ngoài các module bên trong.
- **Cấu trúc dữ liệu chuẩn và test thật**: Dùng `[T, ...T[]]` cho mảng không rỗng, ưu tiên tham số dạng object ở ngoài hot path, và thay thế việc lạm dụng mock cùng `console.log` bằng test thật và structured log. Để xem đầy đủ 16 quy tắc TypeScript, xem [Tham khảo chuyên sâu, thiết lập đa nền tảng và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md).

```text
/no-comments Kiểm tra các comment mới thêm và các dòng tắt cảnh báo lint trên branch này. Sau khi dọn dẹp, kiểm toán các định nghĩa kiểu trong src/billing/ bằng /typescript-best-practices để loại bỏ any và các phép ép kiểu as không cần thiết.
```

**Điều bạn sẽ thấy tiếp theo**:

1. **Dọn nhiễu trước khi sửa nguyên nhân gốc**: `comment-sicko` chỉ xóa các comment nhiễu và đánh dấu các giải pháp tạm `MUST KILL` mà không chỉnh sửa logic nghiệp vụ. Agent điều phối xem xét báo cáo, áp dụng bản sửa nguyên nhân gốc tối thiểu, và tổng hợp số dòng đã xóa, các mục đã khôi phục và các ràng buộc cần mã hóa.
2. **Kiểu chặt hơn mà không lệch hành vi**: Các điểm vào parse dữ liệu ngoài gọn gàng, các type guard gây hiểu nhầm biến mất, và test thật xác nhận hành vi không đổi.

## Các bẫy thường gặp và câu chỉnh hướng

| Những gì bạn thấy | Thực chất điều đó có nghĩa là | Phản hồi bằng câu này |
| --- | --- | --- |
| `/interrogate` báo các lỗi nhỏ về đặt tên và rủi ro giả định | Quá trình review đã trôi sang nhận xét cảm tính mà không chạy lệnh | `Hãy tuân thủ quy tắc interrogate và loại bỏ mọi mục không có lệnh chạy thật kèm output thất bại.` |
| `/blast-radius` chỉ liệt kê nơi gọi và lời đảm bảo suông | Nó mới chỉ chạy grep chứ chưa kiểm chứng sự thật an toàn ẩn | `Hãy nêu đúng một sự thật an toàn mà thay đổi này phụ thuộc vào, rồi chạy một script trên code thật để chứng minh.` |
| `/no-comments` xóa comment rồi thêm một lệnh kiểm tra null bằng `if` | Một bản vá cục bộ đã che lấp nguyên nhân gốc bị gắn cờ `MUST KILL` | `Không thêm kiểm tra null phòng vệ hay giải pháp tạm. Hãy sửa hoặc refactor nguyên nhân gốc mà comment-sicko đã gắn cờ.` |

## Đọc tiếp ở đâu

- Review PR đến tay bạn, thẩm định các tuyên bố hiệu năng và phản hồi các thread góp ý: [Review PR của đồng đội và xử lý thread phản hồi](./10-review-others-prs-and-threads.md)
- Mở PR, theo dõi kiểm tra CI và merge an toàn sau khi tự review: [Ship PR, theo dõi CI và merge an toàn](./11-pr-shipping-and-babysit.md)
- Tra cứu đầy đủ toàn bộ 16 quy tắc TypeScript: [Tham khảo chuyên sâu, thiết lập đa nền tảng và bảng thuật ngữ](../reference/04-specialized-reference-and-glossary.md)
