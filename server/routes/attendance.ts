import express from 'express';
import { query, queryOne, run } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/attendance - List attendance exceptions (filter by date or student_id)
 */
router.get('/', (req, res) => {
  try {
    const { date, student_id } = req.query;
    let sql = `
      SELECT a.*, s.full_name as student_name, s.student_code
      FROM attendance_exceptions a
      JOIN students s ON a.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (date) {
      sql += ' AND a.date = ?';
      params.push(String(date));
    }
    if (student_id) {
      sql += ' AND a.student_id = ?';
      params.push(String(student_id));
    }

    sql += ' ORDER BY a.date DESC, a.created_at DESC';
    const exceptions = query(sql, params);
    res.json({ success: true, data: exceptions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/attendance - Log an attendance exception (Vắng có phép, Vắng không phép, Vắng tiết, Đi trễ, Về sớm)
 */
router.post('/', (req, res) => {
  try {
    const { student_id, date, status, notes } = req.body;

    if (!student_id || !date || !status) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin học sinh, ngày hoặc trạng thái ngoại lệ.' });
    }

    // Check if exception already exists for this student on this date
    const existing = queryOne<any>(
      'SELECT id FROM attendance_exceptions WHERE student_id = ? AND date = ?',
      [student_id, date]
    );

    if (existing) {
      run('UPDATE attendance_exceptions SET status = ?, notes = ? WHERE id = ?', [
        status,
        notes || '',
        existing.id,
      ]);
      const updated = queryOne(`
        SELECT a.*, s.full_name as student_name, s.student_code
        FROM attendance_exceptions a
        JOIN students s ON a.student_id = s.id
        WHERE a.id = ?
      `, [existing.id]);
      return res.json({ success: true, data: updated, message: 'Đã cập nhật ngoại lệ chuyên cần.' });
    }

    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      'INSERT INTO attendance_exceptions (id, student_id, date, status, notes) VALUES (?, ?, ?, ?, ?)',
      [id, student_id, date, status, notes || '']
    );

    const created = queryOne(`
      SELECT a.*, s.full_name as student_name, s.student_code
      FROM attendance_exceptions a
      JOIN students s ON a.student_id = s.id
      WHERE a.id = ?
    `, [id]);

    res.json({ success: true, data: created, message: 'Đã ghi nhận ngoại lệ chuyên cần.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/attendance/:id - Delete attendance exception
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM attendance_exceptions WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa ngoại lệ chuyên cần.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
