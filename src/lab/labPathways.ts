import type { LabDefinition, LabPathway, LabQuizQuestion } from './types';

export const LAB_PATHWAYS: LabPathway[] = [
  {
    id: 'thpt',
    title: 'Ôn thi THPT Quốc gia',
    badge: '10 bài trọng tâm',
    summary: 'Đạo hàm, tích phân, dao động, giao thoa, điện hóa, DNA & xác suất hay ra thi.',
    accent: '#4F5FA8',
    labIds: [
      'calc-derivative-tangent',
      'calc-riemann-integral',
      'phys-projectile',
      'phys-spring-resonance',
      'phys-wave-interference',
      'phys-thin-lens',
      'chem-acid-base-titration',
      'chem-equilibrium-lechatelier',
      'bio-dna-transcription',
      'pg-unit-circle',
    ],
  },
  {
    id: 'ai-cs',
    title: 'Lộ trình Kỹ sư AI & Thuật toán',
    badge: '10 bài thực chiến',
    summary: 'Từ sắp xếp, BFS, Perceptron, Backprop đến Transformer Attention, CNN và Diffusion.',
    accent: '#A21CAF',
    labIds: [
      'cs-sorting-race',
      'cs-pathfinding-bfs',
      'ai-perceptron',
      'ai-backprop',
      'ai-activations',
      'ai-cnn-kernel',
      'ai-attention',
      'ai-softmax-temp',
      'ai-qlearning',
      'ai-diffusion',
    ],
  },
  {
    id: 'biomed-life',
    title: 'Y sinh & Công nghệ Gen',
    badge: '10 bài ứng dụng',
    summary: 'Khúc xạ mắt, huyết động Poiseuille, dược động học, PCR, CRISPR-Cas9 & dịch tễ SIR.',
    accent: '#0E7490',
    labIds: [
      'bm-eye-optics',
      'bm-blood-flow',
      'bm-pharmacokinetics',
      'bm-cochlea',
      'bm-pcr-cycle',
      'bm-crispr-cas9',
      'bm-antibiotic-res',
      'bio-action-potential',
      'bio-cardiac-circulation',
      'bio-epidemic-sir',
    ],
  },
  {
    id: 'cosmos-quantum',
    title: 'Vũ trụ & Lượng tử Hiện đại',
    badge: '10 bài khám phá',
    summary: 'Khe đôi Young, Qubit Bloch, giãn nở thời gian, hố đen, siêu dẫn Meissner & sao H-R.',
    accent: '#1D4ED8',
    labIds: [
      'qm-double-slit',
      'qm-photoelectric',
      'qm-tunneling',
      'qm-bloch-sphere',
      'qm-time-dilation',
      'as-black-hole',
      'as-hr-diagram',
      'as-hubble-expansion',
      'bm-superconductor',
      'bm-pn-junction',
    ],
  },
  {
    id: 'stem-eng',
    title: 'Kỹ thuật, Vật liệu & Dữ liệu',
    badge: '10 bài kỹ sư',
    summary: 'Mạch RLC, điều khiển PID, khí động Bernoulli, ứng suất thép, mạng tinh thể & PCA.',
    accent: '#C2410C',
    labIds: [
      'eng-rlc-ac',
      'eng-pid-controller',
      'eng-bernoulli-venturi',
      'eng-carnot-engine',
      'bm-stress-strain',
      'bm-crystal-lattice',
      'bm-polymer-crosslink',
      'fin-supply-demand',
      'fin-central-limit',
      'fin-pca-2d',
    ],
  },
];

