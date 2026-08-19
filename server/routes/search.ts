import express from 'express';
import { query } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/search?q=... - Global Smart Search & Natural Language Query parser
 */
router.get('/', (req, res) => {
  try {
    const rawQuery = String(req.query.q || '').trim();
    if (!rawQuery) {
      return res.json({ success: true, mode: 'empty', results: [] });
    }

    const qLower = rawQuery.toLowerCase();

    // 1. Natural Language Intent Detection
    if (qLower.includes('vắng') || qLower.includes('nghỉ học') || qLower.includes('chuyên cần')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, s.avatar,
               COUNT(a.id) as exception_count,
               GROUP_CONCAT(a.status || ' (' || a.date || ')') as details
        FROM students s
        JOIN attendance_exceptions a ON a.student_id = s.id
        GROUP BY s.id
        ORDER BY exception_count DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Học sinh có ghi nhận chuyên cần / vắng học',
        results: results.map((r) => ({
          type: 'student',
          id: r.id,
          title: r.full_name,
          subtitle: `Mã HS: ${r.student_code} · ${r.exception_count} lần có ngoại lệ chuyên cần`,
          details: r.details,
        })),
      });
    }

    if (qLower.includes('phát biểu') || qLower.includes('xây dựng bài') || qLower.includes('hăng hái')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, s.avatar,
               SUM(q.count) as total_speech
        FROM students s
        JOIN quick_logs q ON q.student_id = s.id AND q.log_type = 'phat_bieu'
        GROUP BY s.id
        ORDER BY total_speech DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Học sinh phát biểu nhiều nhất',
        results: results.map((r) => ({
          type: 'student',
          id: r.id,
          title: r.full_name,
          subtitle: `Mã HS: ${r.student_code} · ${r.total_speech} lượt phát biểu xây dựng bài`,
        })),
      });
    }

    if (qLower.includes('bị nhắc') || qLower.includes('nhắc nhở') || qLower.includes('mất tập trung')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, s.avatar,
               SUM(q.count) as total_warnings
        FROM students s
        JOIN quick_logs q ON q.student_id = s.id AND q.log_type = 'bi_nhac'
        GROUP BY s.id
        ORDER BY total_warnings DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Học sinh có nhiều lần bị nhắc nhở cần chú ý',
        results: results.map((r) => ({
          type: 'student',
          id: r.id,
          title: r.full_name,
          subtitle: `Mã HS: ${r.student_code} · ${r.total_warnings} lần bị nhắc nhở`,
        })),
      });
    }

    if (qLower.includes('tiến bộ') || qLower.includes('khen ngợi') || qLower.includes('cột mốc')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, s.avatar,
               m.title as milestone_title, m.description, m.date
        FROM milestones m
        JOIN students s ON m.student_id = s.id
        ORDER BY m.date DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Khoảnh khắc tiến bộ của học sinh',
        results: results.map((r) => ({
          type: 'milestone',
          id: r.id,
          studentId: r.id,
          title: `${r.full_name}: ${r.milestone_title}`,
          subtitle: `Ngày ${r.date} · ${r.description}`,
        })),
      });
    }

    if (qLower.includes('đồng phục') || qLower.includes('trang phục')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, q.date, q.notes
        FROM quick_logs q
        JOIN students s ON q.student_id = s.id
        WHERE q.log_type = 'dong_phuc'
        ORDER BY q.date DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Ghi nhận lưu ý đồng phục',
        results: results.map((r) => ({
          type: 'quick_log',
          studentId: r.id,
          title: r.full_name,
          subtitle: `Ngày ${r.date}: ${r.notes || 'Chưa đúng đồng phục'}`,
        })),
      });
    }

    if (qLower.includes('đồ dùng') || qLower.includes('thiếu đồ') || qLower.includes('sách vở')) {
      const results = query<any>(`
        SELECT s.id, s.full_name, s.student_code, q.date, q.notes
        FROM quick_logs q
        JOIN students s ON q.student_id = s.id
        WHERE q.log_type = 'do_dung'
        ORDER BY q.date DESC
      `);
      return res.json({
        success: true,
        mode: 'natural_query',
        intent: 'Ghi nhận thiếu / quên đồ dùng học tập',
        results: results.map((r) => ({
          type: 'quick_log',
          studentId: r.id,
          title: r.full_name,
          subtitle: `Ngày ${r.date}: ${r.notes || 'Thiếu đồ dùng học tập'}`,
        })),
      });
    }

    // 2. Direct Field Search across Students, Parents, Syllabus, Worksheets, Notes
    const studentMatches = query<any>(`
      SELECT s.*, 
        (SELECT json_group_array(json_object('name', p.full_name, 'phone', p.phone, 'role', p.role))
         FROM parents p WHERE p.student_id = s.id) as parents_json
      FROM students s
      WHERE s.full_name LIKE ?
         OR s.student_code LIKE ?
         OR s.interests LIKE ?
         OR s.personality_traits LIKE ?
         OR s.favorite_subjects LIKE ?
         OR s.strong_subjects LIKE ?
         OR s.support_needed_subjects LIKE ?
         OR s.id IN (SELECT student_id FROM parents WHERE full_name LIKE ? OR phone LIKE ?)
      LIMIT 20
    `, [
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
      `%${rawQuery}%`,
    ]);

    const worksheetMatches = query<any>(`
      SELECT * FROM worksheets
      WHERE title LIKE ? OR subject_code LIKE ?
      LIMIT 5
    `, [`%${rawQuery}%`, `%${rawQuery}%`]);

    const syllabusMatches = query<any>(`
      SELECT * FROM syllabus
      WHERE lesson_name LIKE ? OR topic LIKE ? OR subject_name LIKE ?
      LIMIT 5
    `, [`%${rawQuery}%`, `%${rawQuery}%`, `%${rawQuery}%`]);

    const results = [
      ...studentMatches.map((s) => ({
        type: 'student',
        id: s.id,
        title: s.full_name,
        subtitle: `Mã HS: ${s.student_code} · Môn mạnh: ${s.strong_subjects || 'Chưa ghi'}${s.support_needed_subjects ? ` · Cần hỗ trợ: ${s.support_needed_subjects}` : ''}`,
      })),
      ...worksheetMatches.map((w) => ({
        type: 'worksheet',
        id: w.id,
        title: `Phiếu: ${w.title}`,
        subtitle: `Môn ${w.subject_code} · Tuần ${w.week_number}`,
      })),
      ...syllabusMatches.map((syl) => ({
        type: 'syllabus',
        id: syl.id,
        title: `Bài học: ${syl.lesson_name}`,
        subtitle: `Môn ${syl.subject_name} · Tiết PPCT ${syl.session_number}`,
      })),
    ];

    res.json({
      success: true,
      mode: 'direct_search',
      query: rawQuery,
      results,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
