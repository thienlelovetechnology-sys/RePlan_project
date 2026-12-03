# UX changelog — RePlan AI

## 2026-09-17 — Mini-Pitch core journey & hybrid recovery

### Đã triển khai

- CTA “Bắt đầu phiên học” từ Hôm nay mở thẳng đúng `courseId` và `nodeId`; sửa state machine vốn chặn chuyển `HOME → COURSE_DETAIL`.
- Bài học mở từ lịch có check-in ngay trong modal: “Đã hoàn thành” hoặc “Chưa hoàn thành”. Neuron chỉ được thu thập sau bằng chứng hoàn thành; prerequisite và phần đầu của bài chia nhỏ không mở khóa cả bài sớm.
- Thêm luồng phục hồi ba bước: phản hồi ngắn → xác nhận/sửa nguyên nhân → duyệt before/after và bỏ chọn từng thay đổi.
- Thêm API hybrid `recovery/diagnose`, `recovery/preview`, `recovery/apply`. Preview không đổi lịch; apply có tính idempotent và chỉ áp dụng change ID đã duyệt.
- Phân biệt rõ “AI trực tiếp” với “Bộ phân tích quy tắc”; rule fallback không hiển thị confidence giả và phản hồi thô không được lưu.
- Bộ xếp lịch phục hồi bảo vệ ngày nghỉ, giờ bận, tải tối đa mỗi ngày và thứ tự prerequisite. UI test đã phát hiện và sửa lỗi phần 1 từng được xếp trước prerequisite trong cùng ngày.
- Wizard tạo khóa học không còn cho chọn model giả; thay bằng status card mô tả đúng bộ máy lập kế hoạch có ràng buộc. Trường `aiModel` vẫn được giữ dưới dạng `rules-v1` để tương thích API.

### Xác minh

- `npm run lint`: pass.
- `npm run build`: pass.
- `npm run test:ui`: pass, gồm diagnosis fallback, preview bất biến, kế hoạch mệt + khó, ràng buộc lịch, bỏ chọn change và apply idempotent.
- Browser QA: Hôm nay → đúng bài học → Chưa hoàn thành → rule diagnosis → preview ba thay đổi đã hoạt động bằng bàn phím/semantic controls.

### Trade-off

- AI chỉ phân loại nguyên nhân khi có API key; quyết định xếp lịch luôn deterministic để có thể giải thích và kiểm thử.
- Preview hiện được lưu tạm trong bộ nhớ tiến trình, phù hợp prototype sân khấu nhưng cần persistent store và TTL cho production nhiều instance.
- Legacy debt recovery vẫn được giữ làm compatibility wrapper; core pitch dùng flow phục hồi theo từng session mới.

## 2026-09-17 — Kiểm thử người dùng toàn hệ thống

### Vấn đề tìm thấy và đã sửa

- Loại bỏ trạng thái mâu thuẫn ở Home: không còn báo “đúng nhịp” khi vẫn có phiên quá hạn hoặc tín hiệu rủi ro; phiên quá hạn dẫn thẳng tới check-in.
- Đồng bộ một công thức tiến độ neuron cho thẻ lộ trình, mini-map, graph chi tiết và tổng bộ sưu tập. Phần trăm hiển thị giờ luôn khớp với số neuron đã làm chủ.
- Đổi lựa chọn lý do “Chưa học” và cấu hình AI thành radio group đúng ngữ nghĩa; người dùng bàn phím và screen reader biết đây là lựa chọn đơn.
- Thêm focus trap, trả focus và phím `Escape` cho các dialog chính; bổ sung tên truy cập cho nút đóng.
- Bỏ độ trễ giả khi hoàn thành bài học. Modal chỉ đóng sau khi API thực sự thành công; lỗi vẫn giữ nguyên nội dung và được báo qua toast.
- Sửa ví dụ bài học mẫu không còn chèn ngữ cảnh AWS/Subnetting sai chủ đề.
- Quick Add không còn báo thành công giả cho tải tài liệu và giờ nghỉ: tài liệu được công khai là chưa kết nối; giờ bận được chuyển sang workflow Lịch học thật.
- Tạo lộ trình công khai chế độ planning engine nội bộ thay vì ngụ ý đang gọi model bên ngoài; CTA mô tả đúng kết quả “tạo giáo trình và xếp lịch”.
- Mobile neuron map mở ở chế độ toàn cảnh 36%, giữ nút zoom cỡ chạm tối thiểu 44px và hướng dẫn phóng to để khám phá từng nhánh.
- Chặn tràn ngang toàn app ở màn hình hẹp và tăng vùng chạm cho thao tác xóa giờ bận.

