-- STUDENT360 SQLite Schema
CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    student_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    birth_date TEXT DEFAULT '',
    gender TEXT DEFAULT '',
    health_notes TEXT DEFAULT '',
    pickup_person TEXT DEFAULT '',
    pickup_phone TEXT DEFAULT '',
    is_bus INTEGER DEFAULT 0,
    bus_info TEXT DEFAULT '',
    interests TEXT DEFAULT '',
    personality_traits TEXT DEFAULT '',
    favorite_subjects TEXT DEFAULT '',
    strong_subjects TEXT DEFAULT '',
    support_needed_subjects TEXT DEFAULT '',
    semester_goals TEXT DEFAULT '',
    yearly_goals TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_students_student_code ON students(student_code);
CREATE INDEX IF NOT EXISTS idx_students_full_name ON students(full_name);

CREATE TABLE IF NOT EXISTS parents (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    role TEXT NOT NULL, -- 'father' | 'mother' | 'guardian'
    full_name TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    job TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_parents_student_id ON parents(student_id);

CREATE TABLE IF NOT EXISTS syllabus (
    id TEXT PRIMARY KEY,
    subject_code TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    session_number INTEGER NOT NULL,
    topic TEXT DEFAULT '',
    lesson_name TEXT NOT NULL,
    week_number INTEGER DEFAULT 1,
    term TEXT DEFAULT 'HK1',
    grade TEXT DEFAULT '3',
    style TEXT DEFAULT 'Chính khóa',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_syllabus_subject_code ON syllabus(subject_code);
CREATE INDEX IF NOT EXISTS idx_syllabus_week ON syllabus(week_number);

CREATE TABLE IF NOT EXISTS lesson_sessions (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    lesson_name TEXT NOT NULL,
    session_number INTEGER NOT NULL,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_lesson_sessions_date ON lesson_sessions(date);
CREATE INDEX IF NOT EXISTS idx_lesson_sessions_subject ON lesson_sessions(subject_code);

CREATE TABLE IF NOT EXISTS academic_updates (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    lesson_session_id TEXT DEFAULT '',
    subject_code TEXT DEFAULT '',
    notes TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_academic_updates_student_id ON academic_updates(student_id);
CREATE INDEX IF NOT EXISTS idx_academic_updates_date ON academic_updates(date);

CREATE TABLE IF NOT EXISTS attendance_exceptions (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL, -- 'vang_co_phep' | 'vang_khong_phep' | 'vang_tiet' | 'di_tre' | 've_som'
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_attendance_exceptions_student_id ON attendance_exceptions(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_exceptions_date ON attendance_exceptions(date);

CREATE TABLE IF NOT EXISTS quick_logs (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    lesson_session_id TEXT DEFAULT '',
    log_type TEXT NOT NULL, -- 'phat_bieu' | 'bi_nhac' | 'tich_cuc' | 'dong_phuc' | 'do_dung'
    count INTEGER DEFAULT 1,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_quick_logs_student_id ON quick_logs(student_id);
CREATE INDEX IF NOT EXISTS idx_quick_logs_date ON quick_logs(date);
CREATE INDEX IF NOT EXISTS idx_quick_logs_session_id ON quick_logs(lesson_session_id);

CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_milestones_student_id ON milestones(student_id);

CREATE TABLE IF NOT EXISTS interventions (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    issue TEXT NOT NULL,
    method TEXT NOT NULL,
    result TEXT NOT NULL,
    effectiveness INTEGER DEFAULT 3, -- 1 to 5
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interventions_student_id ON interventions(student_id);

CREATE TABLE IF NOT EXISTS parent_contacts (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    channel TEXT NOT NULL, -- 'phone' | 'zalo' | 'direct' | 'email' | 'other'
    content TEXT NOT NULL,
    follow_up TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_parent_contacts_student_id ON parent_contacts(student_id);

CREATE TABLE IF NOT EXISTS worksheets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    week_number INTEGER DEFAULT 1,
    date TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    max_score REAL DEFAULT 10.0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS worksheet_scores (
    id TEXT PRIMARY KEY,
    worksheet_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    score REAL NOT NULL,
    max_score REAL DEFAULT 10.0,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(worksheet_id) REFERENCES worksheets(id) ON DELETE CASCADE,
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_worksheet_scores_worksheet ON worksheet_scores(worksheet_id);
CREATE INDEX IF NOT EXISTS idx_worksheet_scores_student ON worksheet_scores(student_id);

CREATE TABLE IF NOT EXISTS seating_positions (
    id TEXT PRIMARY KEY,
    student_id TEXT UNIQUE NOT NULL,
    row_index INTEGER NOT NULL,
    col_index INTEGER NOT NULL,
    updated_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
