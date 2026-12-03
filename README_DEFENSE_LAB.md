# RePlan Defense Lab — bản MVP

Bản này được xây dựng từ RePlan-main(8).zip. Các module Today, Courses, Schedule, Recovery và chatbot cũ được giữ nguyên mã nguồn/logic; chỉ thêm tab Defense Lab, route API độc lập và các file hỗ trợ. Không cần Python, GPU, vector database hoặc model riêng.

## 1. Chạy trên Windows (CMD)

Giải nén ZIP, mở CMD tại thư mục RePlan-main (có package.json):

```cmd
npm ci
npm run dev
```

Mở http://localhost:3000 → **Defense Lab** → **Thử bài mẫu**. Chế độ này không cần API key. Nếu `npm ci` không cài được do môi trường npm/lockfile, thử `npm install` trong thư mục dự án. Khuyến nghị Node.js 22+.

Để phân tích tài liệu thật, copy file `.env` từ bản RePlan cũ sang thư mục này. Nếu chưa có, dùng:

```cmd
copy .env.example .env
```

Sau đó sửa `GEMINI_API_KEY` và `GEMINI_MODEL` (model mặc định kế thừa bản hiện tại: `gemini-3.5-flash-lite`; dùng model thực sự được cấp quyền và hỗ trợ tài liệu PDF). Khởi động lại server nếu thay `.env`. Không đưa `.env` lên GitHub hoặc gửi cho người khác. ZIP không chứa `.env`, `node_modules` hay file build.

## 2. Trải nghiệm như một buổi thuyết trình thật

1. **Tài liệu:** Bấm Thử bài mẫu, hoặc tải lên một file đề bài và một file lời giải (PDF/TXT, mỗi file tối đa 4 MB, TXT tối đa 100.000 ký tự). Với DOCX, xuất PDF trước. Hai file mẫu TXT nằm trong `examples/defense/` để thử chế độ AI nếu có key.
2. **Dàn ý & luyện nói:** Xem 4 phần: mở đầu/yêu cầu, phương pháp, các bước thực hiện, kết luận. Mỗi phần có mục tiêu, câu gợi ý, lời nói mẫu có thể mở/ẩn, trích dẫn, ô để tự trình bày. Dùng đồng hồ mục tiêu 3/5/10 phút. Hãy mở lời nói mẫu một lần rồi ẩn và diễn đạt lại bằng lời của mình. Dùng **Nói → văn bản** nếu muốn trình duyệt nhận diện lời nói; kiểm tra và sửa transcript. Hoặc bấm **Ghi âm nghe lại** để tự kiểm tra giọng nói (audio cục bộ, không chấm âm thanh). Dừng mic và nghe lại trước khi chuyển phần; bản ghi của từng phần không được giữ khi chuyển phần. Bạn cũng có thể gõ văn bản.
3. **Phản biện:** AI Examiner đưa từng câu hỏi mở. Bấm Đọc câu hỏi để nghe TTS nếu trình duyệt hỗ trợ. Tự nói/gõ câu trả lời, bỏ trống nếu chưa biết. Chưa có phản biện thích nghi theo câu trả lời, chỉ có 1–3 câu hỏi từ dàn ý.
4. **Nhận xét:** Bài mẫu mở đáp án và nguồn để tự đối chiếu, không chấm điểm giả. Chế độ AI đánh giá transcript và câu trả lời dựa trên trích dẫn, phân loại có căn cứ/chưa đầy đủ/chưa rõ/không đủ nguồn. Gợi ý ôn tập chỉ hiển thị, không tự thay đổi lịch học cũ.

Ví dụ cách trình bày bài mẫu: “Thưa thầy cô, bài tập của nhóm là tính thể tích khi quay miền phẳng quanh Ox. Nhóm dùng phương pháp đĩa tròn vì thiết diện là hình tròn bán kính x². Diện tích bằng πx⁴, tích phân từ 0 đến 2 cho kết quả 32π/5. Vậy thể tích là 32π/5 đơn vị thể tích.” Sau đó luyện trả lời vì sao có x⁴, vì sao cận là 0 và 2.