const CURATED_QUIZZES: Record<string, LabQuizQuestion> = {
  'calc-derivative-tangent': {
    prompt: 'Khi tiếp tuyến tại x₀ nằm ngang (độ dốc f′(x₀) = 0), điểm đó thường là gì?',
    options: [
      'Điểm cực trị địa phương hoặc điểm uốn ngang',
      'Điểm hàm số không liên tục',
      'Điểm đồ thị luôn cắt trục tung',
    ],
    correctIndex: 0,
    explanation: 'f′(x₀) = 0 nghĩa là tốc độ biến thiên tức thời bằng 0 — đặc trưng của đỉnh/đáy cực trị.',
  },
  'phys-projectile': {
    prompt: 'Bỏ qua sức cản không khí, góc ném θ nào cho tầm xa R lớn nhất trên mặt phẳng ngang?',
    options: ['30°', '45°', '60°'],
    correctIndex: 1,
    explanation: 'R = (v₀²/g)·sin(2θ) đạt cực đại khi sin(2θ) = 1 ⇒ 2θ = 90° ⇒ θ = 45°.',
  },
  'ai-attention': {
    prompt: 'Vì sao Self-Attention chia tích vô hướng QKᵀ cho √dₖ trước khi lấy Softmax?',
    options: [
      'Giảm số lượng token trong câu',
      'Tránh logit quá lớn làm Softmax bão hòa và triệt tiêu gradient',
      'Biến ma trận vuông thành vector 1 chiều',
    ],
    correctIndex: 1,
    explanation: 'Chia √dₖ giữ phương sai của QKᵀ ổn định gần 1 để Softmax phân bổ mượt và học tốt.',
  },
  'ai-softmax-temp': {
    prompt: 'Điều gì xảy ra khi giảm Temperature T về gần 0 (ví dụ T = 0.2)?',
    options: [
      'Xác suất dàn đều cho tất cả các từ',
      'Từ có logit cao nhất chiếm gần 100% xác suất (Entropy giảm mạnh)',
      'Mô hình luôn chọn từ có logit nhỏ nhất',
    ],
    correctIndex: 1,
    explanation: 'Chia logit cho T nhỏ khuếch đại khoảng cách điểm số nên Softmax dồn về đáp án chắc chắn nhất.',
  },
  'ai-bias-variance': {
    prompt: 'Dấu hiệu điển hình của Overfitting (học vẹt) khi tăng bậc đa thức d quá cao là gì?',
    options: [
      'Train MSE và Test MSE đều cao',
      'Train MSE rất thấp nhưng Test MSE tăng vọt',
      'Đường khớp trở thành đường thẳng nằm ngang',
    ],
    correctIndex: 1,
    explanation: 'Mô hình uốn lượn bắt cả nhiễu của tập huấn luyện nên dự đoán kém trên dữ liệu kiểm thử mới.',
  },
  'ai-qlearning': {
    prompt: 'Nếu giảm hệ số chiết khấu γ gần về 0 trong Q-Learning, tác nhân sẽ hành xử ra sao?',
    options: [
      'Chỉ quan tâm phần thưởng tức thời, bỏ qua mục tiêu xa',
      'Luôn tìm ra đường ngắn nhất ngay lập tức',
      'Ngừng di chuyển trên bản đồ',
    ],
    correctIndex: 0,
    explanation: 'γ càng nhỏ thì phần thưởng tương lai γ·max Q(s′,a′) bị chiết khấu mạnh, làm tác nhân “cận thị”.',
  },
  'ai-diffusion': {
    prompt: 'Trong mô hình Diffusion, quá trình sinh ảnh mới đi theo chiều nào của thời gian t?',
    options: [
      'Từ ảnh sạch t = 0 sang nhiễu Gaussian t = 1',
      'Khử nhiễu ngược từ nhiễu Gaussian t = 1 về ảnh sạch t = 0',
      'Giữ nguyên t = 0.5 cố định',
    ],
    correctIndex: 1,
    explanation: 'Mạng nơ-ron dự đoán thành phần nhiễu ε để từng bước khử nhiễu từ t = 1 về mẫu sạch t = 0.',
  },
  'bm-eye-optics': {
    prompt: 'Mắt cận thị hội tụ tia sáng ở đâu và cần đeo loại kính nào?',
    options: [
      'Trước võng mạc — cần kính phân kỳ (D < 0)',
      'Sau võng mạc — cần kính hội tụ (D > 0)',
      'Đúng võng mạc — không cần kính',
    ],
    correctIndex: 0,
    explanation: 'Thấu kính phân kỳ (đi-ốp âm) làm tia sáng hơi loe ra để lùi tiêu điểm về đúng võng mạc.',
  },
  'bm-blood-flow': {
    prompt: 'Theo định luật Poiseuille (Q ∝ r⁴), nếu mảng bám làm bán kính mạch máu giảm còn 1/2, lưu lượng Q giảm bao nhiêu lần?',
    options: ['Giảm 2 lần (50%)', 'Giảm 4 lần (25%)', 'Giảm 16 lần (còn 6.25%)'],
    correctIndex: 2,
    explanation: 'Vì (1/2)⁴ = 1/16 = 6.25%, hẹp mạch dù vừa phải cũng làm lưu lượng máu sụt giảm nghiêm trọng!',
  },
  'bm-pcr-cycle': {
    prompt: 'Với 1 phân tử DNA gốc và hiệu suất 100%, sau 10 chu kỳ PCR ta thu được bao nhiêu bản sao?',
    options: ['20 bản sao', '100 bản sao', '1.024 bản sao (2¹⁰)'],
    correctIndex: 2,
    explanation: 'Mỗi chu kỳ nhân đôi số mạch DNA đích nên sau n chu kỳ lý tưởng có N = 2ⁿ bản sao.',
  },
  'bm-superconductor': {
    prompt: 'Khi làm lạnh vật liệu siêu dẫn xuống dưới T_c (trong từ trường nhỏ hơn B_c), hai hiện tượng nào xảy ra?',
    options: [
      'Điện trở R = 0 và đường sức từ bị đẩy ra ngoài (Meissner)',
      'Điện trở tăng vô hạn và vật liệu nóng chảy',
      'Nam châm bị hút dính chặt vào đĩa gốm',
    ],
    correctIndex: 0,
    explanation: 'Siêu dẫn vừa dẫn điện không hao phí (R = 0) vừa nghịch từ hoàn hảo, giúp nam châm lơ lửng.',
  },
  'bm-pn-junction': {
    prompt: 'Để đèn LED phát ra ánh sáng xanh dương thay vì đỏ, năng lượng vùng cấm E_g của bán dẫn phải thế nào?',
    options: [
      'Nhỏ hơn vì bước sóng xanh dương dài hơn',
      'Lớn hơn vì photon xanh dương có năng lượng cao hơn (λ = hc/E_g)',
      'Không phụ thuộc vào E_g',
    ],
    correctIndex: 1,
    explanation: 'Ánh sáng xanh dương có bước sóng ngắn (~450 nm) nên cần vùng cấm E_g lớn (~2.8 eV).',
  },
  'qm-double-slit': {
    prompt: 'Trong thí nghiệm khe đôi lượng tử, khi bật cảm biến đo “hạt đi qua khe nào”, điều gì xảy ra với vân giao thoa?',
    options: [
      'Vân giao thoa sáng rõ hơn gấp đôi',
      'Vân giao thoa biến mất, chỉ còn 2 vệt kiểu hạt cổ điển',
      'Photon quay ngược lại nguồn phát',
    ],
    correctIndex: 1,
    explanation: 'Đo thông tin đường đi làm sụp đổ trạng thái chồng chập sóng nên giao thoa biến mất.',
  },
  'qm-photoelectric': {
    prompt: 'Muốn làm bật electron khỏi tấm kim loại trong hiệu ứng quang điện, điều kiện tiên quyết là gì?',
    options: [
      'Tần số ánh sáng f phải vượt ngưỡng giới hạn (hf > Φ)',
      'Chỉ cần tăng cường độ ánh sáng đỏ thật mạnh là đủ',
      'Giảm tần số ánh sáng xuống thật thấp',
    ],
    correctIndex: 0,
    explanation: 'Năng lượng mỗi photon là E = hf; nếu hf nhỏ hơn công thoát Φ thì dù chiếu sáng mạnh đến đâu cũng không có quang electron.',
  },
};

