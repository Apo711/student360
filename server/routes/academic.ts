import express from 'express';
import { query, queryOne, run } from '../db/database.js';

const router = express.Router();

// --- ACADEMIC UPDATES ---
router.get('/notes', (req, res) => {
  try {
    const { student_id, date } = req.query;
    let sql = `
      SELECT au.*, s.full_name as student_name, s.student_code,
             l.subject_name, l.lesson_name, l.session_number
      FROM academic_updates au
      JOIN students s ON au.student_id = s.id
      LEFT JOIN lesson_sessions l ON au.lesson_session_id = l.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (student_id) { sql += ' AND au.student_id = ?'; params.push(String(student_id)); }
    if (date) { sql += ' AND au.date = ?'; params.push(String(date)); }
    sql += ' ORDER BY au.date DESC, au.created_at DESC';

    const notes = query(sql, params);
    res.json({ success: true, data: notes });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notes', (req, res) => {
  try {
    const { student_id, date, lesson_session_id, subject_code, notes } = req.body;
    if (!student_id || !date || !notes) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin nhận xét học tập.' });
    }

    const id = `au_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      'INSERT INTO academic_updates (id, student_id, date, lesson_session_id, subject_code, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [id, student_id, date, lesson_session_id || '', subject_code || '', notes]
    );

    const created = queryOne('SELECT * FROM academic_updates WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã lưu nhận xét học tập.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/notes/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM academic_updates WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa nhận xét học tập.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- MILESTONES (KHOẢNH KHẮC TIẾN BỘ) ---
router.get('/milestones', (req, res) => {
  try {
    const { student_id } = req.query;
    let sql = `
      SELECT m.*, s.full_name as student_name, s.student_code
      FROM milestones m
      JOIN students s ON m.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (student_id) { sql += ' AND m.student_id = ?'; params.push(String(student_id)); }
    sql += ' ORDER BY m.date DESC, m.created_at DESC';

    const items = query(sql, params);
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/milestones', (req, res) => {
  try {
    const { student_id, date, title, description } = req.body;
    if (!student_id || !date || !title) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin tiến bộ.' });
    }

    const id = `mil_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      'INSERT INTO milestones (id, student_id, date, title, description) VALUES (?, ?, ?, ?, ?)',
      [id, student_id, date, title, description || '']
    );

    const created = queryOne('SELECT * FROM milestones WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã ghi nhận khoảnh khắc tiến bộ! 🌟' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/milestones/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM milestones WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa khoảnh khắc tiến bộ.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- INTERVENTIONS (BIỆN PHÁP ĐÃ THỬ) ---
router.get('/interventions', (req, res) => {
  try {
    const { student_id } = req.query;
    let sql = `
      SELECT i.*, s.full_name as student_name, s.student_code
      FROM interventions i
      JOIN students s ON i.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (student_id) { sql += ' AND i.student_id = ?'; params.push(String(student_id)); }
    sql += ' ORDER BY i.date DESC';

    const items = query(sql, params);
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/interventions', (req, res) => {
  try {
    const { student_id, date, issue, method, result, effectiveness } = req.body;
    if (!student_id || !date || !issue || !method) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin biện pháp can thiệp.' });
    }

    const id = `int_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      'INSERT INTO interventions (id, student_id, date, issue, method, result, effectiveness) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, student_id, date, issue, method, result || '', Number(effectiveness) || 3]
    );

    const created = queryOne('SELECT * FROM interventions WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã lưu biện pháp giáo dục.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/interventions/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM interventions WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa biện pháp.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- PARENT CONTACTS (LIÊN HỆ PHỤ HUYNH) ---
router.get('/parent-contacts', (req, res) => {
  try {
    const { student_id } = req.query;
    let sql = `
      SELECT pc.*, s.full_name as student_name, s.student_code
      FROM parent_contacts pc
      JOIN students s ON pc.student_id = s.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (student_id) { sql += ' AND pc.student_id = ?'; params.push(String(student_id)); }
    sql += ' ORDER BY pc.date DESC';

    const items = query(sql, params);
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/parent-contacts', (req, res) => {
  try {
    const { student_id, date, contact_person, channel, content, follow_up } = req.body;
    if (!student_id || !date || !contact_person || !content) {
      return res.status(400).json({ success: false, error: 'Thiếu thông tin liên hệ phụ huynh.' });
    }

    const id = `pc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      'INSERT INTO parent_contacts (id, student_id, date, contact_person, channel, content, follow_up) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, student_id, date, contact_person, channel || 'phone', content, follow_up || '']
    );

    const created = queryOne('SELECT * FROM parent_contacts WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã lưu lịch sử liên hệ phụ huynh.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/parent-contacts/:id', (req, res) => {
  try {
    const { id } = req.params;
    run('DELETE FROM parent_contacts WHERE id = ?', [id]);
    res.json({ success: true, message: 'Đã xóa lịch sử liên hệ.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
