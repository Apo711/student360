import * as XLSX from 'xlsx';
import { query, queryOne, run, transaction } from '../db/database.js';

export interface StudentImportResult {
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

/**
 * Normalizes header string to clean lowercase without accents for fuzzy matching
 */
function normalizeHeader(str: string): string {
  if (!str) return '';
  return str
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Maps raw excel header keys to standardized student field names
 */
function mapHeaderToField(header: string): string | null {
  const norm = normalizeHeader(header);

  // Student code
  if (['mahs', 'masohs', 'mahocsinh', 'studentid', 'studentcode', 'madinhdanh', 'maso', 'mshs', 'id'].includes(norm)) {
    return 'student_code';
  }
  // Full name
  if (['hoten', 'hovaten', 'tenhocsinh', 'studentname', 'tenhs', 'hotenhocsinh', 'name', 'fullname'].includes(norm)) {
    return 'full_name';
  }
  // Birth date
  if (['ngaysinh', 'dob', 'birthdate', 'sinhnhat', 'dateofbirth'].includes(norm)) {
    return 'birth_date';
  }
  // Gender
  if (['gioitinh', 'gender', 'phai', 'sex'].includes(norm)) {
    return 'gender';
  }
  // Father
  if (['hotencha', 'tencha', 'hotenbo', 'tenbo', 'cha', 'bo', 'fathername', 'father'].includes(norm)) {
    return 'father_name';
  }
  if (['sdtcha', 'dienthoaicha', 'sdtbo', 'dienthoaibo', 'phonefather', 'fatherphone', 'dtdad'].includes(norm)) {
    return 'father_phone';
  }
  if (['nghecha', 'nghennghiepcha', 'nghiepcha', 'fatherjob'].includes(norm)) {
    return 'father_job';
  }
  // Mother
  if (['hotenme', 'tenme', 'me', 'mothername', 'mother', 'mom'].includes(norm)) {
    return 'mother_name';
  }
  if (['sdtme', 'dienthoaime', 'phonemother', 'motherphone', 'dtmom'].includes(norm)) {
    return 'mother_phone';
  }
  if (['ngheme', 'nghenghiepme', 'nghiepme', 'motherjob'].includes(norm)) {
    return 'mother_job';
  }
  // Health
  if (['suckhoe', 'tinhhinhsuckhoe', 'health', 'healthnotes', 'benhly'].includes(norm)) {
    return 'health_notes';
  }
  // Pickup
  if (['nguoiduaruoc', 'nguoidon', 'nguoigiamho', 'pickupperson'].includes(norm)) {
    return 'pickup_person';
  }
  if (['sdtnguoiduaruoc', 'sdtnguoidon', 'pickupphone'].includes(norm)) {
    return 'pickup_phone';
  }
  // Bus
  if (['xetuyen', 'isbus', 'bus', 'dixetuyen'].includes(norm)) {
    return 'is_bus';
  }
  if (['thongtinxetuyen', 'tuyenxe', 'soxe', 'businfo'].includes(norm)) {
    return 'bus_info';
  }
  // Interests & Traits
  if (['sothich', 'interests', 'thich'].includes(norm)) {
    return 'interests';
  }
  if (['tincach', 'tinhcach', 'dactinh', 'personality', 'traits', 'personalitytraits'].includes(norm)) {
    return 'personality_traits';
  }
  if (['monyauthich', 'monyeuthich', 'favoritesubjects'].includes(norm)) {
    return 'favorite_subjects';
  }
  if (['monhoctot', 'strongsubjects', 'monthemanh'].includes(norm)) {
    return 'strong_subjects';
  }
  if (['moncanhotro', 'supportneededsubjects', 'monyeu'].includes(norm)) {
    return 'support_needed_subjects';
  }

  return null;
}

/**
 * Format birth date properly
 */
function parseDateCell(val: any): string {
  if (!val) return '';
  if (typeof val === 'number') {
    // Excel serial date to YYYY-MM-DD
    const date = XLSX.SSF.parse_date_code(val);
    if (date) {
      const y = date.y;
      const m = String(date.m).padStart(2, '0');
      const d = String(date.d).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  const str = String(val).trim();
  // match DD/MM/YYYY or DD-MM-YYYY
  const dmY = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmY) {
    return `${dmY[3]}-${dmY[2].padStart(2, '0')}-${dmY[1].padStart(2, '0')}`;
  }
  return str;
}

/**
 * Process Excel buffer for Student List
 */
export function parseStudentsExcel(buffer: Buffer): StudentImportResult {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false, raw: false });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];

