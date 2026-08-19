// STUDENT360 TypeScript Type Definitions

export type NavTab =
  | 'dashboard'
  | 'students'
  | 'teaching'
  | 'quick_logs'
  | 'attendance'
  | 'seating'
  | 'worksheets'
  | 'weekend'
  | 'ai_chat'
  | 'backup';

export interface Parent {
  id: string;
  student_id: string;
  role: 'father' | 'mother' | 'guardian';
  full_name: string;
  avatar?: string;
  phone: string;
  job?: string;
}

export interface Student {
  id: string;
  student_code: string;
  full_name: string;
  avatar?: string;
  birth_date?: string;
  gender?: string;
  health_notes?: string;
  pickup_person?: string;
  pickup_phone?: string;
  is_bus?: number | boolean;
  bus_info?: string;
  interests?: string;
  personality_traits?: string;
  favorite_subjects?: string;
  strong_subjects?: string;
  support_needed_subjects?: string;
  semester_goals?: string;
  yearly_goals?: string;
  created_at?: string;
  updated_at?: string;
  parents?: Parent[];
  speech_count?: number;
  warning_count?: number;
  milestone_count?: number;
  attendance_issue_count?: number;
}

export interface TimelineItem {
  id: string;
  category: 'quick_log' | 'attendance' | 'academic' | 'score' | 'milestone' | 'intervention' | 'parent_contact';
  typeLabel: string;
  log_type?: string;
  status?: string;
  date: string;
  title: string;
  description: string;
  score?: number;
  maxScore?: number;
  createdAt: string;
}

export interface StudentDetail extends Student {
  parents: Parent[];
  academicNotes: AcademicNote[];
  attendance: AttendanceException[];
  quickLogs: QuickLog[];
  milestones: Milestone[];
  interventions: Intervention[];
  parentContacts: ParentContact[];
  worksheetScores: WorksheetScoreDetail[];
  timeline: TimelineItem[];
}

export interface SyllabusItem {
  id: string;
  subject_code: string;
  subject_name: string;
  session_number: number;
  topic?: string;
  lesson_name: string;
  week_number: number;
  term?: string;
  grade?: string;
  style?: string;
}

export interface SubjectSummary {
  subject_code: string;
  subject_name: string;
  total_sessions: number;
  max_week: number;
  min_week: number;
}

export interface LessonSession {
  id: string;
  date: string;
  subject_code: string;
  subject_name: string;
  lesson_name: string;
  session_number: number;
  notes?: string;
  created_at?: string;
}

export type QuickLogType = 'phat_bieu' | 'bi_nhac' | 'tich_cuc' | 'dong_phuc' | 'do_dung';

export interface QuickLog {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  lesson_session_id?: string;
  subject_name?: string;
  lesson_name?: string;
  session_number?: number;
  log_type: QuickLogType;
  count: number;
  notes?: string;
  created_at: string;
}

export type AttendanceStatus = 'vang_co_phep' | 'vang_khong_phep' | 'vang_tiet' | 'di_tre' | 've_som';

export interface AttendanceException {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
  created_at: string;
}

export interface AcademicNote {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  lesson_session_id?: string;
  subject_code?: string;
  notes: string;
  created_at: string;
}

export interface Milestone {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  title: string;
  description: string;
  created_at: string;
}

export interface Intervention {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  issue: string;
  method: string;
  result: string;
  effectiveness: number; // 1 to 5
  created_at: string;
}

export interface ParentContact {
  id: string;
  student_id: string;
  student_name?: string;
  student_code?: string;
  date: string;
  contact_person: string;
  channel: 'phone' | 'zalo' | 'direct' | 'email' | 'other';
  content: string;
  follow_up?: string;
  created_at: string;
}

export interface Worksheet {
  id: string;
  title: string;
  subject_code: string;
  week_number: number;
  date: string;
  file_url: string;
  file_name: string;
  max_score: number;
  scored_count?: number;
  avg_score?: number;
  highest_score?: number;
  lowest_score?: number;
  created_at: string;
}

export interface WorksheetScoreDetail {
  id: string;
  worksheet_id: string;
  student_id: string;
  score: number;
  max_score: number;
  notes?: string;
  worksheet_title?: string;
  subject_code?: string;
  week_number?: number;
  worksheet_date?: string;
  created_at: string;
}

export interface StudentWorksheetScoreRow {
  student_id: string;
  student_code: string;
  student_name: string;
  score_id?: string;
  score?: number | null;
  max_score?: number;
  notes?: string;
}

export interface SeatingPosition {
  id: string;
  student_id: string;
  full_name: string;
  student_code: string;
  avatar?: string;
  gender?: string;
  row_index: number;
  col_index: number;
}

export interface DashboardMetrics {
  totalStudents: number;
  lessonsCount: number;
  attendanceExceptionCount: number;
  quickLogCount: number;
  speechCount: number;
  warningCount: number;
  positiveCount: number;
  uniformCount: number;
  suppliesCount: number;
  milestonesCount: number;
}

export interface ActivityItem {
  id: string;
  category: string;
  logType?: string;
  studentName: string;
  studentCode: string;
  title: string;
  notes?: string;
  time: string;
}

export interface WeekendSummary {
  totalSessions: number;
  totalSpeech: number;
  totalWarnings: number;
  totalPositive: number;
  totalAbsences: number;
  totalLates: number;
  totalMilestones: number;
  totalParentContacts: number;
}

export interface WeekendGroups {
  positiveSpeech: any[];
  needsObservation: any[];
  progress: any[];
  attendanceAlert: any[];
}

export interface SearchResultItem {
  type: 'student' | 'worksheet' | 'syllabus' | 'milestone' | 'quick_log';
  id?: string;
  studentId?: string;
  title: string;
  subtitle: string;
  details?: string;
}

export interface ImportReport {
  newStudents: number;
  duplicateCodes: number;
  supplemented: number;
  skipped: number;
  errors: string[];
  details: Array<{
    code: string;
    name: string;
    action: 'created' | 'supplemented' | 'skipped' | 'error';
    reason?: string;
  }>;
}
