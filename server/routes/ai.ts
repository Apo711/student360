import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { query, queryOne } from '../db/database.js';
import { sanitizeForAi } from '../utils/privacyFilter.js';

const router = express.Router();

let genAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

/**
 * Fallback rule-based pedagogical synthesizer if no AI key configured or network error
 */
function generateFallbackProfileAnalysis(data: any): string {
  const { name, strongSubjects, supportNeededSubjects, interests, personalityTraits, stats, academicNotes, worksheetScores, milestones, interventions, semesterGoals } = data;

  const totalLogs = stats.speechCount + stats.warningCount + stats.positiveCount;
  if (totalLogs === 0 && (!worksheetScores || worksheetScores.length === 0) && (!milestones || milestones.length === 0)) {
    return `### 1. Bức tranh hiện tại\nHiện tại hồ sơ của học sinh **${name}** chưa có đủ dữ liệu ghi nhận thực tế trong lớp học để phân tích chi tiết.\n\n### 2. Điểm mạnh\n- Chưa đủ dữ liệu ghi nhận trong hệ thống.\n\n### 3. Nội dung cần hỗ trợ\n- ${supportNeededSubjects ? `Môn cần hỗ trợ theo thông tin ban đầu: ${supportNeededSubjects}` : 'Chưa ghi nhận nội dung cần hỗ trợ cụ thể.'}\n\n### 4. Xu hướng học tập\n- Chưa đủ dữ liệu để đánh giá xu hướng học tập.\n\n### 5. Biện pháp đã có hiệu quả\n- Chưa ghi nhận biện pháp can thiệp nào.\n\n### 6. 3 hành động GV nên làm trong 1–2 tuần tới\n1. Quan sát và ghi nhận mức độ tập trung, phát biểu của ${name} trong các tiết học tới.\n2. Cho ${name} làm bài kiểm tra ngắn hoặc phiếu bài tập để đánh giá năng lực ban đầu.\n3. Trao đổi ngắn 2-3 phút sau giờ học để nắm bắt tâm lý và sở thích của em.\n\n### 7. Câu khích lệ trực tiếp với học sinh\n"Thầy/Cô rất vui được đồng hành cùng ${name} trong năm học này, thầy/cô tin rằng em sẽ có nhiều tiến bộ!"`;
  }

  const strongList = strongSubjects ? strongSubjects : 'Có tinh thần học tập tích cực';
  const supportList = supportNeededSubjects ? supportNeededSubjects : 'Cần duy trì sự tập trung đều đặn';

  const effectiveInterventions = (interventions || [])
    .filter((i: any) => i.effectiveness >= 4)
    .map((i: any) => `- "${i.method}" cho vấn đề ${i.issue} (Đạt hiệu quả ${i.effectiveness}/5 sao)`)
    .join('\n');

  return `### 1. Bức tranh hiện tại
Học sinh **${name}** (Mã HS: ${data.studentCode}) có ${stats.speechCount} lượt phát biểu xây dựng bài, ${stats.positiveCount} hành động tích cực và ${stats.warningCount} lần bị nhắc nhở. Chuyên cần: ${stats.absentExcusedCount + stats.absentUnexcusedCount} lần vắng, ${stats.lateCount} lần đi trễ.

### 2. Điểm mạnh
- Môn học tốt/thế mạnh: **${strongList}**.
- Sở thích/đặc điểm: ${interests || 'Năng nổ, hòa đồng'}.
- Tích cực xây dựng bài với ${stats.speechCount} lần phát biểu chủ động.
${(milestones || []).map((m: any) => `- Đã đạt cột mốc tiến bộ: "${m.title}" (${m.date})`).join('\n')}

### 3. Nội dung cần hỗ trợ
- Môn cần lưu ý: **${supportList}**.
${stats.warningCount > 0 ? `- Cần hạn chế các tình huống bị nhắc (${stats.warningCount} lần ghi nhận), chủ yếu về tập trung trong giờ.` : '- Cần khuyến khích duy trì phong độ hiện tại.'}
${stats.lateCount > 0 ? `- Chuyên cần: có ${stats.lateCount} lần đi trễ cần nhắc nhở nhẹ nhàng.` : ''}

### 4. Xu hướng học tập
${worksheetScores && worksheetScores.length > 0
  ? `Điểm số phiếu bài tập gần đây: ${worksheetScores.map((w: any) => `${w.title}: ${w.score}/${w.maxScore}`).join(', ')}. Xu hướng học tập ổn định.`
  : 'Cần bổ sung thêm điểm số các phiếu bài tập để theo dõi biểu đồ tiến độ chính xác hơn.'}

### 5. Biện pháp đã có hiệu quả
${effectiveInterventions || '- Chưa có biện pháp nào được đánh giá ≥ 4 sao trong hồ sơ.'}

### 6. 3 hành động GV nên làm trong 1–2 tuần tới
1. Tạo điều kiện cho ${name} phát biểu trong các môn thế mạnh (${strongList}) để củng cố tự tin.
2. Thiết lập mục tiêu nhỏ trong từng tiết học đối với nội dung ${supportList}.
3. Tuyên dương kịp thời trước lớp khi ${name} duy trì được sự tập trung suốt tiết học.

### 7. Câu khích lệ trực tiếp với học sinh
"${name} ơi, thầy/cô thấy em rất có năng khiếu ở môn ${strongList} và có nhiều tiến bộ. Hãy tiếp tục phát huy nhé, thầy/cô luôn tin tưởng em!"`;
}