export function getLabQuiz(lab: LabDefinition): LabQuizQuestion {
  if (CURATED_QUIZZES[lab.id]) {
    return CURATED_QUIZZES[lab.id];
  }

  // Smart deterministic fallback tailored to this specific lab's concept, formula & params
  const firstParam = lab.params[0];
  const hash = lab.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const correctIndex = (hash % 3) as 0 | 1 | 2;

  const correctOpt = `${lab.concept} (${lab.formula})`;
  const distractor1 = 'Chỉ đo màu sắc bề mặt, không liên quan đến tham số đầu vào';
  const distractor2 = 'Luôn giữ mọi đại lượng đầu ra không đổi bất kể thay đổi thông số';

  const options: [string, string, string] = ['', '', ''];
  options[correctIndex] = correctOpt;
  const others = [distractor1, distractor2];
  let oi = 0;
  for (let i = 0; i < 3; i++) {
    if (i !== correctIndex) {
      options[i] = others[oi++];
    }
  }

  return {
    prompt: firstParam
      ? `Khi thay đổi “${firstParam.label}” trong thí nghiệm ${lab.title}, mô phỏng đang minh họa quy luật cốt lõi nào?`
      : `Thí nghiệm “${lab.title}” minh họa mối liên hệ cốt lõi nào sau đây?`,
    options,
    correctIndex,
    explanation: lab.summary,
  };
}
