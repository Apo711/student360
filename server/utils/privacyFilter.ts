export interface StudentEducationalProfile {
  studentCode: string;
  name: string;
  gender?: string;
  birthYear?: string;
  strongSubjects?: string;
  supportNeededSubjects?: string;
  favoriteSubjects?: string;
  interests?: string;
  personalityTraits?: string;
  semesterGoals?: string;
  yearlyGoals?: string;
  stats: {
    speechCount: number;
    warningCount: number;
    positiveCount: number;
    uniformIssueCount: number;
    suppliesIssueCount: number;
    absentExcusedCount: number;
    absentUnexcusedCount: number;
    lateCount: number;
    earlyLeaveCount: number;
  };
  academicNotes: Array<{ date: string; subject: string; notes: string }>;
  worksheetScores: Array<{ title: string; score: number; maxScore: number; date: string }>;
  milestones: Array<{ date: string; title: string; description: string }>;
  interventions: Array<{ date: string; issue: string; method: string; result: string; effectiveness: number }>;
  recentLogs: Array<{ date: string; type: string; count: number; notes: string }>;
}

/**
 * Strips PII (phone numbers, parent details, health records, bus details)
 * and aggregates safe pedagogical data for AI analysis.
 */
export function sanitizeForAi(student: any, relatedData: {
  academicNotes: any[];
  worksheetScores: any[];
  milestones: any[];
  interventions: any[];
  quickLogs: any[];
  attendance: any[];
}): StudentEducationalProfile {
  let birthYear = '';
  if (student.birth_date) {
    const match = student.birth_date.match(/\d{4}/);
    if (match) birthYear = match[0];
  }

  const stats = {
    speechCount: 0,
    warningCount: 0,
    positiveCount: 0,
    uniformIssueCount: 0,
    suppliesIssueCount: 0,
    absentExcusedCount: 0,
    absentUnexcusedCount: 0,
    lateCount: 0,
    earlyLeaveCount: 0,
  };

  (relatedData.quickLogs || []).forEach((l) => {
    const c = l.count || 1;
    if (l.log_type === 'phat_bieu') stats.speechCount += c;
    if (l.log_type === 'bi_nhac') stats.warningCount += c;
    if (l.log_type === 'tich_cuc') stats.positiveCount += c;
    if (l.log_type === 'dong_phuc') stats.uniformIssueCount += c;
    if (l.log_type === 'do_dung') stats.suppliesIssueCount += c;
  });

  (relatedData.attendance || []).forEach((a) => {
    if (a.status === 'vang_co_phep') stats.absentExcusedCount++;
    if (a.status === 'vang_khong_phep') stats.absentUnexcusedCount++;
    if (a.status === 'di_tre') stats.lateCount++;
    if (a.status === 've_som') stats.earlyLeaveCount++;
  });

  return {
    studentCode: student.student_code,
    name: student.full_name,
    gender: student.gender,
    birthYear,
    strongSubjects: student.strong_subjects,
    supportNeededSubjects: student.support_needed_subjects,
    favoriteSubjects: student.favorite_subjects,
    interests: student.interests,
    personalityTraits: student.personality_traits,
    semesterGoals: student.semester_goals,
    yearlyGoals: student.yearly_goals,
    stats,
    academicNotes: (relatedData.academicNotes || []).map((n) => ({
      date: n.date,
      subject: n.subject_code || '',
      notes: n.notes,
    })),
    worksheetScores: (relatedData.worksheetScores || []).map((w) => ({
      title: w.title || 'Phiếu bài tập',
      score: w.score,
      maxScore: w.max_score || 10,
      date: w.date || '',
    })),
    milestones: (relatedData.milestones || []).map((m) => ({
      date: m.date,
      title: m.title,
      description: m.description,
    })),
    interventions: (relatedData.interventions || []).map((i) => ({
      date: i.date,
      issue: i.issue,
      method: i.method,
      result: i.result,
      effectiveness: i.effectiveness,
    })),
    recentLogs: (relatedData.quickLogs || []).slice(0, 20).map((l) => ({
      date: l.date,
      type: l.log_type,
      count: l.count,
      notes: l.notes || '',
    })),
  };
}