  // Read raw sheet as 2D array of formatted text to preserve leading zeros
  const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });

  if (rows.length < 2) {
    return {
      newStudents: 0,
      duplicateCodes: 0,
      supplemented: 0,
      skipped: 0,
      errors: ['File Excel không có dữ liệu học sinh.'],
      details: [],
    };
  }

  // Find header row (the row that has student code / name headers)
  let headerRowIndex = 0;
  let fieldMap: Record<number, string> = {};

  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const row = rows[r];
    const candidateMap: Record<number, string> = {};
    let matchedCount = 0;

    row.forEach((cellVal: any, colIdx: number) => {
      const field = mapHeaderToField(String(cellVal));
      if (field) {
        candidateMap[colIdx] = field;
        matchedCount++;
      }
    });

    if (matchedCount >= 2 && Object.values(candidateMap).includes('student_code')) {
      headerRowIndex = r;
      fieldMap = candidateMap;
      break;
    } else if (matchedCount >= 2 && Object.values(candidateMap).includes('full_name')) {
      headerRowIndex = r;
      fieldMap = candidateMap;
    }
  }

  const result: StudentImportResult = {
    newStudents: 0,
    duplicateCodes: 0,
    supplemented: 0,
    skipped: 0,
    errors: [],
    details: [],
  };

  transaction(() => {
    for (let r = headerRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.every((c: any) => !c || String(c).trim() === '')) {
        continue; // Skip empty row
      }

      const rowData: Record<string, any> = {};
      Object.entries(fieldMap).forEach(([colIdxStr, field]) => {
        const colIdx = Number(colIdxStr);
        let cellVal = row[colIdx];
        if (cellVal !== undefined && cellVal !== null) {
          cellVal = String(cellVal).trim();
          if (field === 'birth_date') {
            cellVal = parseDateCell(cellVal);
          }
          if (field === 'is_bus') {
            cellVal = ['có', 'co', 'yes', '1', 'true', 'x'].includes(String(cellVal).toLowerCase()) ? 1 : 0;
          }
          rowData[field] = cellVal;
        }
      });

      let studentCode = rowData.student_code ? String(rowData.student_code).trim() : '';
      const fullName = rowData.full_name ? String(rowData.full_name).trim() : '';

      // RULE 6: If Excel has no student code -> Skip to avoid creating duplicates
      if (!studentCode) {
        // If there's an existing student with exact name and no code, we might supplement, else skip
        if (fullName) {
          const existingByName = queryOne<{ id: string; student_code: string }>(
            'SELECT id, student_code FROM students WHERE full_name = ?',
            [fullName]
          );
          if (existingByName && !existingByName.student_code) {
            // Cannot assign empty code
          }
        }
        result.skipped++;
        result.details.push({
          code: '(Trống)',
          name: fullName || `Dòng ${r + 1}`,
          action: 'skipped',
          reason: 'Thiếu Mã học sinh. Hệ thống bỏ qua để bảo vệ dữ liệu chống trùng lặp.',
        });
        continue;
      }

      // Check if student with this code already exists
      const existingStudent = queryOne<any>(
        'SELECT * FROM students WHERE student_code = ?',
        [studentCode]
      );

      if (existingStudent) {
        result.duplicateCodes++;

        // RULE 3 & 4: Only supplement empty fields in database
        const updates: string[] = [];
        const updateParams: any[] = [];
        let didSupplement = false;

        const supplementableFields = [
          'birth_date',
          'gender',
          'health_notes',
          'pickup_person',
          'pickup_phone',
          'is_bus',
          'bus_info',
          'interests',
          'personality_traits',
          'favorite_subjects',
          'strong_subjects',
          'support_needed_subjects',
        ];

        supplementableFields.forEach((f) => {
          if ((!existingStudent[f] || existingStudent[f] === '') && rowData[f]) {
            updates.push(`${f} = ?`);
            updateParams.push(rowData[f]);
            didSupplement = true;
          }
        });

        if (updates.length > 0) {
          updates.push("updated_at = datetime('now', 'localtime')");
          updateParams.push(existingStudent.id);
          run(`UPDATE students SET ${updates.join(', ')} WHERE id = ?`, updateParams);
        }

        // Check parents
        ['father', 'mother'].forEach((role) => {
          const nameKey = `${role}_name`;
          const phoneKey = `${role}_phone`;
          const jobKey = `${role}_job`;

          if (rowData[nameKey] || rowData[phoneKey] || rowData[jobKey]) {
            const existingParent = queryOne<any>(
              'SELECT * FROM parents WHERE student_id = ? AND role = ?',
              [existingStudent.id, role]
            );

            if (!existingParent) {
              const parentId = `par_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
              run(
                'INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)',
                [
                  parentId,
                  existingStudent.id,
                  role,
                  rowData[nameKey] || '',
                  rowData[phoneKey] || '',
                  rowData[jobKey] || '',
                ]
              );
              didSupplement = true;
            } else {
              const pUpdates: string[] = [];
              const pParams: any[] = [];
              if (!existingParent.full_name && rowData[nameKey]) {
                pUpdates.push('full_name = ?');
                pParams.push(rowData[nameKey]);
                didSupplement = true;
              }
              if (!existingParent.phone && rowData[phoneKey]) {
                pUpdates.push('phone = ?');
                pParams.push(rowData[phoneKey]);
                didSupplement = true;
              }
              if (!existingParent.job && rowData[jobKey]) {
                pUpdates.push('job = ?');
                pParams.push(rowData[jobKey]);
                didSupplement = true;
              }
              if (pUpdates.length > 0) {
                pParams.push(existingParent.id);
                run(`UPDATE parents SET ${pUpdates.join(', ')} WHERE id = ?`, pParams);
              }
            }
          }
        });

        if (didSupplement) {
          result.supplemented++;
          result.details.push({
            code: studentCode,
            name: existingStudent.full_name,
            action: 'supplemented',
            reason: 'Trùng mã HS. Đã bổ sung các trường thông tin còn trống.',
          });
        } else {
          result.details.push({
            code: studentCode,
            name: existingStudent.full_name,
            action: 'skipped',
            reason: 'Trùng mã HS. Toàn bộ thông tin đã có sẵn trong hồ sơ.',
          });
        }
      } else {
        // RULE 1: If student_code does not exist -> Create new student
        const newStudentId = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        run(
          `INSERT INTO students (
            id, student_code, full_name, avatar, birth_date, gender, health_notes,
            pickup_person, pickup_phone, is_bus, bus_info, interests, personality_traits,
            favorite_subjects, strong_subjects, support_needed_subjects, semester_goals, yearly_goals
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newStudentId,
            studentCode,
            fullName || `Học sinh ${studentCode}`,
            '',
            rowData.birth_date || '',
            rowData.gender || '',
            rowData.health_notes || '',
            rowData.pickup_person || '',
            rowData.pickup_phone || '',
            rowData.is_bus ? 1 : 0,
            rowData.bus_info || '',
            rowData.interests || '',
            rowData.personality_traits || '',
            rowData.favorite_subjects || '',
            rowData.strong_subjects || '',
            rowData.support_needed_subjects || '',
            '',
            '',
          ]
        );

        // Insert Parents
        ['father', 'mother'].forEach((role) => {
          const nameKey = `${role}_name`;
          const phoneKey = `${role}_phone`;
          const jobKey = `${role}_job`;
          if (rowData[nameKey] || rowData[phoneKey] || rowData[jobKey]) {
            const parentId = `par_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            run(
              'INSERT INTO parents (id, student_id, role, full_name, phone, job) VALUES (?, ?, ?, ?, ?, ?)',
              [
                parentId,
                newStudentId,
                role,
                rowData[nameKey] || '',
                rowData[phoneKey] || '',
                rowData[jobKey] || '',
              ]
            );
          }
        });

        result.newStudents++;
        result.details.push({
          code: studentCode,
          name: fullName || `Học sinh ${studentCode}`,
          action: 'created',
        });
      }
    }
  });

  return result;
}

/**
 * Subject Name Mapping for FPT Syllabus
 */
export const SUBJECT_MAP: Record<string, string> = {
  TOAN: 'Toán',
  TV: 'Tiếng Việt',
  TIENGVIET: 'Tiếng Việt',
  DDUC: 'Đạo đức',
  TNXH: 'Tự nhiên và Xã hội',
  CNGHE: 'Công nghệ',
  HDTN: 'Hoạt động trải nghiệm',
  TA: 'Tiếng Anh',
  TIN: 'Tin học',
  GDTC: 'Giáo dục thể chất',
  AMNHAC: 'Âm nhạc',
  MITHUAT: 'Mĩ thuật',
};

export interface SyllabusImportResult {
  subjectCode: string;
  subjectName: string;
  totalSessions: number;
  totalWeeks: number;
  replacedPrevious: boolean;
  sessions: Array<{
    sessionNumber: number;
    lessonName: string;
    topic: string;
    weekNumber: number;
    style: string;
  }>;
}

/**
 * Parse FPT Syllabus Excel sheet with vertical merged week cells & subject mapping
 */
export function parseFptSyllabusExcel(buffer: Buffer): SyllabusImportResult {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];

  const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
  const merges = sheet['!merges'] || [];

  if (rawRows.length < 2) {
    throw new Error('File Syllabus không có dữ liệu.');
  }

  // Find header row containing Subject code / Session / Content / Style
  let headerRowIndex = 0;
  let subjectCol = -1;
  let sessionCol = -1;
  let styleCol = -1;
  let topicCol = -1;
  let contentCol = -1;
  let termCol = -1;
  let gradeCol = -1;
  let weekCol = -1;

  for (let r = 0; r < Math.min(rawRows.length, 10); r++) {
    const row = rawRows[r];
    row.forEach((cellVal: any, colIdx: number) => {
      const norm = normalizeHeader(String(cellVal));
      if (['subjectcode', 'monhoc', 'mamon', 'subject'].includes(norm)) subjectCol = colIdx;
      if (['session', 'tietppct', 'tiet', 'tietphanphoi', 'lessonnumber'].includes(norm)) sessionCol = colIdx;
      if (['style', 'loaitiet', 'hinhthuc'].includes(norm)) styleCol = colIdx;
      if (['topic', 'chude', 'chudiem'].includes(norm)) topicCol = colIdx;
      if (['content', 'tenbai', 'tenbaihoc', 'noidung', 'baihoc'].includes(norm)) contentCol = colIdx;
      if (['term', 'hocky', 'hk'].includes(norm)) termCol = colIdx;
      if (['grade', 'khoi', 'lop'].includes(norm)) gradeCol = colIdx;
      if (['tuan', 'week', 'weeknumber'].includes(norm)) weekCol = colIdx;
    });

    if (sessionCol !== -1 && contentCol !== -1) {
      headerRowIndex = r;
      break;
    }
  }

  if (sessionCol === -1 || contentCol === -1) {
    // Fallback default column order if standard FPT header pattern
    subjectCol = subjectCol === -1 ? 4 : subjectCol;
    sessionCol = sessionCol === -1 ? 5 : sessionCol;
    styleCol = styleCol === -1 ? 6 : styleCol;
    topicCol = topicCol === -1 ? 7 : topicCol;
    contentCol = contentCol === -1 ? 8 : contentCol;
  }

  // Pre-calculate week ranges from merged cells in column (usually column right after content or week column)
  const rowToWeekMap: Record<number, number> = {};
  merges.forEach((merge, index) => {
    // Check if vertical merge (spanning multiple rows in same column)
    if (merge.s.r !== merge.e.r) {
      const startCell = XLSX.utils.encode_cell({ r: merge.s.r, c: merge.s.c });
      const cellVal = sheet[startCell]?.v || sheet[startCell]?.w || '';
      let weekNum = 0;
      const match = String(cellVal).match(/\d+/);
      if (match) {
        weekNum = parseInt(match[0], 10);
      } else {
        weekNum = index + 1;
      }
      for (let r = merge.s.r; r <= merge.e.r; r++) {
        rowToWeekMap[r] = weekNum;
      }
    }
  });

  const parsedSessions: Array<{
    sessionNumber: number;
    lessonName: string;
    topic: string;
    weekNumber: number;
    style: string;
    subjectCode: string;
    term: string;
    grade: string;
  }> = [];

  let detectedSubjectCode = '';

  for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.every((c) => !c || String(c).trim() === '')) continue;

    const rawSubject = subjectCol !== -1 && row[subjectCol] ? String(row[subjectCol]).trim() : '';
    const rawSession = sessionCol !== -1 && row[sessionCol] ? String(row[sessionCol]).trim() : '';
    const rawStyle = styleCol !== -1 && row[styleCol] ? String(row[styleCol]).trim() : 'Chính khóa';
    const rawTopic = topicCol !== -1 && row[topicCol] ? String(row[topicCol]).trim() : '';
    const rawContent = contentCol !== -1 && row[contentCol] ? String(row[contentCol]).trim() : '';
    const rawTerm = termCol !== -1 && row[termCol] ? String(row[termCol]).trim() : 'HK1';
    const rawGrade = gradeCol !== -1 && row[gradeCol] ? String(row[gradeCol]).trim() : '3';

    if (rawSubject && !detectedSubjectCode) {
      detectedSubjectCode = rawSubject.toUpperCase();
    }

    // Filter Style: if "OR" or Orientation / "Giới thiệu môn học" -> Skip
    if (
      rawStyle.toUpperCase() === 'OR' ||
      rawContent.toLowerCase().includes('giới thiệu môn học') ||
      rawContent.toLowerCase().includes('gioi thieu mon hoc')
    ) {
      continue;
    }

    const sessionNum = parseInt(rawSession, 10);
    if (isNaN(sessionNum) || !rawContent) {
      continue;
    }

    // Determine week number: from merged cell mapping, or weekCol, or estimated from session number
    let weekNumber = 1;
    if (rowToWeekMap[r]) {
      weekNumber = rowToWeekMap[r];
    } else if (weekCol !== -1 && row[weekCol]) {
      const wMatch = String(row[weekCol]).match(/\d+/);
      if (wMatch) weekNumber = parseInt(wMatch[0], 10);
    } else {
      // Fallback: estimate 2 sessions per week
      weekNumber = Math.max(1, Math.ceil(sessionNum / 2));
    }

    parsedSessions.push({
      sessionNumber: sessionNum,
      lessonName: rawContent,
      topic: rawTopic,
      weekNumber,
      style: rawStyle || 'Chính khóa',
      subjectCode: rawSubject ? rawSubject.toUpperCase() : detectedSubjectCode || 'MON_HOC',
      term: rawTerm,
      grade: rawGrade,
    });
  }

  if (parsedSessions.length === 0) {
    throw new Error('Không tìm thấy tiết học chính khóa hợp lệ trong file syllabus.');
  }

  const finalSubjectCode = detectedSubjectCode || parsedSessions[0].subjectCode || 'TOAN';
  const mappedSubjectName = SUBJECT_MAP[finalSubjectCode] || finalSubjectCode;

  // RULE XI: IMPORT NHIỀU MÔN - Replace only the uploaded subject, keeping other subjects!
  transaction(() => {
    // Delete existing syllabus of this subject only
    run('DELETE FROM syllabus WHERE subject_code = ?', [finalSubjectCode]);

    // Insert new sessions
    parsedSessions.forEach((s) => {
      const id = `syl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      run(
        `INSERT INTO syllabus (
          id, subject_code, subject_name, session_number, topic, lesson_name, week_number, term, grade, style
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          finalSubjectCode,
          mappedSubjectName,
          s.sessionNumber,
          s.topic,
          s.lessonName,
          s.weekNumber,
          s.term,
          s.grade,
          s.style,
        ]
      );
    });
  });

  const distinctWeeks = new Set(parsedSessions.map((s) => s.weekNumber)).size;

  return {
    subjectCode: finalSubjectCode,
    subjectName: mappedSubjectName,
    totalSessions: parsedSessions.length,
    totalWeeks: distinctWeeks,
    replacedPrevious: true,
    sessions: parsedSessions,
  };
}
