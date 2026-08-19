import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { query, queryOne, run, transaction } from '../db/database.js';

const router = express.Router();

const worksheetStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(process.cwd(), 'uploads', 'worksheets');
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
    const safeName = `worksheet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`;
    cb(null, safeName);
  },
});

const uploadPdf = multer({
  storage: worksheetStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

/**
 * GET /api/worksheets - List all worksheets with summary stats
 */
router.get('/', (req, res) => {
  try {
    const worksheets = query<any>(`
      SELECT w.*,
        (SELECT COUNT(*) FROM worksheet_scores ws WHERE ws.worksheet_id = w.id) as scored_count,
        (SELECT AVG(ws.score) FROM worksheet_scores ws WHERE ws.worksheet_id = w.id) as avg_score,
        (SELECT MAX(ws.score) FROM worksheet_scores ws WHERE ws.worksheet_id = w.id) as highest_score,
        (SELECT MIN(ws.score) FROM worksheet_scores ws WHERE ws.worksheet_id = w.id) as lowest_score
      FROM worksheets w
      ORDER BY w.date DESC, w.created_at DESC
    `);
    res.json({ success: true, data: worksheets });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/worksheets - Upload new worksheet PDF
 */
router.post('/', uploadPdf.single('file'), (req, res) => {
  try {
    const { title, subject_code, week_number, date, max_score } = req.body;
    if (!title || !subject_code) {
      return res.status(400).json({ success: false, error: 'Tiêu đề và Môn học là bắt buộc.' });
    }

    const fileUrl = req.file ? `/uploads/worksheets/${req.file.filename}` : '';
    const fileName = req.file ? req.file.originalname : 'Phiếu bài tập';

    const id = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    run(
      `INSERT INTO worksheets (id, title, subject_code, week_number, date, file_url, file_name, max_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        String(title).trim(),
        String(subject_code).trim().toUpperCase(),
        Number(week_number) || 1,
        date || new Date().toISOString().slice(0, 10),
        fileUrl,
        fileName,
        Number(max_score) || 10.0,
      ]
    );

    const created = queryOne('SELECT * FROM worksheets WHERE id = ?', [id]);
    res.json({ success: true, data: created, message: 'Đã tạo phiếu bài tập.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/worksheets/:id/scores - Get all students with their score for this worksheet
 */
router.get('/:id/scores', (req, res) => {
  try {
    const { id } = req.params;
    const worksheet = queryOne<any>('SELECT * FROM worksheets WHERE id = ?', [id]);
    if (!worksheet) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy phiếu bài tập.' });
    }

    const students = query<any>(`
      SELECT 
        s.id as student_id,
        s.student_code,
        s.full_name as student_name,
        ws.id as score_id,
        ws.score,
        ws.max_score,
        ws.notes
      FROM students s
      LEFT JOIN worksheet_scores ws ON ws.student_id = s.id AND ws.worksheet_id = ?
      ORDER BY s.full_name ASC
    `, [id]);

    res.json({ success: true, worksheet, data: students });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/worksheets/:id/scores - Bulk save/update scores for the class
 */
router.post('/:id/scores', (req, res) => {
  try {
    const { id } = req.params;
    const { scores } = req.body; // Array of { student_id, score, max_score, notes }

    if (!Array.isArray(scores)) {
      return res.status(400).json({ success: false, error: 'Danh sách điểm không hợp lệ.' });
    }

    transaction(() => {
      scores.forEach((item: any) => {
        if (!item.student_id) return;
        if (item.score === null || item.score === undefined || item.score === '') {
          // If empty, delete score if existed
          run('DELETE FROM worksheet_scores WHERE worksheet_id = ? AND student_id = ?', [id, item.student_id]);
          return;
        }

        const scoreNum = Number(item.score);
        if (isNaN(scoreNum)) return;

        const maxScoreNum = Number(item.max_score) || 10.0;
        const notes = item.notes ? String(item.notes).trim() : '';

        const existing = queryOne<any>(
          'SELECT id FROM worksheet_scores WHERE worksheet_id = ? AND student_id = ?',
          [id, item.student_id]
        );

        if (existing) {
          run('UPDATE worksheet_scores SET score = ?, max_score = ?, notes = ? WHERE id = ?', [
            scoreNum,
            maxScoreNum,
            notes,
            existing.id,
          ]);
        } else {
          const scoreId = `wss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          run(
            'INSERT INTO worksheet_scores (id, worksheet_id, student_id, score, max_score, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [scoreId, id, item.student_id, scoreNum, maxScoreNum, notes]
          );
        }
      });
    });

    res.json({ success: true, message: 'Đã lưu điểm phiếu bài tập cho cả lớp.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/worksheets/:id - Delete worksheet, scores, and PDF file
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const ws = queryOne<any>('SELECT file_url FROM worksheets WHERE id = ?', [id]);
    if (ws && ws.file_url) {
      const filePath = path.join(process.cwd(), ws.file_url.replace(/^\//, ''));
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
      }
    }

    transaction(() => {
      run('DELETE FROM worksheet_scores WHERE worksheet_id = ?', [id]);
      run('DELETE FROM worksheets WHERE id = ?', [id]);
    });

    res.json({ success: true, message: 'Đã xóa phiếu bài tập.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