## 3. Pipeline code

```text
PDF/TXT (đề + lời giải)
  -> DefenseLab.tsx / FileReader
  -> POST /api/v1/defense/analyze
  -> backend/defense.ts / Gemini đọc 2 tài liệu
  -> JSON dàn ý + câu hỏi + trích dẫn
  -> kiểm tra cấu trúc, so khớp trích dẫn TXT
  -> luyện nói (VoicePractice.tsx) + transcript do người dùng kiểm tra
  -> phản biện theo lượt (văn bản/giọng nói trình duyệt)
  -> POST /api/v1/defense/evaluate
  -> Gemini nhận xét dựa trên trích dẫn + transcript
  -> báo cáo/gợi ý ôn tập
```

Bài mẫu bỏ qua toàn bộ API và lấy dữ liệu từ `src/defense/pipeline.ts`. API chỉ cần hai lần gọi model cho một phiên (phân tích và đánh giá), nếu không phải thử lại. Không có tìm kiếm web, không có embedding, không có lưu tài liệu trên server. PDF được gửi trực tiếp cho model dưới dạng inlineData. TXT được gửi văn bản. Endpoint đánh giá nhận dàn ý/trích dẫn chứ không gửi lại PDF. Đề bài và lời giải được phân biệt theo role.

### Các file cần đọc

- `src/defense/DefenseLab.tsx`: giao diện bốn bước, đồng hồ, điều hướng và gọi API.
- `src/defense/VoicePractice.tsx`: MediaRecorder và nhận diện lời nói tùy khả năng trình duyệt.
- `src/defense/pipeline.ts`: kiểu dữ liệu, nội dung demo và helper.
- `backend/defense.ts`: route Express, prompt, kiểm tra dữ liệu, gọi Gemini.
- `src/components/RePlanDashboardView.tsx` và `src/workflow/workflow.ts`: tích hợp tab mới.
- `server.ts`: mount router mới trước JSON parser cũ để không thay đổi giới hạn API cũ.

### Kiểm tra

```cmd
npm run lint
npm run test:defense
npm run build
```

Trong môi trường kiểm thử tạo bản ZIP: TypeScript đã qua, smoke test API đã qua với Gemini mô phỏng (kiểm tra nguồn demo, điều hướng, validation, thiếu key, lọc trích dẫn TXT và đánh giá). Build Vite chưa xác nhận vì ZIP gốc chứa native dependency Windows, môi trường kiểm thử Linux không tải được native package phù hợp. Chưa gọi Gemini thật hoặc kiểm thử microphone/TTS trong trình duyệt. Các kiểm thử trên máy của bạn là bước xác nhận tiếp theo.

## 4. Giới hạn và bảo mật

- Gemini vẫn có kiến thức pretrain; prompt không thể bảo đảm tuyệt đối rằng AI chỉ dùng tài liệu. TXT kiểm tra trích dẫn khớp chuỗi, không xác minh suy luận ngữ nghĩa. PDF chưa có bộ kiểm chứng trích dẫn/số trang độc lập, luôn gắn nhãn cần kiểm tra và có liên kết mở file gốc. Lời giải chưa chắc đúng; kết quả AI không phải điểm thi chính thức.
- Ghi âm không gửi backend. Nói → văn bản dựa vào Web Speech API, tùy trình duyệt và có thể dùng dịch vụ từ xa của nhà cung cấp trình duyệt. Microphone cần localhost/HTTPS và quyền truy cập. Có thể gõ text nếu không hỗ trợ.
- Không chấm kỹ năng âm thanh, không hỗ trợ gọi AI real-time, không lưu lịch sử khi đổi tab hoặc reload.
- File thật được chuyển cho Gemini khi người dùng bấm phân tích; transcript và câu trả lời được gửi khi yêu cầu đánh giá. Chỉ upload tài liệu có quyền chia sẻ.
- Bản MVP chưa thêm đăng nhập, rate limit hay quản lý quota. Không public rộng rãi bằng API key cá nhân trước khi thêm các biện pháp này. Các giới hạn bảo mật của RePlan gốc vẫn còn.
