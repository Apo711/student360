import express from 'express';
import { query, queryOne, run } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/lessons - List lesson sessions
 */
router.get('/', (req, res) => {
  try {
    const { date, subject_code } = req.query;
    let sql = 'SELECT * FROM lesson_sessions WHERE 1=1';
    const params: any[] = [];

    if (date) {
      sql += ' AND date = ?';
      params.push(String(date));
    }
    if (subject_code) {
      sql += ' AND subject_code = ?';
      params.push(String(subject_code));
    }

    sql += ' ORDER BY date DESC, created_at DESC';
    const items = query(sql, params);
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/lessons/by-date - Strictly filter sessions taught on a specific date
 */
router.get('/by-date', (req, res) => {
  try {
    const dateStr = req.query.date ? String(req.query.date) : new Date().toISOString().slice(0, 10);
    const sessions = query<any>(
      'SELECT * FROM lesson_sessions WHERE date = ? ORDER BY created_at ASC',
      [dateStr]
    );
    res.json({ success: true, date: dateStr, data: sessions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/lessons - Save a teaching session
 */
router.post('/', (req, res) => {
  try {
    const { date, subject_code, subject_name, lesson_name, session_number, notes } = req.body;

    if (!date || !subject_code || !lesson_name || session_number === undefined) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin tiết học bắt buộc.' });
    }

    const id = `les_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      `INSERT INTO lesson_sessions (
        id, date, subject_code, subject_name, lesson_name, session_number, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(date).trim(),
        String(subject_code).trim().toUpperCase(),
        String(subject_name || subject_code).trim(),
        String(lesson_name).trim(),
        Number(session_number),
        notes ? String(notes).trim() : '',
      ]
    );

    const created = queryOne('SELECT * FROM lesson_sessions WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã lưu tiết dạy thành công.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/lessons/:id - Delete lesson session
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM lesson_sessions WHERE id = ?', [id]);
    // Also unlink quick logs and academic updates
    run('UPDATE quick_logs SET lesson_session_id = "" WHERE lesson_session_id = ?', [id]);
    run('UPDATE academic_updates SET lesson_session_id = "" WHERE lesson_session_id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa tiết dạy.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
