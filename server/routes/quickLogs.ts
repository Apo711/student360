import express from 'express';
import { query, queryOne, run, transaction } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/quick-logs - List quick logs (filtered by date, student_id, or session)
 */
router.get('/', (req, res) => {
  try {
    const { date, student_id, lesson_session_id } = req.query;
    let sql = `
      SELECT q.*, s.full_name as student_name, s.student_code,
             l.subject_name, l.lesson_name, l.session_number
      FROM quick_logs q
      JOIN students s ON q.student_id = s.id
      LEFT JOIN lesson_sessions l ON q.lesson_session_id = l.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (date) {
      sql += ' AND q.date = ?';
      params.push(String(date));
    }
    if (student_id) {
      sql += ' AND q.student_id = ?';
      params.push(String(student_id));
    }
    if (lesson_session_id) {
      sql += ' AND q.lesson_session_id = ?';
      params.push(String(lesson_session_id));
    }

    sql += ' ORDER BY q.created_at DESC';
    const logs = query(sql, params);
    res.json({ success: true, data: logs });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/quick-logs - Create a quick log (Speech, Warning, Positive, Uniform, Supplies)
 */
router.post('/', (req, res) => {
  try {
    const { student_id, date, lesson_session_id, log_type, count, notes } = req.body;

    if (!student_id || !date || !log_type) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin học sinh, ngày hoặc loại ghi nhận.' });
    }

    const id = `ql_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      `INSERT INTO quick_logs (id, student_id, date, lesson_session_id, log_type, count, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(student_id).trim(),
        String(date).trim(),
        lesson_session_id ? String(lesson_session_id).trim() : '',
        String(log_type).trim(),
        Number(count) || 1,
        notes ? String(notes).trim() : '',
      ]
    );

    const created = queryOne(`
      SELECT q.*, s.full_name as student_name, s.student_code
      FROM quick_logs q
      JOIN students s ON q.student_id = s.id
      WHERE q.id = ?
    `, [id]);

    res.json({ success: true, data: created, message: 'Đã ghi nhận thành công.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/quick-logs/:id - Delete single quick log
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM quick_logs WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa bản ghi.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/quick-logs/bulk-delete - Delete multiple quick logs by IDs
 */
router.post('/bulk-delete', (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, error: 'Chưa chọn bản ghi để xóa.' });
    }

    transaction(() => {
      ids.forEach((id) => {
        run('DELETE FROM quick_logs WHERE id = ?', [id]);
      });
    });

    res.json({ success: true, message: `Đã xóa ${ids.length} ghi nhận.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/quick-logs/by-date/:date - Delete all quick logs for a specific date
 */
router.delete('/by-date/:date', (req, res) => {
  try {
    const { date } = req.params;
    const countBefore = queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM quick_logs WHERE date = ?', [date]);
    run('DELETE FROM quick_logs WHERE date = ?', [date]);
    res.json({ success: true, message: `Đã xóa toàn bộ ${countBefore?.cnt || 0} ghi nhận ngày ${date}.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
