import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Student, LessonSession, QuickLogType } from '../types';
import { X, Zap, Check, User, BookOpen, MessageSquare, AlertTriangle, Heart, Shirt, Backpack } from 'lucide-react';

interface QuickLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDate: string;
  onSuccess?: () => void;
  preselectedStudentId?: string;
}

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  isOpen,
  onClose,
  currentDate,
  onSuccess,
  preselectedStudentId,
}) => {
  const { showSuccess, showError } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [lessons, setLessons] = useState<LessonSession[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(preselectedStudentId || '');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [logType, setLogType] = useState<QuickLogType>('phat_bieu');
  const [count, setCount] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');
  const [searchStudent, setSearchStudent] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [keepOpen, setKeepOpen] = useState<boolean>(true); // default keep open for continuous rapid logging

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load students & lessons for current date
  useEffect(() => {
    if (!isOpen) return;

    api.getStudents().then((res) => {
      setStudents(res.data);
      if (preselectedStudentId) {
        setSelectedStudentId(preselectedStudentId);
      }
    }).catch((err) => console.error(err));

    api.getLessonsByDate(currentDate).then((res) => {
      setLessons(res.data);
      if (res.data.length === 1) {
        setSelectedLessonId(res.data[0].id);
      } else if (res.data.length > 1 && !selectedLessonId) {
        setSelectedLessonId(res.data[0].id);
      }
    }).catch((err) => console.error(err));

    // Focus search student on open
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 150);
  }, [isOpen, currentDate, preselectedStudentId]);

  if (!isOpen) return null;

  const filteredStudents = students.filter((s) =>
    s.full_name.toLowerCase().includes(searchStudent.toLowerCase()) ||
    s.student_code.toLowerCase().includes(searchStudent.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      showError('Chưa chọn học sinh', 'Vui lòng chọn 1 học sinh để ghi nhận.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.createQuickLog({
        student_id: selectedStudentId,
        date: currentDate,
        lesson_session_id: selectedLessonId || undefined,
        log_type: logType,
        count,
        notes: notes.trim(),
      });

      const selectedStudent = students.find((s) => s.id === selectedStudentId);
      showSuccess(
        'Đã ghi nhận',
        `${selectedStudent?.full_name}: ${logType === 'phat_bieu' ? `Phát biểu +${count}` : logType === 'bi_nhac' ? 'Nhắc nhở' : 'Ghi nhận nề nếp'}`
      );

      if (onSuccess) onSuccess();

      if (keepOpen) {
        // Reset student & note, keep date & lesson
        setSelectedStudentId('');
        setNotes('');
        setCount(1);
        setSearchStudent('');
        searchInputRef.current?.focus();
      } else {
        onClose();
      }
    } catch (err: any) {
      showError('Lỗi', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const logTypeOptions: Array<{ type: QuickLogType; label: string; icon: React.ReactNode; color: string; defaultCount?: number }> = [
    { type: 'phat_bieu', label: 'Phát biểu', icon: <MessageSquare className="w-4 h-4" />, color: 'emerald' },
    { type: 'bi_nhac', label: 'Bị nhắc nhở', icon: <AlertTriangle className="w-4 h-4" />, color: 'amber' },
    { type: 'tich_cuc', label: 'Tích cực / Giúp bạn', icon: <Heart className="w-4 h-4" />, color: 'sky' },
    { type: 'dong_phuc', label: 'Lưu ý đồng phục', icon: <Shirt className="w-4 h-4" />, color: 'indigo' },
    { type: 'do_dung', label: 'Thiếu đồ dùng', icon: <Backpack className="w-4 h-4" />, color: 'rose' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div
        id="quick-log-modal-card"
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center text-white">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Ghi nhận nhanh (Quick Log)</h2>
              <p className="text-[11px] text-slate-500">Ngày: <span className="font-semibold text-slate-700">{currentDate}</span></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Lesson Session selector (Strictly filtered by date!) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
              Tiết học áp dụng ({lessons.length} tiết trong ngày {currentDate})
            </label>
            {lessons.length === 0 ? (
              <div className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                Chưa có tiết dạy nào được lưu cho ngày {currentDate}. Bản ghi sẽ lưu theo ngày chung.
              </div>
            ) : (
              <select
                id="quick-log-lesson-select"
                value={selectedLessonId}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
              >
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    Tiết {l.session_number}: {l.lesson_name} ({l.subject_name})
                  </option>
                ))}
                <option value="">-- Không gắn tiết cụ thể --</option>
              </select>
            )}
          </div>

          {/* Student Selector with Quick Search */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                Chọn học sinh *
              </span>
              {selectedStudentId && (
                <span className="text-[11px] text-sky-700 font-medium">
                  Đã chọn: {students.find((s) => s.id === selectedStudentId)?.full_name}
                </span>
              )}
            </label>

            <input
              ref={searchInputRef}
              type="text"
              id="quick-log-search-student-input"
              placeholder="Gõ tên hoặc mã HS để lọc nhanh..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 mb-2 text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
            />

            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50/50 scrollbar-thin">
              {filteredStudents.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400">Không tìm thấy học sinh phù hợp.</div>
              ) : (
                filteredStudents.map((s) => {
                  const isSelected = selectedStudentId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      id={`select-student-${s.id}`}
                      onClick={() => setSelectedStudentId(s.id)}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                        isSelected ? 'bg-sky-100 text-sky-950 font-semibold' : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-mono text-[11px] text-slate-500 font-normal">[{s.student_code}]</span>
                        <span className="truncate">{s.full_name}</span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-sky-600 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Quick Log Type Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Loại ghi nhận</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {logTypeOptions.map((opt) => {
                const isActive = logType === opt.type;
                let activeStyle = '';
                if (opt.type === 'phat_bieu') activeStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold ring-1 ring-emerald-400';
                else if (opt.type === 'bi_nhac') activeStyle = 'border-amber-500 bg-amber-50 text-amber-950 font-semibold ring-1 ring-amber-400';
                else if (opt.type === 'tich_cuc') activeStyle = 'border-sky-500 bg-sky-50 text-sky-950 font-semibold ring-1 ring-sky-400';
                else if (opt.type === 'dong_phuc') activeStyle = 'border-indigo-500 bg-indigo-50 text-indigo-950 font-semibold ring-1 ring-indigo-400';
                else if (opt.type === 'do_dung') activeStyle = 'border-rose-500 bg-rose-50 text-rose-950 font-semibold ring-1 ring-rose-400';

                return (
                  <button
                    key={opt.type}
                    type="button"
                    id={`btn-log-type-${opt.type}`}
                    onClick={() => {
                      setLogType(opt.type);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs text-left transition-all ${
                      isActive ? activeStyle : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div className="shrink-0">{opt.icon}</div>
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Count selector for Speech */}
          {logType === 'phat_bieu' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Số lần phát biểu</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCount(num)}
                    className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      count === num
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +{num}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú thêm (Tùy chọn)</label>
            <input
              type="text"
              id="quick-log-note-input"
              placeholder="VD: Trả lời xuất sắc câu hỏi khó, quên bút chì, mất trật tự..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 focus:outline-none"
            />
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/90 flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600">
            <input
              type="checkbox"
              checked={keepOpen}
              onChange={(e) => setKeepOpen(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>Tiếp tục ghi nhận em khác</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isSubmitting || !selectedStudentId}
              onClick={handleSubmit}
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              {isSubmitting ? 'Đang lưu...' : 'Lưu ghi nhận'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
