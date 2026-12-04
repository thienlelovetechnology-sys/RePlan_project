# RePlan

Không gian học tập gồm Today, Courses, Schedule, Knowledge Hub, Defense Lab và Recovery Plan.

## Chạy local

Dùng Node.js 24 LTS, chạy `npm ci` rồi `npm run dev`. Mở http://localhost:3000.
Để chạy bản production local, dùng `npm run build` rồi `npm start`. Vite chỉ chạy trong chế độ dev. Express phục vụ frontend đã build và API qua cùng một origin ở chế độ production local.

## Deploy riêng tư lên Vercel từ GitHub

1. Kiểm tra các tệp sắp đưa lên GitHub. Giữ `.env`, bản sao trong `tmp/` và tài liệu riêng tư ở ngoài repository. Commit và push thủ công.
2. Trong Vercel, chọn **Add New → Project → Import Git Repository** rồi chọn repo và Root Directory chứa `package.json`.
3. Dùng các thiết lập dưới đây. Repo đã đặt preset và lệnh build trong `vercel.json`.

| Thiết lập | Giá trị |
| --- | --- |
| Framework Preset | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build:web` |
| Output Directory | `dist` |
| Node.js Version | **24.x** |
| Functions | Node.js, Fluid Compute, tối đa 300 giây |

4. Tạo **Upstash Redis** có REST API. Dùng hai DB hoặc hai namespace khác nhau cho Preview và Production. Khai báo biến trong **Project Settings → Environment Variables**. Chọn đúng environment và dùng Sensitive cho giá trị bí mật.

| Biến phía server | Công dụng |
| --- | --- |
| `GEMINI_API_KEY` | Gemini cho Knowledge Hub, Defense Lab và các công cụ học tập. |
| `GEMINI_MODEL` | Tùy chọn. Chọn model đã kiểm tra với key, PDF và JSON của dự án. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Tùy chọn nếu dùng các tính năng chọn OpenAI hiện có. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Bắt buộc. Lưu workspace, giới hạn request và tiến trình Defense Lab. |
| `REPLAN_OWNER_PASSWORD` | Bắt buộc. Mật khẩu ngẫu nhiên ít nhất 24 ký tự. |
| `REPLAN_WORKSPACE_NAMESPACE` | Tùy chọn. Namespace ổn định trên các lần deploy. Mặc định là `production` hoặc `preview`. |
| `VERCEL_SUPPORT_LARGE_REQUEST_BODY` | Đặt `1` cùng Function memory **4 GB / Performance** để giữ giới hạn 4 MiB mỗi PDF. Yêu cầu hỗ trợ bản beta trên project. |

5. Bật **Deployment Protection** nếu gói hỗ trợ bảo vệ cả tên miền production. Sau khi deploy, mở trực tiếp `/api/v1/auth`, nhập username `replan` và mật khẩu workspace. Trình duyệt quay về trang chủ và dùng cùng thông tin đăng nhập cho API cùng origin. API từ chối request chưa đăng nhập hoặc truy cập cross-site. Các tệp tĩnh có thể công khai trên tên miền nếu chưa bật bảo vệ toàn deployment.
6. Trước khi dùng dữ liệu thật, thử Preview bằng tài liệu không nhạy cảm. Tải PDF/TXT vào Knowledge Hub, hỏi câu có đáp án xác định, đối chiếu citation, tạo quiz, chạy Defense Lab qua Analysis → Questions → Turn → Evaluate, rồi kiểm tra một thay đổi lịch vẫn còn sau lần triển khai lại với cùng namespace.

### Kiểm tra định tuyến API sau khi deploy

- Mở `/api/health` trên URL của **deployment vừa build**. API trả HTTP 200 và JSON `{"ok":true,"service":"replan-api"}` trước bước đăng nhập, Redis và Gemini. Quy tắc bảo vệ deployment của Vercel vẫn áp dụng.
- `vercel.json` đưa `/api/*` đến Function cố định `api/replan.ts`. Vercel phục vụ tệp tĩnh và SPA qua quy tắc riêng. Trong deployment, kiểm tra phần Functions để xác nhận có `api/replan`. Nếu `/api/health` trả 404 của Vercel, kiểm tra commit đã deploy chứa `api/replan.ts`, Root Directory và Build Command của project.
- Sau khi đăng nhập qua `/api/v1/auth`, thử `/api/v1/state` và `/api/v1/defense/capabilities`. HTTP 401 yêu cầu đăng nhập. HTTP 503 do cấu hình hosting yêu cầu kiểm tra biến Redis và mật khẩu workspace. Các mã này xác nhận request đã đến backend.
- Để kiểm tra artifact của Vercel CLI, đăng nhập, chạy `vercel link`, `vercel pull --yes --environment=preview` rồi `vercel build`. Kiểm tra `.vercel/output/functions/api/replan.func` và quy tắc trong `.vercel/output/config.json`. `npm run test:hosted` kiểm thử HTTP qua chính entry point và mô phỏng quy tắc rewrite để xác nhận cả đường dẫn, method và body.

### Upload và dung lượng

Vercel có giới hạn mặc định **4,5 MB** cho request và response của Function. PDF 4 MiB mã hóa Base64 gửi khoảng **5,33 MiB**. Defense Lab gửi hai PDF 4 MiB trong một request có thể gửi **10,67 MiB**, cộng JSON, câu trả lời và transcript. Bản beta 20 MiB với Node.js, Fluid Compute và bộ nhớ Performance 4 GB phù hợp với các giới hạn Express hiện có. Vercel vẫn áp trần response riêng. Tham khảo [giới hạn Functions](https://vercel.com/docs/functions/limitations) và [beta request body 20 MiB](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib).

Nếu project chỉ có giới hạn mặc định, dùng TXT hoặc giảm kích thước PDF để tổng request JSON dưới 4,5 MB. Giữ mỗi PDF nhỏ hơn 1,5 MiB khi gửi hai tệp để còn chỗ cho JSON và transcript. Nếu cần gửi tệp lớn mà không dùng beta, phương án thay thế là direct upload vào kho đối tượng riêng tư, token upload có hạn sử dụng và quyền theo người dùng, rồi chỉ gửi ID đối tượng vào Function. Có thể giữ Express trên một máy chủ có dung lượng phù hợp và proxy `/api` qua Vercel nếu cần xử lý tệp lớn hơn ngay. Tham khảo [hướng dẫn upload lớn của Vercel](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions).

### Lưu trữ và phạm vi truy cập

- Bản hosted là **một workspace riêng cho một chủ sở hữu**. Mỗi request truy cập trạng thái nghiệp vụ đọc và ghi Redis qua khóa chung để tránh hai Function ghi đè nhau. Nếu Redis không khả dụng, API báo lỗi thay vì rơi về RAM. Bảo vệ một khóa dùng chung không cung cấp tài khoản độc lập cho nhiều sinh viên.
- Knowledge Hub lưu tệp gốc và văn bản trích xuất trong IndexedDB, còn chat, nội dung Studio và Defense history dùng lưu trữ trình duyệt. Dữ liệu này gắn với trình duyệt và tên miền. Chuyển localhost sang Vercel cần tải lại tài liệu gốc. Tệp gửi tới Gemini phục vụ request theo luồng hiện tại và không được sao chép sang Redis.
- Dữ liệu lịch, khóa học, nhiệm vụ, nợ học tập, phiên Recovery đang chờ và XP sẽ bắt đầu từ dữ liệu seed nếu namespace chưa có dữ liệu. Bản sao local chưa được nhập lên cloud. Nếu muốn chuyển dữ liệu, cần một lần nhập có kiểm soát vào namespace riêng và xác nhận dữ liệu cá nhân được phép chuyển.
- API áp dụng giới hạn chung 180 request/phút và giới hạn nhóm AI 12 request/phút, 120 request/ngày theo workspace. Một request có thể dùng nhiều lượt gọi Gemini do retry, kiểm chứng hoặc tạo câu hỏi bổ sung. Cấu hình quota và theo dõi chi phí ở dự án Gemini. Redis dùng cho MVP một workspace và lưu nguyên snapshot trạng thái, cần theo dõi dung lượng, sao lưu và cân nhắc chuyển sang database chuẩn hóa khi dữ liệu tăng.
- Trước khi mở công khai, cần triển khai danh tính riêng, phân quyền theo người dùng cho mọi bản ghi, quota theo tài khoản và chống lạm dụng. Triển khai bằng một mật khẩu dùng chung phù hợp cho preview cá nhân.

Tài liệu [Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Express trên Vercel](https://vercel.com/docs/frameworks/backend/express), [Node.js trên Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Deployment Protection](https://vercel.com/docs/deployment-protection) và [Redis REST](https://upstash.com/docs/redis/features/restapi).

## Kiểm thử

```sh
npm run lint
npm run build
npm run test:ui
npm run test:defense
npm run test:defense:http
node scripts/knowledge-smoke.mjs
npm run test:hosted
npm run test:defense:http -- --live
```

Bài test hosted dùng một Redis REST kiểm soát được để kiểm tra logic và không cần gửi bí mật thật. Chế độ `--live` dùng Gemini thật với tài liệu fixture.
