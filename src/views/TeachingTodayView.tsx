import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SyllabusItem, LessonSession } from '../types';
import { QuickLogModal } from '../components/QuickLogModal';
import {
  BookOpen,
  Calendar,
  Plus,
  Upload,
  CheckCircle2,
  Trash2,
  Zap,
  Layers,
  ChevronRight,
  FileSpreadsheet,
  X,
  Sparkles,
} from 'lucide-react';

interface TeachingTodayViewProps {
  currentDate: string;
  onOpenQuickLog: () => void;
  onSelectStudent: (studentId: string) => void;
}

export const TeachingTodayView: React.FC<TeachingTodayViewProps> = ({
  currentDate,
  onOpenQuickLog,
  onSelectStudent,
}) => {
  const { showSuccess, showError } = useToast();

  const [lessonsToday, setLessonsToday] = useState<LessonSession[]>([]);
  const [syllabusList, setSyllabusList] = useState<SyllabusItem[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Import Syllabus Modal
  const [isImportSyllabusOpen, setIsImportSyllabusOpen] = useState<boolean>(false);
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null);
  const [importSubject, setImportSubject] = useState<string>('TOAN');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Lesson Session Form
  const [isAddSessionOpen, setIsAddSessionOpen] = useState<boolean>(false);
  const [sessionForm, setSessionForm] = useState({
    subject_name: 'Toán',
    session_number: 1,
    lesson_name: '',
    notes: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [lessonsRes, syllabusRes] = await Promise.all([
        api.getLessonsByDate(currentDate),
        api.getSyllabus(),
      ]);
      setLessonsToday(lessonsRes.data);
      setSyllabusList(syllabusRes.data);

      const uniqueSubjects = Array.from(new Set(syllabusRes.data.map((s: SyllabusItem) => s.subject_name)));
      setSubjects(uniqueSubjects);
    } catch (err: any) {
      showError('Lỗi tải dữ liệu giảng dạy', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentDate]);

  // Filter syllabus by subject
  const filteredSyllabus = syllabusList.filter((s) => {
    if (selectedSubject === 'all') return true;
    return s.subject_name === selectedSubject;
  });

  // Pick a syllabus item to add as today's lesson session
  const handleSelectSyllabusItem = (item: SyllabusItem) => {
    setSessionForm({
      subject_name: item.subject_name,
      session_number: item.session_number,
      lesson_name: item.lesson_name,
      notes: (item as any).notes || item.topic || '',
    });
    setIsAddSessionOpen(true);
  };

  // Submit new lesson session
  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.lesson_name) {
      showError('Vui lòng nhập tên bài học');
      return;
    }

    try {
      await api.createLesson({
        date: currentDate,
        ...sessionForm,
      });
      showSuccess('Đã lưu tiết dạy hôm nay');
      setIsAddSessionOpen(false);
      loadData();
    } catch (err: any) {
      showError('Lỗi lưu tiết dạy', err.message);
    }
  };

  // Delete Lesson Session
  const handleDeleteSession = async (id: string) => {
    try {
      await api.deleteLesson(id);
      showSuccess('Đã xóa tiết dạy');
      loadData();
    } catch (err: any) {
      showError('Lỗi xóa tiết dạy', err.message);
    }
  };

  // Import FPT Syllabus
  const handleImportSyllabusSubmit = async () => {
    if (!syllabusFile) {
      showError('Chưa chọn file', 'Vui lòng chọn file Excel PPCT.');
      return;
    }

    setIsImporting(true);
    try {
      const res = await api.importSyllabusExcel(syllabusFile, importSubject);
      showSuccess(
        'Import PPCT thành công!',
        `Đã nhập ${res.report.inserted} tiết học cho môn ${res.report.subject}`
      );
      setIsImportSyllabusOpen(false);
      setSyllabusFile(null);
      loadData();
    } catch (err: any) {
      showError('Lỗi import PPCT', err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-700 text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Tiến độ PPCT &amp; Giảng dạy</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Kế hoạch dạy học ngày {currentDate}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Chọn bài học từ phân phối chương trình (Syllabus FPT) hoặc nhập nhanh bài dạy tự do để đồng bộ với nhật ký học tập.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            onClick={() => setIsImportSyllabusOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs border border-emerald-200 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Upload className="w-4 h-4" />
            <span>Import PPCT Excel</span>
          </button>

          <button
            onClick={() => setIsAddSessionOpen(true)}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Ghi nhận tiết dạy</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Lessons Taught Today (Left) vs Syllabus Reference (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Today's Active Lessons */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-sky-600" />
              <span>Tiết đã dạy hôm nay ({lessonsToday.length})</span>
            </h3>
          </div>

          {lessonsToday.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200 space-y-2">
              <p>Chưa có tiết học nào được ghi nhận hôm nay.</p>
              <button
                onClick={() => setIsAddSessionOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 font-bold hover:bg-sky-100 transition-colors"
              >
                + Thêm tiết ngay
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {lessonsToday.map((lesson) => (
                <div
                  key={lesson.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                          {lesson.subject_name} · Tiết {lesson.session_number}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 mt-1.5">{lesson.lesson_name}</h4>
                    </div>

                    <button
                      onClick={() => handleDeleteSession(lesson.id)}
                      className="p-1 rounded-md text-slate-300 hover:text-rose-600 transition-colors"
                      title="Xóa tiết học"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {lesson.notes && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed">
                      {lesson.notes}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                    <button
                      onClick={onOpenQuickLog}
                      className="px-3 py-1 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Ghi nhận cho tiết này (N)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 2 Cols: Syllabus Program Explorer */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Khung Phân phối Chương trình ({filteredSyllabus.length} tiết)
                </h3>
              </div>

              {/* Subject filter tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                <button
                  onClick={() => setSelectedSubject('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                    selectedSubject === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                {subjects.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubject(sub)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                      selectedSubject === sub
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>

            {/* Syllabus Table */}
            {filteredSyllabus.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Chưa có dữ liệu phân phối chương trình nào.{' '}
                <button
                  onClick={() => setIsImportSyllabusOpen(true)}
                  className="text-indigo-600 font-bold underline ml-1"
                >
                  Import file Excel PPCT ngay
                </button>
              </div>
            ) : (
              <div className="overflow-y-auto max-h-[600px] border border-slate-100 rounded-xl scrollbar-thin">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                      <th className="p-3 w-16 text-center">Tiết PPCT</th>
                      <th className="p-3 w-28">Môn học</th>
                      <th className="p-3">Tên bài học</th>
                      <th className="p-3 w-28">Chủ đề</th>
                      <th className="p-3 w-28 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSyllabus.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-center text-slate-700">
                          {item.session_number}
                        </td>
                        <td className="p-3 font-semibold text-indigo-700">{item.subject_name}</td>
                        <td className="p-3 font-medium text-slate-900 leading-snug">
                          {item.lesson_name}
                          {item.notes && (
                            <div className="text-[11px] text-slate-400 mt-0.5">{item.notes}</div>
                          )}
                        </td>
                        <td className="p-3 text-slate-500 text-[11px]">{item.topic || '—'}</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleSelectSyllabusItem(item)}
                            className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold text-[11px] transition-colors"
                          >
                            Dạy bài này →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODAL: ADD LESSON SESSION --- */}
      {isAddSessionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600" />
              <span>Ghi nhận tiết dạy ngày {currentDate}</span>
            </h3>

            <form onSubmit={handleCreateSession} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Môn học *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Toán, Tiếng Việt, STEM..."
                    value={sessionForm.subject_name}
                    onChange={(e) => setSessionForm({ ...sessionForm, subject_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tiết PPCT số *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={sessionForm.session_number}
                    onChange={(e) =>
                      setSessionForm({ ...sessionForm, session_number: parseInt(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên bài học *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Bài 12: Phép nhân có nhớ trong phạm vi 1000..."
                  value={sessionForm.lesson_name}
                  onChange={(e) => setSessionForm({ ...sessionForm, lesson_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ghi chú tiết học</label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú về tiến độ, bài tập giao về nhà..."
                  value={sessionForm.notes}
                  onChange={(e) => setSessionForm({ ...sessionForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSessionOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold"
                >
                  Lưu tiết dạy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: IMPORT SYLLABUS EXCEL --- */}
      {isImportSyllabusOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Import Khung PPCT FPT từ Excel</h3>
              </div>
              <button
                onClick={() => setIsImportSyllabusOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mã môn / Tên môn</label>
                <input
                  type="text"
                  value={importSubject}
                  onChange={(e) => setImportSubject(e.target.value)}
                  placeholder="VD: TOAN, TIENG_VIET, STEM, TIENG_ANH..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none uppercase font-mono"
                />
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-6 rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/20 text-center cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSyllabusFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                <FileSpreadsheet className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-800">
                  {syllabusFile ? syllabusFile.name : 'Nhấp để chọn file Excel PPCT (.xlsx, .xls)'}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tự động phân tích cột Tiết, Tên bài dạy, Chủ đề, v.v.
                </p>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/90 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsImportSyllabusOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!syllabusFile || isImporting}
                onClick={handleImportSyllabusSubmit}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs"
              >
                {isImporting ? 'Đang Import...' : 'Bắt đầu Import PPCT'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
