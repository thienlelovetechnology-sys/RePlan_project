export type Source = { role: 'assignment' | 'solution'; page: number | null; quote: string };
export type GuideStep = { title: string; goal: string; cue: string; example: string; source: Source | null };
export type DefenseQuestion = { question: string; expected: string; source: Source };
export type DefensePlan = { topic: string; steps: GuideStep[]; questions: DefenseQuestion[]; notes: string };
export type Feedback = { summary: string; presentation: string; answers: { status: 'supported' | 'partial' | 'unclear' | 'insufficient'; feedback: string }[]; review: string[] };
export type UploadDocument = { name: string; mime: 'application/pdf' | 'text/plain'; content: string };
export const MAX_FILE = 4 * 1024 * 1024;
export const DEMO_ASSIGNMENT = 'Bài tập lớn: Tính thể tích vật thể tròn xoay. Cho miền phẳng giới hạn bởi y = x², y = 0, x = 0 và x = 2. Tính thể tích khi quay miền quanh trục Ox. Trình bày phương pháp, phép tính và kết luận.';
export const DEMO_SOLUTION = 'Miền phẳng quay quanh Ox tạo thiết diện tròn bán kính r = x². Diện tích thiết diện A(x) = πr² = πx⁴. Thể tích V = π∫₀² x⁴ dx = π[x⁵/5]₀² = 32π/5. Kết quả là 32π/5 đơn vị thể tích.';
const a = (quote: string): Source => ({role:'assignment', page:null, quote});
const s = (quote: string): Source => ({role:'solution', page:null, quote});
export const DEMO_PLAN: DefensePlan = {
  topic: 'Giải tích 1 — Thể tích vật thể tròn xoay',
  notes: 'Tài liệu và dàn ý mẫu, không phải bài tập của bạn. Hãy thử giải thích bằng lời của mình.',
  steps: [
    {title:'Mở đầu & yêu cầu', goal:'Nêu vấn đề và kết quả cần tìm.', cue:'Đề bài cho gì? Nhóm cần tính gì?', example:'Thưa thầy cô, bài tập của nhóm em là tính thể tích khi quay miền phẳng quanh trục Ox. Miền được giới hạn bởi y = x², y = 0, x = 0 và x = 2.', source:a('Cho miền phẳng giới hạn bởi y = x², y = 0, x = 0 và x = 2. Tính thể tích khi quay miền quanh trục Ox.')},
    {title:'Phương pháp', goal:'Giải thích lý do chọn phương pháp, thay vì chỉ đọc công thức.', cue:'Thiết diện có hình gì? Bán kính bằng bao nhiêu?', example:'Khi quay miền quanh Ox, thiết diện vuông góc với Ox là hình tròn bán kính x². Vì vậy nhóm em tính diện tích thiết diện rồi tích phân.', source:s('Miền phẳng quay quanh Ox tạo thiết diện tròn bán kính r = x².')},
    {title:'Các bước tính', goal:'Trình bày từ bán kính đến diện tích rồi đến tích phân.', cue:'Vì sao có x⁴? Vì sao cận là 0 và 2?', example:'Diện tích thiết diện bằng π nhân bình phương bán kính, tức πx⁴. Tích phân từ 0 đến 2 cho thể tích 32π/5.', source:s('Diện tích thiết diện A(x) = πr² = πx⁴. Thể tích V = π∫₀² x⁴ dx = π[x⁵/5]₀² = 32π/5.')},
    {title:'Kết luận', goal:'Chốt kết quả và đối chiếu yêu cầu đề bài.', cue:'Kết quả cuối cùng và đơn vị là gì?', example:'Vậy thể tích vật thể là 32π/5 đơn vị thể tích. Nhóm em đã trình bày phương pháp, phép tính và kết quả theo yêu cầu.', source:s('Kết quả là 32π/5 đơn vị thể tích.')}
  ],
  questions:[
    {question:'Tại sao bán kính thiết diện bằng x²?', expected:'Vì miền nằm giữa y = x² và y = 0, quay quanh Ox nên khoảng cách từ trục đến đường cong bằng x².', source:s('Miền phẳng quay quanh Ox tạo thiết diện tròn bán kính r = x².')},
    {question:'Tại sao diện tích thiết diện chứa x⁴?', expected:'Diện tích hình tròn là πr². Thay r = x², ta được π(x²)² = πx⁴.', source:s('Diện tích thiết diện A(x) = πr² = πx⁴.')},
    {question:'Cận tích phân 0 và 2 lấy từ đâu?', expected:'Đề bài giới hạn miền theo trục x bởi x = 0 và x = 2.', source:a('Cho miền phẳng giới hạn bởi y = x², y = 0, x = 0 và x = 2.')}
  ]
};
export function formatTime(seconds: number) { return `${Math.floor(seconds / 60).toString().padStart(2,'0')}:${(seconds % 60).toString().padStart(2,'0')}`; }
export function sourceLabel(source: Source) { return `${source.role === 'assignment' ? 'Đề bài' : 'Lời giải'}${source.page ? ` · Trang ${source.page}` : ''}`; }