### Kiểm thử lại

- Duyệt thủ công các luồng Hôm nay → Lộ trình → bài học, Lịch học → check-in, Learning Debt → Recovery, Quick Add và trình tạo lộ trình.
- Kiểm tra desktop 1440×900 và mobile 390×844, gồm overflow, focus, đóng dialog bằng bàn phím và nội dung screen reader.
- `npm run lint`: pass.
- `npm run test:ui`: pass.
- `npm run build`: pass sau khi cấp quyền đọc dependency/config cho Vite trong sandbox.

### Trade-off

- Ở mobile, graph ưu tiên thấy toàn bộ cấu trúc khi mở. Nhãn ở mức 36% có chủ đích nhỏ; CTA “Học neuron này”, panel chi tiết và zoom vẫn là đường thao tác chính.
- Bản demo chưa tải tài liệu thật; UI giữ điểm vào nhưng nói rõ trạng thái thay vì mô phỏng lưu dữ liệu.
- Cấu hình model trong wizard là ưu tiên tương lai; bản demo hiện vẫn dùng planning engine nội bộ để không phụ thuộc API key.

## 2026-09-16 — Workflow resilience coach & neuron collection

### Kết quả chính

- Home được tập trung thành “Hôm nay”: một việc nên làm tiếp theo, thời lượng, phiên trễ, rủi ro và learning debt.
- Learning Debt trở thành trạng thái; Recovery là hành động xử lý duy nhất khi kế hoạch lệch.
- Navigation chính rút gọn còn Hôm nay, Lộ trình và Lịch học; Course Detail là luồng con của Lộ trình.
- Schedule dùng ISO timestamp và timezone hiện tại thay cho nhãn ngày/giờ hard-code.
- Các thao tác chính có loading, chống gửi lặp, success/error feedback và retry hoặc confirm phù hợp.

### Neuron map

- Mini-map trên thẻ khóa học và graph chi tiết dùng cùng `buildNeuronMapModel`, cùng node thật, vị trí, màu và trạng thái.
- Hệ màu được chuẩn hóa: xanh lá = đã làm chủ; xanh dương = đang học; vàng = sẵn sàng; hồng = cần củng cố; xám = chưa mở khóa.
- Thêm “Bộ sưu tập neuron”: chỉ node có bằng chứng hoàn thành mới được tính là đã sưu tập.
- Graph chi tiết có next-best-action, chú thích trực quan, zoom, panel giải thích node và CTA theo trạng thái.
- Seed data bổ sung graph hoàn chỉnh cho khóa React đã hoàn thành để mọi thẻ đều có preview thật.

### Accessibility & responsive

- Action chính dùng semantic button, nhãn ARIA và focus ring.
- Đã kiểm tra bố cục desktop và mobile; mobile giữ ba tab chính và graph cuộn độc lập.
- Nội dung điều hướng chính được Việt hóa, giảm technical label không cần thiết.

### Kiểm thử

- `npm run lint`: pass.
- `npm run build`: pass.
- `npm run test:ui`: pass cho Home shell, next action, schedule check-in, learning debt, recovery apply, shared neuron map, course detail và reset state.
- Browser QA: không phát sinh console error mới sau khi sửa duplicate neuron key.

### Trade-off hiện tại

- Graph ưu tiên bố cục radial dễ đọc và nhất quán; chưa dùng force simulation vì có thể làm mini-map và full-map lệch vị trí giữa các lần render.
- Mỗi nhánh hiển thị tối đa bốn child node ở vòng ngoài để tránh quá tải thị giác. Node sâu hơn cần progressive disclosure ở vòng phát triển tiếp theo.
- “Sưu tập” chưa thêm XP hoặc vật phẩm ảo. Đây là chủ ý để phần thưởng vẫn gắn với mastery evidence, phù hợp định vị resilience coach.
- Nội dung khóa mẫu vẫn pha tiếng Anh vì là tên kiến thức/chứng chỉ; chrome và hướng dẫn thao tác đã được Việt hóa.
