import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { query, queryOne, run, transaction } from '../db/database.js';
import { parseStudentsExcel } from '../utils/excelParser.js';

const router = express.Router();

// Configure multer for student excel & avatar uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(process.cwd(), 'uploads', 'students');
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeName = `avatar_${req.params.id}_${Date.now()}${ext}`;
    cb(null, safeName);
  },
});
const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file ảnh.'));
    }
  },
});

/**
 * GET /api/students - List all students with parent info & summary counters
 */
router.get('/', (req, res) => {
  try {
    const students = query<any>(`
      SELECT s.*, 
        (SELECT json_group_array(json_object('id', p.id, 'role', p.role, 'full_name', p.full_name, 'phone', p.phone, 'job', p.job))
         FROM parents p WHERE p.student_id = s.id) as parents_json,
        (SELECT COUNT(*) FROM quick_logs q WHERE q.student_id = s.id AND q.log_type = 'phat_bieu') as speech_count,
        (SELECT COUNT(*) FROM quick_logs q WHERE q.student_id = s.id AND q.log_type = 'bi_nhac') as warning_count,
        (SELECT COUNT(*) FROM milestones m WHERE m.student_id = s.id) as milestone_count,
        (SELECT COUNT(*) FROM attendance_exceptions a WHERE a.student_id = s.id) as attendance_issue_count
      FROM students s
      ORDER BY s.full_name ASC
    `);

    const formatted = students.map((s) => ({
      ...s,
      parents: s.parents_json ? JSON.parse(s.parents_json) : [],
    }));

    res.json({ success: true, data: formatted });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/students/:id - 360° Profile with full timeline & records
 */
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const student = queryOne<any>('SELECT * FROM students WHERE id = ?', [id]);
    if (!student) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy học sinh.' });
    }

    const parents = query<any>('SELECT * FROM parents WHERE student_id = ? ORDER BY role ASC', [id]);
    const academicNotes = query<any>('SELECT * FROM academic_updates WHERE student_id = ? ORDER BY date DESC', [id]);
    const attendance = query<any>('SELECT * FROM attendance_exceptions WHERE student_id = ? ORDER BY date DESC', [id]);
    const quickLogs = query<any>(`
      SELECT q.*, l.subject_name, l.lesson_name, l.session_number
      FROM quick_logs q
      LEFT JOIN lesson_sessions l ON q.lesson_session_id = l.id
      WHERE q.student_id = ?
      ORDER BY q.date DESC, q.created_at DESC
    `, [id]);
    const milestones = query<any>('SELECT * FROM milestones WHERE student_id = ? ORDER BY date DESC', [id]);
    const interventions = query<any>('SELECT * FROM interventions WHERE student_id = ? ORDER BY date DESC', [id]);
    const parentContacts = query<any>('SELECT * FROM parent_contacts WHERE student_id = ? ORDER BY date DESC', [id]);
    const worksheetScores = query<any>(`
      SELECT ws.*, w.title as worksheet_title, w.subject_code, w.week_number, w.date as worksheet_date
      FROM worksheet_scores ws
      JOIN worksheets w ON ws.worksheet_id = w.id
      WHERE ws.student_id = ?
      ORDER BY w.date DESC
    `, [id]);

    // Build unified chronological timeline
    const timeline: any[] = [];

    quickLogs.forEach((q) => {
      let title = '';
      let typeLabel = '';
      if (q.log_type === 'phat_bieu') { title = `Phát biểu xây dựng bài (${q.count} lần)`; typeLabel = 'Hành vi'; }
      else if (q.log_type === 'bi_nhac') { title = `Nhắc nhở trong giờ (${q.count} lần)`; typeLabel = 'Hành vi'; }
      else if (q.log_type === 'tich_cuc') { title = `Hành động tích cực / giúp đỡ bạn`; typeLabel = 'Hành vi'; }
      else if (q.log_type === 'dong_phuc') { title = `Lưu ý đồng phục`; typeLabel = 'Hành vi'; }
      else if (q.log_type === 'do_dung') { title = `Thiếu / quên đồ dùng học tập`; typeLabel = 'Hành vi'; }

      timeline.push({
        id: q.id,
        category: 'quick_log',
        typeLabel,
        log_type: q.log_type,
        date: q.date,
        title,
        description: q.notes || (q.lesson_name ? `Tiết: ${q.lesson_name}` : ''),
        createdAt: q.created_at,
      });
    });

    attendance.forEach((a) => {
      let statusLabel = '';
      if (a.status === 'vang_co_phep') statusLabel = 'Vắng có phép';
      else if (a.status === 'vang_khong_phep') statusLabel = 'Vắng không phép';
      else if (a.status === 'vang_tiet') statusLabel = 'Vắng tiết';
      else if (a.status === 'di_tre') statusLabel = 'Đi học trễ';
      else if (a.status === 've_som') statusLabel = 'Về sớm';

      timeline.push({
        id: a.id,
        category: 'attendance',
        typeLabel: 'Chuyên cần',
        date: a.date,
        title: `Ngoại lệ chuyên cần: ${statusLabel}`,
        description: a.notes || '',
        status: a.status,
        createdAt: a.created_at,
      });
    });

    academicNotes.forEach((an) => {
      timeline.push({
        id: an.id,
        category: 'academic',
        typeLabel: 'Học tập',
        date: an.date,
        title: `Nhận xét học tập${an.subject_code ? ` [${an.subject_code}]` : ''}`,
        description: an.notes,
        createdAt: an.created_at,
      });
    });

    worksheetScores.forEach((ws) => {
      timeline.push({
        id: ws.id,
        category: 'score',
        typeLabel: 'Điểm số',
        date: ws.worksheet_date || ws.created_at.slice(0, 10),
        title: `Phiếu bài tập: ${ws.worksheet_title}`,
        description: `Điểm: ${ws.score}/${ws.max_score}${ws.notes ? ` — ${ws.notes}` : ''}`,
        score: ws.score,
        maxScore: ws.max_score,
        createdAt: ws.created_at,
      });
    });

    milestones.forEach((m) => {
      timeline.push({
        id: m.id,
        category: 'milestone',
        typeLabel: 'Tiến bộ',
        date: m.date,
        title: `🌟 Tiến bộ: ${m.title}`,
        description: m.description,
        createdAt: m.created_at,
      });
    });

    interventions.forEach((iv) => {
      timeline.push({
        id: iv.id,
        category: 'intervention',
        typeLabel: 'Học tập',
        date: iv.date,
        title: `Biện pháp can thiệp: ${iv.issue}`,
        description: `Biện pháp: ${iv.method}\nKết quả: ${iv.result}\nHiệu quả: ${iv.effectiveness}/5 ⭐`,
        createdAt: iv.created_at,
      });
    });

    parentContacts.forEach((pc) => {
      timeline.push({
        id: pc.id,
        category: 'parent_contact',
        typeLabel: 'Phụ huynh',
        date: pc.date,
        title: `Trao đổi với ${pc.contact_person} (qua ${pc.channel})`,
        description: pc.content + (pc.follow_up ? `\nTheo dõi tiếp: ${pc.follow_up}` : ''),
        createdAt: pc.created_at,
      });
    });

    // Sort timeline descending by date and time
    timeline.sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

    res.json({
      success: true,
      data: {
        ...student,
        parents,
        academicNotes,
        attendance,
        quickLogs,
        milestones,
        interventions,
        parentContacts,
        worksheetScores,
        timeline,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/students - Create single student
 */
router.post('/', (req, res) => {
  try {
    const {
      student_code,
      full_name,
      birth_date,
      gender,
      health_notes,
      pickup_person,
      pickup_phone,
      is_bus,
      bus_info,
      interests,
      personality_traits,
      favorite_subjects,
      strong_subjects,
      support_needed_subjects,
      semester_goals,
      yearly_goals,
      father_name,
      father_phone,
      father_job,
      mother_name,
      mother_phone,
      mother_job,
    } = req.body;

    if (!student_code || !full_name) {
      return res.status(400).json({ success: false, error: 'Mã học sinh và Họ tên là bắt buộc.' });
    }

    const codeStr = String(student_code).trim();
    const existing = queryOne('SELECT id FROM students WHERE student_code = ?', [codeStr]);
    if (existing) {
      return res.status(400).json({ success: false, error: `Mã học sinh ${codeStr} đã tồn tại trong hệ thống.` });
    }

    const id = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    transaction(() => {
      run(
        `INSERT INTO students (
          id, student_code, full_name, birth_date, gender, health_notes,
          pickup_person, pickup_phone, is_bus, bus_info, interests,
          personality_traits, favorite_subjects, strong_subjects, support_needed_subjects,
          semester_goals, yearly_goals
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          codeStr,
          String(full_name).trim(),
          birth_date || '',
          gender || '',
          health_notes || '',
          pickup_person || '',
          pickup_phone || '',
          is_bus ? 1 : 0,
          bus_info || '',
          interests || '',
          personality_traits || '',
          favorite_subjects || '',
          strong_subjects || '',
          support_needed_subjects || '',
          semester_goals || '',
          yearly_goals || '',
        ]
      );

      if (father_name || father_phone || father_job) {
        const pId = `par_${Date.now()}_f`;
        run(
          'INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)',
          [pId, id, 'father', father_name || '', father_phone || '', father_job || '']
        );
      }

      if (mother_name || mother_phone || mother_job) {
        const pId = `par_${Date.now()}_m`;
        run(
          'INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)',
          [pId, id, 'mother', mother_name || '', mother_phone || '', mother_job || '']
        );
      }
    });

    res.json({ success: true, data: { id, student_code: codeStr, full_name } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PUT /api/students/:id - Update student & parents
 */
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const existing = queryOne<any>('SELECT * FROM students WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy học sinh.' });
    }

    // If student_code is changed, check uniqueness
    if (body.student_code && body.student_code !== existing.student_code) {
      const codeCheck = queryOne('SELECT id FROM students WHERE student_code = ? AND id != ?', [
        String(body.student_code).trim(),
        id,
      ]);
      if (codeCheck) {
        return res.status(400).json({ success: false, error: `Mã học sinh ${body.student_code} đã tồn tại.` });
      }
    }

    transaction(() => {
      run(
        `UPDATE students SET
          student_code = ?,
          full_name = ?,
          birth_date = ?,
          gender = ?,
          health_notes = ?,
          pickup_person = ?,
          pickup_phone = ?,
          is_bus = ?,
          bus_info = ?,
          interests = ?,
          personality_traits = ?,
          favorite_subjects = ?,
          strong_subjects = ?,
          support_needed_subjects = ?,
          semester_goals = ?,
          yearly_goals = ?,
          updated_at = datetime('now', 'localtime')
        WHERE id = ?`,
        [
          body.student_code !== undefined ? String(body.student_code).trim() : existing.student_code,
          body.full_name !== undefined ? String(body.full_name).trim() : existing.full_name,
          body.birth_date !== undefined ? body.birth_date : existing.birth_date,
          body.gender !== undefined ? body.gender : existing.gender,
          body.health_notes !== undefined ? body.health_notes : existing.health_notes,
          body.pickup_person !== undefined ? body.pickup_person : existing.pickup_person,
          body.pickup_phone !== undefined ? body.pickup_phone : existing.pickup_phone,
          body.is_bus !== undefined ? (body.is_bus ? 1 : 0) : existing.is_bus,
          body.bus_info !== undefined ? body.bus_info : existing.bus_info,
          body.interests !== undefined ? body.interests : existing.interests,
          body.personality_traits !== undefined ? body.personality_traits : existing.personality_traits,
          body.favorite_subjects !== undefined ? body.favorite_subjects : existing.favorite_subjects,
          body.strong_subjects !== undefined ? body.strong_subjects : existing.strong_subjects,
          body.support_needed_subjects !== undefined ? body.support_needed_subjects : existing.support_needed_subjects,
          body.semester_goals !== undefined ? body.semester_goals : existing.semester_goals,
          body.yearly_goals !== undefined ? body.yearly_goals : existing.yearly_goals,
          id,
        ]
      );

      // Handle parents updates
      if (body.father_name !== undefined || body.father_phone !== undefined || body.father_job !== undefined) {
        const father = queryOne<any>('SELECT id FROM parents WHERE student_id = ? AND role = ?', [id, 'father']);
        if (father) {
          run('UPDATE parents SET full_name = ?, phone = ?, job = ? WHERE id = ?', [
            body.father_name || '',
            body.father_phone || '',
            body.father_job || '',
            father.id,
          ]);
        } else if (body.father_name || body.father_phone || body.father_job) {
          run('INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)', [
            `par_${Date.now()}_f`,
            id,
            'father',
            body.father_name || '',
            body.father_phone || '',
            body.father_job || '',
          ]);
        }
      }

      if (body.mother_name !== undefined || body.mother_phone !== undefined || body.mother_job !== undefined) {
        const mother = queryOne<any>('SELECT id FROM parents WHERE student_id = ? AND role = ?', [id, 'mother']);
        if (mother) {
          run('UPDATE parents SET full_name = ?, phone = ?, job = ? WHERE id = ?', [
            body.mother_name || '',
            body.mother_phone || '',
            body.mother_job || '',
            mother.id,
          ]);
        } else if (body.mother_name || body.mother_phone || body.mother_job) {
          run('INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)', [
            `par_${Date.now()}_m`,
            id,
            'mother',
            body.mother_name || '',
            body.mother_phone || '',
            body.mother_job || '',
          ]);
        }
      }
    });

    res.json({ success: true, message: 'Đã cập nhật hồ sơ học sinh.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/students/quick-update - Batch update code & parent info directly
 */
router.post('/quick-update', (req, res) => {
  try {
    const { updates } = req.body;
    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, error: 'Không có dữ liệu cập nhật.' });
    }

    transaction(() => {
      updates.forEach((item: any) => {
        if (!item.id) return;
        const studentCode = item.student_code ? String(item.student_code).trim() : null;
        if (studentCode) {
          run('UPDATE students SET student_code = ?, updated_at = datetime("now", "localtime") WHERE id = ?', [
            studentCode,
            item.id,
          ]);
        }

        // Father
        const father = queryOne<any>('SELECT id FROM parents WHERE student_id = ? AND role = ?', [item.id, 'father']);
        if (father) {
          run('UPDATE parents SET full_name = ?, phone = ? WHERE id = ?', [
            item.father_name !== undefined ? item.father_name : '',
            item.father_phone !== undefined ? item.father_phone : '',
            father.id,
          ]);
        } else if (item.father_name || item.father_phone) {
          run('INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)', [
            `par_${Date.now()}_f_${Math.random().toString(36).slice(2, 5)}`,
            item.id,
            'father',
            item.father_name || '',
            item.father_phone || '',
            '',
          ]);
        }

        // Mother
        const mother = queryOne<any>('SELECT id FROM parents WHERE student_id = ? AND role = ?', [item.id, 'mother']);
        if (mother) {
          run('UPDATE parents SET full_name = ?, phone = ? WHERE id = ?', [
            item.mother_name !== undefined ? item.mother_name : '',
            item.mother_phone !== undefined ? item.mother_phone : '',
            mother.id,
          ]);
        } else if (item.mother_name || item.mother_phone) {
          run('INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)', [
            `par_${Date.now()}_m_${Math.random().toString(36).slice(2, 5)}`,
            item.id,
            'mother',
            item.mother_name || '',
            item.mother_phone || '',
            '',
          ]);
        }
      });
    });

    res.json({ success: true, message: `Đã lưu cập nhật cho ${updates.length} học sinh.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * DELETE /api/students/:id - Delete single student (cascades related records)
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    transaction(() => {
      run('DELETE FROM parents WHERE student_id = ?', [id]);
      run('DELETE FROM academic_updates WHERE student_id = ?', [id]);
      run('DELETE FROM attendance_exceptions WHERE student_id = ?', [id]);
      run('DELETE FROM quick_logs WHERE student_id = ?', [id]);
      run('DELETE FROM milestones WHERE student_id = ?', [id]);
      run('DELETE FROM interventions WHERE student_id = ?', [id]);
      run('DELETE FROM parent_contacts WHERE student_id = ?', [id]);
      run('DELETE FROM worksheet_scores WHERE student_id = ?', [id]);
      run('DELETE FROM seating_positions WHERE student_id = ?', [id]);
      run('DELETE FROM students WHERE id = ?', [id]);
    });
    res.json({ success: true, message: 'Đã xóa học sinh và toàn bộ lịch sử liên quan.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/students/bulk-delete - Bulk delete students by IDs
 */
router.post('/bulk-delete', (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, error: 'Chưa chọn học sinh để xóa.' });
    }

    transaction(() => {
      ids.forEach((id) => {
        run('DELETE FROM parents WHERE student_id = ?', [id]);
        run('DELETE FROM academic_updates WHERE student_id = ?', [id]);
        run('DELETE FROM attendance_exceptions WHERE student_id = ?', [id]);
        run('DELETE FROM quick_logs WHERE student_id = ?', [id]);
        run('DELETE FROM milestones WHERE student_id = ?', [id]);
        run('DELETE FROM interventions WHERE student_id = ?', [id]);
        run('DELETE FROM parent_contacts WHERE student_id = ?', [id]);
        run('DELETE FROM worksheet_scores WHERE student_id = ?', [id]);
        run('DELETE FROM seating_positions WHERE student_id = ?', [id]);
        run('DELETE FROM students WHERE id = ?', [id]);
      });
    });

    res.json({ success: true, message: `Đã xóa ${ids.length} học sinh và toàn bộ lịch sử liên quan.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/students/import-excel - Import student list Excel file
 */
router.post('/import-excel', upload.single('file'), (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, error: 'Vui lòng chọn file Excel.' });
    }

    const report = parseStudentsExcel(req.file.buffer);
    res.json({ success: true, report });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/students/:id/avatar - Upload student avatar photo
 */
router.post('/:id/avatar', uploadAvatar.single('avatar'), (req, res) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Vui lòng chọn ảnh.' });
    }
    const avatarUrl = `/uploads/students/${req.file.filename}`;
    run('UPDATE students SET avatar = ? WHERE id = ?', [avatarUrl, id]);
    res.json({ success: true, avatarUrl });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
