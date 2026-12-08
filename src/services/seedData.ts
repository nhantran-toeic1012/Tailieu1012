import { FolderItem, MaterialItem } from '../types/portal';

export const DEFAULT_FOLDERS: FolderItem[] = [
  {
    id: 'folder-smart-listening',
    name: 'Smart Listening',
    prefix: 'SL',
    description: 'Luyện nghe chuyên sâu Part 1–4',
    createdAt: '2026-11-10T08:00:00.000Z',
  },
  {
    id: 'folder-master-reading',
    name: 'Master Reading',
    prefix: 'MR',
    description: 'Chiến lược đọc hiểu Part 5–7',
    createdAt: '2026-11-12T08:00:00.000Z',
  },
  {
    id: 'folder-toeic-parts',
    name: 'TOEIC Part 1–7',
    prefix: 'P7',
    description: 'Bộ đề luyện tập theo từng phần thi',
    createdAt: '2026-11-15T08:00:00.000Z',
  },
  {
    id: 'folder-grammar',
    name: 'Ngữ pháp nền tảng',
    prefix: 'GR',
    description: 'Hệ thống ngữ pháp trọng tâm TOEIC',
    createdAt: '2026-11-18T08:00:00.000Z',
  },
  {
    id: 'folder-media',
    name: 'Video & Audio',
    prefix: 'VA',
    description: 'Bài giảng video và tệp âm thanh',
    createdAt: '2026-11-20T08:00:00.000Z',
  },
];

