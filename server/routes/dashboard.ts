import express from 'express';
import { query, queryOne } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/dashboard/today - High-priority dashboard stats for today
 */
router.get('/today', (req, res) => {
  try {
    const today = req.query.date ? String(req.query.date) : new Date().toISOString().slice(0, 10);

    const totalStudents = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM students')?.count || 0;
    const lessonsTaughtToday = query<any>('SELECT * FROM lesson_sessions WHERE date = ? ORDER BY created_at ASC', [today]);
    const attendanceExceptionsToday = query<any>(`
      SELECT a.*, s.full_name as student_name, s.student_code
      FROM attendance_exceptions a
      JOIN students s ON a.student_id = s.id
      WHERE a.date = ?
      ORDER BY a.created_at DESC
    `, [today]);

    const quickLogsToday = query<any>(`
      SELECT q.*, s.full_name as student_name, s.student_code
      FROM quick_logs q
      JOIN students s ON q.student_id = s.id
      WHERE q.date = ?
      ORDER BY q.created_at DESC
    `, [today]);

    const milestonesToday = query<any>(`
      SELECT m.*, s.full_name as student_name, s.student_code
      FROM milestones m
      JOIN students s ON m.student_id = s.id
      WHERE m.date = ?
      ORDER BY m.created_at DESC
    `, [today]);

    // Breakdown quick log counts
    let speechCount = 0;
    let warningCount = 0;
    let positiveCount = 0;
    let uniformCount = 0;
    let suppliesCount = 0;

    quickLogsToday.forEach((l) => {
      const c = l.count || 1;
      if (l.log_type === 'phat_bieu') speechCount += c;
      if (l.log_type === 'bi_nhac') warningCount += c;
      if (l.log_type === 'tich_cuc') positiveCount += c;
      if (l.log_type === 'dong_phuc') uniformCount += c;
      if (l.log_type === 'do_dung') suppliesCount += c;
    });

    // Recent activities (last 15 actions)
    const recentActivities: any[] = [];

    quickLogsToday.slice(0, 10).forEach((q) => {
      let title = '';
      if (q.log_type === 'phat_bieu') title = `Phát biểu (${q.count} lần)`;
      else if (q.log_type === 'bi_nhac') title = `Bị nhắc nhở (${q.count} lần)`;
      else if (q.log_type === 'tich_cuc') title = `Hành động tích cực`;
      else if (q.log_type === 'dong_phuc') title = `Lưu ý đồng phục`;
      else if (q.log_type === 'do_dung') title = `Thiếu đồ dùng`;

      recentActivities.push({
        id: q.id,
        category: 'quick_log',
        logType: q.log_type,
        studentName: q.student_name,
        studentCode: q.student_code,
        title,
        notes: q.notes,
        time: q.created_at,
      });
    });

    attendanceExceptionsToday.forEach((a) => {
      let statusStr = 'Vắng';
      if (a.status === 'vang_co_phep') statusStr = 'Vắng có phép';
      if (a.status === 'vang_khong_phep') statusStr = 'Vắng không phép';
      if (a.status === 'di_tre') statusStr = 'Đi học trễ';
      if (a.status === 've_som') statusStr = 'Về sớm';

      recentActivities.push({
        id: a.id,
        category: 'attendance',
        studentName: a.student_name,
        studentCode: a.student_code,
        title: `Ngoại lệ chuyên cần: ${statusStr}`,
        notes: a.notes,
        time: a.created_at,
      });
    });

    milestonesToday.forEach((m) => {
      recentActivities.push({
        id: m.id,
        category: 'milestone',
        studentName: m.student_name,
        studentCode: m.student_code,
        title: `🌟 Tiến bộ: ${m.title}`,
        notes: m.description,
        time: m.created_at,
      });
    });

    recentActivities.sort((a, b) => b.time.localeCompare(a.time));

    res.json({
      success: true,
      date: today,
      metrics: {
        totalStudents,
        lessonsCount: lessonsTaughtToday.length,
        attendanceExceptionCount: attendanceExceptionsToday.length,
        quickLogCount: quickLogsToday.length,
        speechCount,
        warningCount,
        positiveCount,
        uniformCount,
        suppliesCount,
        milestonesCount: milestonesToday.length,
      },
      lessons: lessonsTaughtToday,
      attendanceExceptions: attendanceExceptionsToday,
      recentActivities: recentActivities.slice(0, 15),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/dashboard/weekend - Weekend / Period analysis & pedagogical groupings
 */
router.get('/weekend', (req, res) => {
  try {
    const { from_date, to_date, week } = req.query;

    let dateFilter = '1=1';
    const params: any[] = [];

    if (from_date && to_date) {
      dateFilter = 'date >= ? AND date <= ?';
      params.push(String(from_date), String(to_date));
    } else if (from_date) {
      dateFilter = 'date >= ?';
      params.push(String(from_date));
    }

    // Sessions count
    const totalSessions = queryOne<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM lesson_sessions WHERE ${dateFilter}`,
      params
    )?.cnt || 0;

    // Aggregated Student Performance
    const studentAggregates = query<any>(`
      SELECT 
        s.id as student_id,
        s.full_name,
        s.student_code,
        s.avatar,
        (SELECT COALESCE(SUM(count), 0) FROM quick_logs q WHERE q.student_id = s.id AND q.log_type = 'phat_bieu' AND (${dateFilter})) as speech_count,
        (SELECT COALESCE(SUM(count), 0) FROM quick_logs q WHERE q.student_id = s.id AND q.log_type = 'bi_nhac' AND (${dateFilter})) as warning_count,
        (SELECT COALESCE(SUM(count), 0) FROM quick_logs q WHERE q.student_id = s.id AND q.log_type = 'tich_cuc' AND (${dateFilter})) as positive_count,
        (SELECT COUNT(*) FROM attendance_exceptions a WHERE a.student_id = s.id AND a.status IN ('vang_co_phep', 'vang_khong_phep') AND (${dateFilter})) as absent_count,
        (SELECT COUNT(*) FROM attendance_exceptions a WHERE a.student_id = s.id AND a.status = 'di_tre' AND (${dateFilter})) as late_count,
        (SELECT COUNT(*) FROM milestones m WHERE m.student_id = s.id AND (${dateFilter})) as milestone_count,
        (SELECT COUNT(*) FROM parent_contacts pc WHERE pc.student_id = s.id AND (${dateFilter})) as parent_contact_count
      FROM students s
      ORDER BY s.full_name ASC
    `, [...params, ...params, ...params, ...params, ...params, ...params, ...params]);

    // Overall metrics
    let totalSpeech = 0;
    let totalWarnings = 0;
    let totalPositive = 0;
    let totalAbsences = 0;
    let totalLates = 0;
    let totalMilestones = 0;
    let totalParentContacts = 0;

    studentAggregates.forEach((sa) => {
      totalSpeech += sa.speech_count;
      totalWarnings += sa.warning_count;
      totalPositive += sa.positive_count;
      totalAbsences += sa.absent_count;
      totalLates += sa.late_count;
      totalMilestones += sa.milestone_count;
      totalParentContacts += sa.parent_contact_count;
    });

    // Categorized Groups (constructive pedagogical focus)
    const positiveSpeechGroup = studentAggregates
      .filter((s) => s.speech_count >= 3 || s.positive_count >= 2)
      .sort((a, b) => b.speech_count + b.positive_count - (a.speech_count + a.positive_count));

    const needsObservationGroup = studentAggregates
      .filter((s) => s.warning_count >= 2)
      .sort((a, b) => b.warning_count - a.warning_count);

    const progressGroup = studentAggregates
      .filter((s) => s.milestone_count >= 1)
      .sort((a, b) => b.milestone_count - a.milestone_count);

    const attendanceAlertGroup = studentAggregates
      .filter((s) => s.absent_count >= 1 || s.late_count >= 2)
      .sort((a, b) => b.absent_count + b.late_count - (a.absent_count + a.late_count));

    res.json({
      success: true,
      summary: {
        totalSessions,
        totalSpeech,
        totalWarnings,
        totalPositive,
        totalAbsences,
        totalLates,
        totalMilestones,
        totalParentContacts,
      },
      groups: {
        positiveSpeech: positiveSpeechGroup,
        needsObservation: needsObservationGroup,
        progress: progressGroup,
        attendanceAlert: attendanceAlertGroup,
      },
      allStudents: studentAggregates,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
