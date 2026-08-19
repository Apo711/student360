// STUDENT360 Frontend API Client

import {
  Student,
  StudentDetail,
  SyllabusItem,
  SubjectSummary,
  LessonSession,
  QuickLog,
  AttendanceException,
  Milestone,
  Intervention,
  ParentContact,
  Worksheet,
  StudentWorksheetScoreRow,
  SeatingPosition,
  DashboardMetrics,
  ActivityItem,
  WeekendSummary,
  WeekendGroups,
  SearchResultItem,
  ImportReport,
} from '../types';

const BASE_URL = '/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.error || json.message || 'Lỗi xử lý yêu cầu.');
  }
  return json;
}

export const api = {
  // Students
  getStudents: () => fetchJson<{ success: boolean; data: Student[] }>('/students'),
  getStudentDetail: (id: string) => fetchJson<{ success: boolean; data: StudentDetail }>(`/students/${id}`),
  createStudent: (data: Partial<Student> & Record<string, any>) =>
    fetchJson<{ success: boolean; data: { id: string } }>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateStudent: (id: string, data: Partial<Student> & Record<string, any>) =>
    fetchJson<{ success: boolean; message: string }>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteStudent: (id: string) =>
    fetchJson<{ success: boolean; message: string }>(`/students/${id}`, {
      method: 'DELETE',
    }),
  bulkDeleteStudents: (ids: string[]) =>
    fetchJson<{ success: boolean; message: string }>('/students/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  quickUpdateStudents: (updates: Array<{ id: string; student_code: string; father_name?: string; father_phone?: string; mother_name?: string; mother_phone?: string }>) =>
    fetchJson<{ success: boolean; message: string }>('/students/quick-update', {
      method: 'POST',
      body: JSON.stringify({ updates }),
    }),
  importStudentsExcel: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/students/import-excel`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi khi import file Excel.');
    return json as { success: boolean; report: ImportReport };
  },
  uploadAvatar: async (studentId: string, file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await fetch(`${BASE_URL}/students/${studentId}/avatar`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi khi tải ảnh lên.');
    return json as { success: boolean; avatarUrl: string };
  },

  // Syllabus
  getSyllabus: (subject_code?: string, week?: number) => {
    const params = new URLSearchParams();
    if (subject_code) params.set('subject_code', subject_code);
    if (week) params.set('week', String(week));
    return fetchJson<{ success: boolean; data: SyllabusItem[] }>(`/syllabus?${params.toString()}`);
  },
  getSyllabusSubjects: () => fetchJson<{ success: boolean; data: SubjectSummary[] }>('/syllabus/subjects'),
  importSyllabusExcel: async (file: File, defaultSubject?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (defaultSubject) formData.append('subject_code', defaultSubject);
    const res = await fetch(`${BASE_URL}/syllabus/import-excel`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi khi import Syllabus.');
    return json;
  },
  deleteSyllabusSubject: (subjectCode: string) =>
    fetchJson<{ success: boolean; message: string }>(`/syllabus/${subjectCode}`, { method: 'DELETE' }),

  // Lessons
  getLessons: (date?: string, subject_code?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (subject_code) params.set('subject_code', subject_code);
    return fetchJson<{ success: boolean; data: LessonSession[] }>(`/lessons?${params.toString()}`);
  },
  getLessonsByDate: (date: string) =>
    fetchJson<{ success: boolean; date: string; data: LessonSession[] }>(`/lessons/by-date?date=${encodeURIComponent(date)}`),
  createLesson: (data: { date: string; subject_code?: string; subject_name: string; lesson_name: string; session_number: number; notes?: string }) =>
    fetchJson<{ success: boolean; data: LessonSession; message: string }>('/lessons', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteLesson: (id: string) => fetchJson<{ success: boolean; message: string }>(`/lessons/${id}`, { method: 'DELETE' }),

  // Quick Logs
  getQuickLogs: (date?: string, student_id?: string, lesson_session_id?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (student_id) params.set('student_id', student_id);
    if (lesson_session_id) params.set('lesson_session_id', lesson_session_id);
    return fetchJson<{ success: boolean; data: QuickLog[] }>(`/quick-logs?${params.toString()}`);
  },
  createQuickLog: (data: { student_id: string; date: string; lesson_session_id?: string; log_type: string; count?: number; notes?: string }) =>
    fetchJson<{ success: boolean; data: QuickLog; message: string }>('/quick-logs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  createBulkQuickLogs: async (data: { student_ids: string[]; log_type: string; notes?: string; date: string }) => {
    // Record log for each student
    const promises = data.student_ids.map((sid) =>
      fetchJson<{ success: boolean; data: QuickLog; message: string }>('/quick-logs', {
        method: 'POST',
        body: JSON.stringify({
          student_id: sid,
          date: data.date,
          log_type: data.log_type,
          count: 1,
          notes: data.notes,
        }),
      })
    );
    return Promise.all(promises);
  },
  deleteQuickLog: (id: string) => fetchJson<{ success: boolean; message: string }>(`/quick-logs/${id}`, { method: 'DELETE' }),
  bulkDeleteQuickLogs: (ids: string[]) =>
    fetchJson<{ success: boolean; message: string }>('/quick-logs/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  deleteQuickLogsByDate: (date: string) =>
    fetchJson<{ success: boolean; message: string }>(`/quick-logs/by-date/${date}`, { method: 'DELETE' }),

  // Attendance
  getAttendance: (date?: string, student_id?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (student_id) params.set('student_id', student_id);
    return fetchJson<{ success: boolean; data: AttendanceException[] }>(`/attendance?${params.toString()}`);
  },
  saveAttendance: (data: { student_id: string; date: string; status: string; notes?: string }) =>
    fetchJson<{ success: boolean; data: AttendanceException; message: string }>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteAttendance: (id: string) => fetchJson<{ success: boolean; message: string }>(`/attendance/${id}`, { method: 'DELETE' }),

  // Academic & Milestones & Interventions & Parent Contacts
  createAcademicNote: (data: { student_id: string; date: string; lesson_session_id?: string; subject_code?: string; notes: string }) =>
    fetchJson<{ success: boolean; data: any; message: string }>('/academic/notes', { method: 'POST', body: JSON.stringify(data) }),
  deleteAcademicNote: (id: string) => fetchJson<{ success: boolean; message: string }>(`/academic/notes/${id}`, { method: 'DELETE' }),

  createMilestone: (data: { student_id: string; date: string; title: string; description?: string }) =>
    fetchJson<{ success: boolean; data: Milestone; message: string }>('/academic/milestones', { method: 'POST', body: JSON.stringify(data) }),
  deleteMilestone: (id: string) => fetchJson<{ success: boolean; message: string }>(`/academic/milestones/${id}`, { method: 'DELETE' }),

  createIntervention: (data: { student_id: string; date: string; issue: string; method: string; result?: string; effectiveness?: number }) =>
    fetchJson<{ success: boolean; data: Intervention; message: string }>('/academic/interventions', { method: 'POST', body: JSON.stringify(data) }),
  deleteIntervention: (id: string) => fetchJson<{ success: boolean; message: string }>(`/academic/interventions/${id}`, { method: 'DELETE' }),

  createParentContact: (data: { student_id: string; date: string; contact_person: string; channel: string; content: string; follow_up?: string }) =>
    fetchJson<{ success: boolean; data: ParentContact; message: string }>('/academic/parent-contacts', { method: 'POST', body: JSON.stringify(data) }),
  deleteParentContact: (id: string) => fetchJson<{ success: boolean; message: string }>(`/academic/parent-contacts/${id}`, { method: 'DELETE' }),

  // Worksheets
  getWorksheets: () => fetchJson<{ success: boolean; data: Worksheet[] }>('/worksheets'),
  createWorksheet: async (data: { title: string; subject_code: string; max_score: number; date: string; file?: File }) => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('subject_code', data.subject_code);
    formData.append('max_score', String(data.max_score));
    formData.append('date', data.date);
    if (data.file) formData.append('file', data.file);

    const res = await fetch(`${BASE_URL}/worksheets`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi tạo phiếu bài tập.');
    return json as { success: boolean; data: Worksheet };
  },
  uploadWorksheet: async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/worksheets`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi tải phiếu bài tập.');
    return json;
  },
  getWorksheetScores: (worksheetId: string) =>
    fetchJson<{ success: boolean; worksheet: Worksheet; data: { scores: any[]; stats: any } }>(`/worksheets/${worksheetId}/scores`),
  saveWorksheetScores: (worksheetId: string, scores: Array<{ student_id: string; score: number | null; max_score?: number; notes?: string }>) =>
    fetchJson<{ success: boolean; stats: { average: number; max: number; min: number; count: number }; message: string }>(`/worksheets/${worksheetId}/scores`, {
      method: 'POST',
      body: JSON.stringify({ scores }),
    }),
  deleteWorksheet: (id: string) => fetchJson<{ success: boolean; message: string }>(`/worksheets/${id}`, { method: 'DELETE' }),

  // Seating
  getSeating: () =>
    fetchJson<{
      success: boolean;
      grid: { rows: number; cols: number };
      seats: SeatingPosition[];
      unassigned: Array<{ id: string; full_name: string; student_code: string; avatar?: string }>;
      totalStudents: number;
    }>('/seating'),
  saveSeating: (data: { seats: Array<{ student_id: string; row_index: number; col_index: number }>; grid?: { rows: number; cols: number } }) =>
    fetchJson<{ success: boolean; message: string }>('/seating', { method: 'POST', body: JSON.stringify(data) }),
  shuffleSeating: (rows?: number, cols?: number) =>
    fetchJson<{ success: boolean; message: string }>('/seating/shuffle', { method: 'POST', body: JSON.stringify({ rows, cols }) }),
  resetSeating: () => fetchJson<{ success: boolean; message: string }>('/seating/reset', { method: 'POST' }),

  // Dashboard
  getDashboardToday: (date?: string) => {
    const params = date ? `?date=${encodeURIComponent(date)}` : '';
    return fetchJson<{
      success: boolean;
      date: string;
      metrics: DashboardMetrics;
      lessons: LessonSession[];
      attendanceExceptions: AttendanceException[];
      recentActivities: ActivityItem[];
    }>(`/dashboard/today${params}`);
  },
  getWeekendDashboard: (from_date?: string, to_date?: string, week?: number) => {
    const params = new URLSearchParams();
    if (from_date) params.set('from_date', from_date);
    if (to_date) params.set('to_date', to_date);
    if (week) params.set('week', String(week));
    return fetchJson<{
      success: boolean;
      summary: WeekendSummary;
      groups: WeekendGroups;
      allStudents: any[];
    }>(`/dashboard/weekend?${params.toString()}`);
  },

  // Smart Search
  search: (query: string) => fetchJson<{ success: boolean; mode: string; intent?: string; query?: string; results: SearchResultItem[] }>(`/search?q=${encodeURIComponent(query)}`),

  // AI
  analyzeStudent: (studentId: string) =>
    fetchJson<{ success: boolean; analysis: string; mode: string }>('/ai/analyze-student', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),
  chatAi: (data: { scope: 'all' | 'student'; studentId?: string; prompt: string; history?: any[] }) =>
    fetchJson<{ success: boolean; answer: string; mode: string }>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Backup & Restore
  downloadBackupZip: async () => {
    window.location.href = `${BASE_URL}/backup/export`;
  },
  restoreBackup: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/backup/restore`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || json.success === false) throw new Error(json.error || 'Lỗi khôi phục sao lưu.');
    return json as { success: boolean; message: string; safetyBackup?: string };
  },
};
