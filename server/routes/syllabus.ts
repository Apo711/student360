import express from 'express';
import multer from 'multer';
import { query, run } from '../db/database.js';
import { parseFptSyllabusExcel, SUBJECT_MAP } from '../utils/excelParser.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });

/**
 * GET /api/syllabus - List all syllabus sessions, grouped/filtered
 */
router.get('/', (req, res) => {
  try {
    const { subject_code, week } = req.query;
    let sql = 'SELECT * FROM syllabus WHERE 1=1';
    const params: any[] = [];

    if (subject_code) {
      sql += ' AND subject_code = ?';
      params.push(String(subject_code).toUpperCase());
    }
    if (week) {
      sql += ' AND week_number = ?';
      params.push(Number(week));
    }

    sql += ' ORDER BY subject_code ASC, session_number ASC';
    const items = query(sql, params);
    res.json({ success: true, data: items });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/syllabus/subjects - Get distinct list of imported subjects
 */
router.get('/subjects', (req, res) => {
  try {
    const subjects = query<any>(`
      SELECT 
        subject_code, 
        subject_name, 
        COUNT(*) as total_sessions, 
        MAX(week_number) as max_week,
        MIN(week_number) as min_week
      FROM syllabus
      GROUP BY subject_code, subject_name
      ORDER BY subject_name ASC
    `);
    res.json({ success: true, data: subjects });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/syllabus/import-excel - Upload FPT Syllabus Excel file
 */
router.post('/import-excel', upload.single('file'), (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, error: 'Vui lòng chọn file Syllabus Excel.' });
    }

    const result = parseFptSyllabusExcel(req.file.buffer);
    res.json({ success: true, report: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/syllabus/:subjectCode - Remove syllabus of a specific subject
 */
router.delete('/:subjectCode', (req, res) => {
  try {
    const { subjectCode } = req.params;
    run('DELETE FROM syllabus WHERE subject_code = ?', [subjectCode.toUpperCase()]);
    res.json({ success: true, message: `Đã xóa phân phối chương trình môn ${subjectCode}.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