const SAMPLE_INTERACTIVE_HTML = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SL_01 — TOEIC Smart Listening Part 1 Mini Drill</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 28px; background: #FFF7F7; color: #1A1A1A; }
    .card { max-width: 680px; margin: 0 auto; background: #FFFFFF; border-radius: 20px; border: 1px solid #F2C6C6; padding: 28px; box-shadow: 0 6px 20px rgba(107,29,38,0.06); }
    .badge { display: inline-block; font-size: 12px; font-weight: 700; color: #6B1D26; background: #FCE4E4; padding: 4px 12px; border-radius: 999px; }
    h1 { margin: 12px 0 8px; font-size: 22px; color: #1A1A1A; }
    p { color: #6E3B41; line-height: 1.6; }
    .option { display: block; width: 100%; text-align: left; padding: 14px 18px; margin-top: 10px; border-radius: 14px; border: 1.5px solid #F2C6C6; background: #FFF; font-size: 15px; cursor: pointer; transition: all 150ms ease; }
    .option:hover { border-color: #C93B4B; background: #FFF7F7; }
    .option.correct { border-color: #15803D; background: #DCFCE7; color: #14532D; font-weight: 600; }
    .option.wrong { border-color: #B81D24; background: #FEE2E2; color: #7F1D1D; }
    .feedback { margin-top: 16px; padding: 14px 16px; border-radius: 14px; background: #FFF7F7; border: 1px solid #F28482; display: none; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">TOEIC 1012 · SL_01 Interactive</span>
    <h1>Part 1 — Mô tả tranh văn phòng (Câu mẫu tương tác)</h1>
    <p>Chọn câu mô tả chính xác nhất cho tình huống: <em>Hai nhân viên đang xem xét tài liệu trên bàn họp gần cửa sổ.</em></p>
    <button class="option" onclick="checkAnswer(this, false)">(A) They are rearranging chairs in the lobby.</button>
    <button class="option" onclick="checkAnswer(this, true)">(B) They are reviewing documents at a conference table.</button>
    <button class="option" onclick="checkAnswer(this, false)">(C) They are closing the window blinds.</button>
    <button class="option" onclick="checkAnswer(this, false)">(D) They are typing on laptop keyboards.</button>
    <div id="fb" class="feedback"></div>
  </div>
  <script>
    function checkAnswer(btn, isCorrect) {
      document.querySelectorAll('.option').forEach(el => { el.classList.remove('correct', 'wrong'); });
      btn.classList.add(isCorrect ? 'correct' : 'wrong');
      const fb = document.getElementById('fb');
      fb.style.display = 'block';
      fb.innerHTML = isCorrect
        ? '<strong>Chính xác!</strong> "reviewing documents at a conference table" khớp trực tiếp với hành động xem xét tài liệu trên bàn họp.'
        : '<strong>Chưa chính xác.</strong> Hãy chú ý động từ chính "reviewing documents" (đang xem xét tài liệu).';
    }
  </script>
</body>
</html>`;

const SAMPLE_LATEX_SOURCE = `\\documentclass[12pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage{enumitem}
\\title{TOEIC 1012 --- Part 5 \\& 6 Grammar \\& Vocabulary Bank (P7\\_01)}
\\author{TOEIC 1012 Academic Team}
\\date{2026}

\\begin{document}
\\maketitle

\\section*{Part 5: Incomplete Sentences (Sample Set)}
\\begin{enumerate}[label=\\textbf{\\arabic*.}]
  \\item Ms. Tran will submit the quarterly budget report \\underline{\\hspace{2cm}} Friday afternoon.
  \\begin{enumerate}[label=(\\Alph*)]
    \\item until \\quad (B) by \\quad (C) within \\quad (D) during
  \\end{enumerate}

  \\item All newly hired technicians must complete the safety orientation \\underline{\\hspace{2cm}} operating laboratory equipment.
  \\begin{enumerate}[label=(\\Alph*)]
    \\item prior to \\quad (B) instead \\quad (C) although \\quad (D) because
  \\end{enumerate}
\\end{enumerate}

\\section*{Teacher Answer Key}
\\textbf{1. (B) by} --- Dùng trước mốc thời hạn hoàn thành (deadline). \\\\
\\textbf{2. (A) prior to} --- Cụm giới từ đi với V-ing (prior to operating).
\\end{document}
`;

export function createMinimalValidPdfBlob(): Blob {
  // Build a spec-compliant PDF 1.4 with exact computed stream /Length and xref byte offsets
  const streamContent = [
    'BT',
    '/F1 20 Tf',
    '54 730 Td',
    '(TOEIC 1012 - Master Reading Part 7 Strategy) Tj',
    '/F1 11 Tf',
    '0 -26 Td',
    '(Ma tai lieu: MR_01  |  Chuyen de: Double & Triple Passages) Tj',
    '/F1 12 Tf',
    '0 -34 Td',
    '(1. Read the question stems first to identify exact keywords and passage links.) Tj',
    '0 -24 Td',
    '(2. Cross-reference dates, invoice numbers, and sender names across passages.) Tj',
    '0 -24 Td',
    '(3. Watch for paraphrased synonyms in email responses and revised schedules.) Tj',
    '0 -24 Td',
    '(4. Eliminate distractors that reverse cause-and-effect or alter verb tense.) Tj',
    '0 -36 Td',
    '(Practice Checklist:) Tj',
    '0 -22 Td',
    '(- Passage 1: Company announcement or promotional flyer) Tj',
    '0 -20 Td',
    '(- Passage 2: Follow-up customer email or order confirmation) Tj',
    '0 -20 Td',
    '(- Target pace: 5 minutes per double passage set with 90%+ accuracy) Tj',
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

function createSampleWavBlob(): Blob {
  // Generates a gentle 2.5-second synthesized chime WAV file (16-bit PCM, 8000Hz mono)
  const sampleRate = 8000;
  const durationSeconds = 2.5;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const freq = t < 0.8 ? 440 : t < 1.6 ? 554.37 : 659.25;
    const envelope = Math.min(1, t * 12) * Math.max(0, 1 - (t % 0.8) / 0.85);
    const sample = Math.sin(2 * Math.PI * freq * t) * 0.25 * envelope;
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export interface SeedBundle {
  folders: FolderItem[];
  materials: MaterialItem[];
  blobs: Record<string, Blob>;
}

export function buildSeedBundle(): SeedBundle {
  const htmlBlob = new Blob([SAMPLE_INTERACTIVE_HTML], { type: 'text/html' });
  const wavBlob = createSampleWavBlob();
  const pdfBlob = createMinimalValidPdfBlob();
  const texBlob = new Blob([SAMPLE_LATEX_SOURCE], { type: 'application/x-tex' });

  const materials: MaterialItem[] = [
    {
      uid: 'seed-sl-01',
      id: 'SL_01',
      title: 'Smart Listening: Part 1 Picture Description Drill',
      folderId: 'folder-smart-listening',
      format: 'html',
      extension: 'html',
      mimeType: 'text/html',
      fileName: 'SL_01_Part1_Drill.html',
      fileSize: htmlBlob.size,
      sourceKind: 'blob',
      category: 'student',
      accessKey: 'SL01-2026',
      notes: 'Bài tập tương tác HTML chấm điểm ngay cho buổi 1.',
      createdAt: '2026-12-02T09:00:00.000Z',
      updatedAt: '2026-12-02T09:00:00.000Z',
    },
    {
      uid: 'seed-sl-02',
      id: 'SL_02',
      title: 'Listening Part 2: Question-Response Audio Track 01',
      folderId: 'folder-smart-listening',
      format: 'audio',
      extension: 'wav',
      mimeType: 'audio/wav',
      fileName: 'SL_02_Part2_Track01.wav',
      fileSize: wavBlob.size,
      sourceKind: 'blob',
      category: 'student',
      accessKey: 'SL02-2026',
      notes: 'Tệp nghe mẫu hỗ trợ tăng giảm tốc độ 0.75x - 1.25x.',
      createdAt: '2026-12-03T10:15:00.000Z',
      updatedAt: '2026-12-03T10:15:00.000Z',
    },
    {
      uid: 'seed-mr-01',
      id: 'MR_01',
      title: 'Master Reading: Chiến lược xử lý Double Passage Part 7',
      folderId: 'folder-master-reading',
      format: 'pdf',
      extension: 'pdf',
      mimeType: 'application/pdf',
      fileName: 'MR_01_Part7_Double_Passage.pdf',
      fileSize: pdfBlob.size,
      sourceKind: 'blob',
      category: 'student',
      accessKey: 'MR01-2026',
      notes: 'Giáo trình PDF tóm tắt kỹ thuật đối chiếu thông tin 2 đoạn.',
      createdAt: '2026-12-04T14:30:00.000Z',
      updatedAt: '2026-12-04T14:30:00.000Z',
    },
    {
      uid: 'seed-p7-01',
      id: 'P7_01',
      title: 'Bộ câu hỏi ngữ pháp Part 5–6 kèm đáp án Giáo viên',
      folderId: 'folder-toeic-parts',
      format: 'document',
      extension: 'tex',
      mimeType: 'application/x-tex',
      fileName: 'P7_01_Grammar_Bank.tex',
      fileSize: texBlob.size,
      sourceKind: 'blob',
      category: 'teacher_key',
      accessKey: 'P701-2026',
      notes: 'Bản nguồn LaTeX dùng để biên soạn đề thi in ấn định kỳ.',
      createdAt: '2026-12-05T11:00:00.000Z',
      updatedAt: '2026-12-05T11:00:00.000Z',
    },
    {
      uid: 'seed-gr-01',
      id: 'GR_01',
      title: 'Ngữ pháp nền tảng: 12 Thì & Câu điều kiện (GitHub Pages)',
      folderId: 'folder-grammar',
      format: 'link',
      extension: 'url',
      mimeType: 'text/uri-list',
      fileSize: 0,
      externalUrl: 'https://toeic1012.github.io/grammar-foundations',
      sourceKind: 'link',
      category: 'student',
      accessKey: 'GR01-2026',
      notes: 'Tài liệu tham chiếu trực tuyến trên hệ thống TOEIC 1012.',
      createdAt: '2026-12-06T08:45:00.000Z',
      updatedAt: '2026-12-06T08:45:00.000Z',
    },
    {
      uid: 'seed-va-01',
      id: 'VA_01',
      title: 'Bộ thẻ Flashcard Từ vựng Kinh doanh 600+ (Quizlet)',
      folderId: 'folder-media',
      format: 'link',
      extension: 'url',
      mimeType: 'text/uri-list',
      fileSize: 0,
      externalUrl: 'https://quizlet.com/vn/toeic-1012-business-vocab',
      sourceKind: 'link',
      category: 'password_locked',
      accessKey: 'VA01-2026',
      notes: 'Yêu cầu mật khẩu lớp để học viên mở bộ thẻ ôn tập cuối tuần.',
      createdAt: '2026-12-07T16:20:00.000Z',
      updatedAt: '2026-12-07T16:20:00.000Z',
    },
  ];

  return {
    folders: DEFAULT_FOLDERS,
    materials,
    blobs: {
      'seed-sl-01': htmlBlob,
      'seed-sl-02': wavBlob,
      'seed-mr-01': pdfBlob,
      'seed-p7-01': texBlob,
    },
  };
}