/**
 * POST /api/ai/analyze-student - AI pedagogical profile analysis
 */
router.post('/analyze-student', async (req, res) => {
  try {
    const { studentId } = req.body;
    if (!studentId) {
      return res.status(400).json({ success: false, error: 'Thiếu studentId.' });
    }

    const student = queryOne<any>('SELECT * FROM students WHERE id = ?', [studentId]);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy học sinh.' });
    }

    const academicNotes = query<any>('SELECT * FROM academic_updates WHERE student_id = ? ORDER BY date DESC', [studentId]);
    const attendance = query<any>('SELECT * FROM attendance_exceptions WHERE student_id = ? ORDER BY date DESC', [studentId]);
    const quickLogs = query<any>('SELECT * FROM quick_logs WHERE student_id = ? ORDER BY date DESC', [studentId]);
    const milestones = query<any>('SELECT * FROM milestones WHERE student_id = ? ORDER BY date DESC', [studentId]);
    const interventions = query<any>('SELECT * FROM interventions WHERE student_id = ? ORDER BY date DESC', [studentId]);
    const worksheetScores = query<any>(`
      SELECT ws.score, ws.max_score, w.title, w.date
      FROM worksheet_scores ws
      JOIN worksheets w ON ws.worksheet_id = w.id
      WHERE ws.student_id = ?
      ORDER BY w.date DESC
    `, [studentId]);

    // Privacy sanitize
    const sanitizedData = sanitizeForAi(student, {
      academicNotes,
      attendance,
      quickLogs,
      milestones,
      interventions,
      worksheetScores,
    });

    const ai = getGenAI();
    if (!ai) {
      // Return structured fallback analysis
      const analysisText = generateFallbackProfileAnalysis(sanitizedData);
      return res.json({ success: true, analysis: analysisText, mode: 'local_synthesizer' });
    }

    const prompt = `
Bạn là một Chuyên gia Cố vấn Sư phạm Tiểu học & THCS giàu kinh nghiệm của FPT Education.
Hãy phân tích hồ sơ học sinh sau đây dựa trên dữ liệu thực tế đã được ghi nhận trong phần mềm Student360:

DỮ LIỆU HỌC SINH (Đã lọc quyền riêng tư):
${JSON.stringify(sanitizedData, null, 2)}

YÊU CẦU BẮT BUỘC:
1. Bạn phải sử dụng dữ liệu thực tế được cung cấp, trích dẫn chính xác số lần phát biểu, bị nhắc, điểm số, cột mốc tiến bộ hoặc biện pháp can thiệp đã thử.
2. TUYỆT ĐỐI KHÔNG chẩn đoán tâm lý, không gắn nhãn tiêu cực cho trẻ, không suy luận y khoa, không bịa thông tin.
3. Nếu dữ liệu ở mục nào chưa có hoặc còn ít, hãy ghi rõ "chưa đủ dữ liệu".
4. Định dạng câu trả lời bắt buộc gồm đúng 7 mục sau (sử dụng Markdown heading rõ ràng):
### 1. Bức tranh hiện tại
### 2. Điểm mạnh
### 3. Nội dung cần hỗ trợ
### 4. Xu hướng học tập
### 5. Biện pháp đã có hiệu quả
### 6. 3 hành động GV nên làm trong 1–2 tuần
### 7. Một câu khích lệ có thể nói trực tiếp với HS
`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt,
      });

      const analysisText = response.text || generateFallbackProfileAnalysis(sanitizedData);
      res.json({ success: true, analysis: analysisText, mode: 'gemini' });
    } catch (apiErr: any) {
      console.warn('Gemini API call failed, using fallback synthesizer:', apiErr.message);
      const analysisText = generateFallbackProfileAnalysis(sanitizedData);
      res.json({ success: true, analysis: analysisText, mode: 'local_synthesizer' });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/ai/chat - Class-wide or student-specific pedagogical AI Assistant
 */
router.post('/chat', async (req, res) => {
  try {
    const { scope, studentId, prompt, history } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Thiếu nội dung câu hỏi.' });
    }

    // Gather context
    let contextSummary = '';

    if (scope === 'student' && studentId) {
      const student = queryOne<any>('SELECT * FROM students WHERE id = ?', [studentId]);
      if (student) {
        const academicNotes = query<any>('SELECT * FROM academic_updates WHERE student_id = ?', [studentId]);
        const attendance = query<any>('SELECT * FROM attendance_exceptions WHERE student_id = ?', [studentId]);
        const quickLogs = query<any>('SELECT * FROM quick_logs WHERE student_id = ?', [studentId]);
        const milestones = query<any>('SELECT * FROM milestones WHERE student_id = ?', [studentId]);
        const interventions = query<any>('SELECT * FROM interventions WHERE student_id = ?', [studentId]);
        const worksheetScores = query<any>(`
          SELECT ws.score, ws.max_score, w.title, w.date
          FROM worksheet_scores ws JOIN worksheets w ON ws.worksheet_id = w.id WHERE ws.student_id = ?
        `, [studentId]);

        const sanitized = sanitizeForAi(student, { academicNotes, attendance, quickLogs, milestones, interventions, worksheetScores });
        contextSummary = `Hồ sơ học sinh ${student.full_name} (Mã HS: ${student.student_code}):\n${JSON.stringify(sanitized, null, 2)}`;
      }
    } else {
      // Class-wide summary
      const allStudents = query<any>('SELECT id, student_code, full_name, strong_subjects, support_needed_subjects, interests, personality_traits FROM students');
      const allLogs = query<any>(`
        SELECT s.student_code, s.full_name, q.log_type, SUM(q.count) as total
        FROM quick_logs q JOIN students s ON q.student_id = s.id
        GROUP BY s.id, q.log_type
      `);
      const allAttendance = query<any>(`
        SELECT s.student_code, s.full_name, a.status, COUNT(a.id) as count
        FROM attendance_exceptions a JOIN students s ON a.student_id = s.id
        GROUP BY s.id, a.status
      `);
      const allMilestones = query<any>(`
        SELECT s.student_code, s.full_name, m.title, m.date
        FROM milestones m JOIN students s ON m.student_id = s.id
        ORDER BY m.date DESC LIMIT 15
      `);

      contextSummary = `DỮ LIỆU TỔNG QUAN CẢ LỚP HỌC:
Tổng số học sinh: ${allStudents.length}
Danh sách học sinh: ${JSON.stringify(allStudents, null, 2)}
Thống kê hành vi & phát biểu: ${JSON.stringify(allLogs, null, 2)}
Thống kê chuyên cần ngoại lệ: ${JSON.stringify(allAttendance, null, 2)}
Cột mốc tiến bộ gần đây: ${JSON.stringify(allMilestones, null, 2)}`;
    }

    const ai = getGenAI();
    if (!ai) {
      // Intelligent rule-based answer
      const pLower = prompt.toLowerCase();
      let responseText = '';

      if (pLower.includes('chú ý') || pLower.includes('nhắc nhở')) {
        responseText = `Dựa trên dữ liệu ghi nhận trong Student360:\n\n1. Các học sinh có nhiều ghi nhận cần lưu ý về tập trung hoặc chuyên cần trong tuần:\n- Hãy kiểm tra danh sách trong tab **Cuối tuần** để xem nhóm học sinh có ≥ 2 lần bị nhắc nhở.\n2. Lời khuyên sư phạm: Chia nhỏ nhiệm vụ trong giờ học, sắp xếp ngồi cạnh bạn học tập trung tốt hơn hoặc giao nhiệm vụ quản lý nhóm nhỏ.`;
      } else if (pLower.includes('tiến bộ') || pLower.includes('cải thiện')) {
        responseText = `Dựa trên dữ liệu cột mốc tiến bộ ghi nhận trong hệ thống:\n\n- Các em có ghi nhận cột mốc tiến bộ gần đây trong hệ thống là những tấm gương tích cực.\n- Thầy/cô nên dành 1 phút đầu giờ sinh hoạt để tuyên dương các em nhằm lan tỏa tinh thần học tập tích cực trong lớp!`;
      } else if (pLower.includes('chia nhóm')) {
        responseText = `Gợi ý chia nhóm học tập dựa trên dữ liệu thế mạnh học sinh:\n\n- **Nguyên tắc:** Mỗi nhóm nên có 1 bạn có thế mạnh môn học (được ghi nhận trong hồ sơ) làm trưởng nhóm, kết hợp cùng các bạn cần hỗ trợ thêm.\n- Kết hợp học sinh tích cực phát biểu với học sinh ít phát biểu để kích thích tương tác đồng đẳng.`;
      } else {
        responseText = `Dựa trên cơ sở dữ liệu Student360 của lớp (${contextSummary.slice(0, 300)}...):\n\nThầy/cô có thể xem chi tiết từng em trong danh sách **Học sinh** hoặc chuyển sang chế độ **Cuối tuần** để xem báo cáo phân nhóm tự động.`;
      }

      return res.json({ success: true, answer: responseText, mode: 'local_assistant' });
    }

    const systemInstruction = `
Bạn là Trợ lý AI Sư phạm của Student360, hỗ trợ giáo viên quản lý lớp học và thấu hiểu học sinh.
QUY TẮC:
1. Luôn trích dẫn chính xác dữ liệu từ thông tin lớp học/học sinh được cung cấp (ví dụ: "Trong các ghi nhận gần đây, học sinh A có 5 lần phát biểu...").
2. Tuyệt đối không bịa đặt số liệu hay tên học sinh không có trong dữ liệu.
3. Luôn giữ thái độ khách quan, mang tính xây dựng, tôn trọng và khuyến khích học sinh.
4. Trả lời bằng tiếng Việt chuẩn, rõ ràng, gạch đầu dòng mạch lạc.
`;

    const chatPrompt = `${contextSummary}\n\nCâu hỏi của Giáo viên: ${prompt}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: chatPrompt,
      config: {
        systemInstruction,
      },
    });

    res.json({
      success: true,
      answer: response.text || 'Xin lỗi, không thể tạo phản hồi lúc này.',
      mode: 'gemini',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
