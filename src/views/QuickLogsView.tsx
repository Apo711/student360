import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { QuickLog, Student } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import {
  Zap,
  MessageSquare,
  AlertTriangle,
  Heart,
  Shirt,
  Briefcase,
  Utensils,
  Clock,
  Trash2,
  Filter,
  CheckSquare,
  Square,
  Search,
  Plus,
  ArrowRight,
} from 'lucide-react';

interface QuickLogsViewProps {
  currentDate: string;
  onSelectStudent: (studentId: string) => void;
}

export const QuickLogsView: React.FC<QuickLogsViewProps> = ({ currentDate, onSelectStudent }) => {
  const { showSuccess, showError } = useToast();

  const [logs, setLogs] = useState<QuickLog[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [filterDate, setFilterDate] = useState<string>(currentDate);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Quick In-Page Multi-Logger state
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [quickNote, setQuickNote] = useState<string>('');
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [logsRes, studentsRes] = await Promise.all([
        api.getQuickLogs(filterDate || undefined),
        api.getStudents(),
      ]);
      setLogs(logsRes.data);
      setStudents(studentsRes.data);
    } catch (err: any) {
      showError('Lỗi tải nhật ký ghi nhận', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterDate]);

  // Handle in-page direct 1-click batch logging
  const handleQuickLogAction = async (logType: string) => {
    if (selectedStudentIds.size === 0) {
      showError('Chưa chọn học sinh', 'Vui lòng chọn ít nhất một học sinh từ danh sách bên trái.');
      return;
    }

    try {
      const studentIds: string[] = Array.from(selectedStudentIds);
      await api.createBulkQuickLogs({
        student_ids: studentIds,
        log_type: logType,
        notes: quickNote || undefined,
        date: filterDate || currentDate,
      });

      showSuccess(
        'Ghi nhận thành công!',
        `Đã ghi nhận cho ${studentIds.length} học sinh.`
      );
      setSelectedStudentIds(new Set());
      setQuickNote('');
      loadData();
    } catch (err: any) {
      showError('Lỗi ghi nhận', err.message);
    }
  };

  // Delete Log
  const handleDeleteLog = async () => {
    if (!deleteTargetId) return;
    try {
      await api.deleteQuickLog(deleteTargetId);
      showSuccess('Đã xóa bản ghi');
      setIsConfirmDeleteOpen(false);
      setDeleteTargetId(null);
      loadData();
    } catch (err: any) {
      showError('Lỗi xóa', err.message);
    }
  };

  // Filtered Logs
  const filteredLogs = logs.filter((log) => {
    if (filterType !== 'all' && log.log_type !== filterType) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = log.student_name?.toLowerCase().includes(q);
      const matchCode = log.student_code?.toLowerCase().includes(q);
      const matchNotes = log.notes?.toLowerCase().includes(q);
      return matchName || matchCode || matchNotes;
    }
    return true;
  });

  const handleToggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllStudents = () => {
    if (selectedStudentIds.size === students.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(students.map((s) => s.id)));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-700 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4" />
            <span>Thao tác nhanh 1 chạm</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Ghi nhận Hành vi &amp; Hoạt động lớp
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Ghi nhận tức thì phát biểu, nhắc nhở, nề nếp, đồng phục hoặc ăn bán trú cho một hoặc nhiều học sinh chỉ với 1 cú nhấp.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50"
          />
          {filterDate && (
            <button
              onClick={() => setFilterDate('')}
              className="text-xs text-slate-500 hover:text-slate-800 underline"
            >
              Tất cả ngày
            </button>
          )}
        </div>
      </div>

      {/* Main Dual Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 Cols): Fast 1-Click Multi Logger Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                1. Chọn học sinh ({selectedStudentIds.size}/{students.length})
              </div>
              <button
                type="button"
                onClick={handleSelectAllStudents}
                className="text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                {selectedStudentIds.size === students.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
              </button>
            </div>

            {/* Student selection chips */}
            <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto p-1 scrollbar-thin">
              {students.map((s) => {
                const isSelected = selectedStudentIds.has(s.id);
                return (
                  <div
                    key={s.id}
                    onClick={() => handleToggleSelectStudent(s.id)}
                    className={`p-2 rounded-xl border text-xs font-medium cursor-pointer transition-all flex items-center gap-2 ${
                      isSelected
                        ? 'bg-sky-500 text-white border-sky-600 font-bold shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-bold ${
                        isSelected ? 'bg-white text-sky-700' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {s.full_name.charAt(0)}
                    </div>
                    <span className="truncate">{s.full_name}</span>
                  </div>
                );
              })}
            </div>

            {/* Optional note input */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Ghi chú thêm (Tùy chọn)
              </label>
              <input
                type="text"
                placeholder="VD: Trả lời xuất sắc câu hỏi khó, Chưa đem sách bài tập..."
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* 1-Click Action Buttons Matrix */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                2. Nhấp để ghi nhận ngay:
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogAction('phat_bieu')}
                  className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Phát biểu (+1)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogAction('bi_nhac')}
                  className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Bị nhắc nhở (+1)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogAction('tich_cuc')}
                  className="p-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Heart className="w-4 h-4 text-sky-600" />
                  <span>Khen ngợi / Tích cực</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogAction('dong_phuc')}
                  className="p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Shirt className="w-4 h-4 text-indigo-600" />
                  <span>Lưu ý đồng phục</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogAction('do_dung')}
                  className="p-3 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Briefcase className="w-4 h-4 text-orange-600" />
                  <span>Thiếu đồ dùng</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogAction('an_ban_tru')}
                  className="p-3 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Utensils className="w-4 h-4 text-teal-600" />
                  <span>Ăn bán trú / Ngủ trưa</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 Cols): Logs History Table */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            {/* Filter toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo tên học sinh, ghi chú..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="all">Tất cả loại ghi nhận</option>
                <option value="phat_bieu">Phát biểu</option>
                <option value="bi_nhac">Bị nhắc nhở</option>
                <option value="tich_cuc">Khen ngợi</option>
                <option value="dong_phuc">Đồng phục</option>
                <option value="do_dung">Đồ dùng</option>
                <option value="an_ban_tru">Bán trú</option>
              </select>
            </div>

            {/* Table */}
            {filteredLogs.length === 0 ? (
              <EmptyState
                icon={<Zap className="w-6 h-6" />}
                title="Chưa có bản ghi nhận nào"
                description={
                  filterDate
                    ? `Không có dữ liệu ghi nhận cho ngày ${filterDate}.`
                    : 'Chưa có bản ghi nhận hành vi nào.'
                }
              />
            ) : (
              <div className="overflow-y-auto max-h-[560px] border border-slate-100 rounded-xl scrollbar-thin">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                      <th className="p-3 w-36">Học sinh</th>
                      <th className="p-3 w-32">Loại ghi nhận</th>
                      <th className="p-3">Nội dung ghi chú</th>
                      <th className="p-3 w-24 text-right">Thời gian</th>
                      <th className="p-3 w-12 text-center">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => {
                      let badge = (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          {log.log_type}
                        </span>
                      );

                      if (log.log_type === 'phat_bieu') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                            💬 Phát biểu (+{log.count || 1})
                          </span>
                        );
                      } else if (log.log_type === 'bi_nhac') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                            ⚠️ Bị nhắc (+{log.count || 1})
                          </span>
                        );
                      } else if (log.log_type === 'tich_cuc') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                            ❤️ Khen ngợi
                          </span>
                        );
                      } else if (log.log_type === 'dong_phuc') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                            👔 Đồng phục
                          </span>
                        );
                      } else if (log.log_type === 'do_dung') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-800 border border-orange-200 font-semibold">
                            🎒 Đồ dùng
                          </span>
                        );
                      } else if (log.log_type === 'an_ban_tru') {
                        badge = (
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                            🍱 Bán trú
                          </span>
                        );
                      }

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold text-slate-900">
                            <span
                              onClick={() => onSelectStudent(log.student_id)}
                              className="hover:text-sky-600 cursor-pointer underline decoration-dotted"
                            >
                              {log.student_name}
                            </span>
                            <div className="text-[10px] font-mono text-slate-400 font-normal">
                              {log.student_code}
                            </div>
                          </td>
                          <td className="p-3">{badge}</td>
                          <td className="p-3 text-slate-700 leading-snug">
                            {log.notes || <span className="text-slate-300 italic">Không có ghi chú</span>}
                          </td>
                          <td className="p-3 text-right font-mono text-[11px] text-slate-400">
                            {log.date}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setDeleteTargetId(log.id);
                                setIsConfirmDeleteOpen(true);
                              }}
                              className="p-1 rounded text-slate-300 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        title="Xóa bản ghi nhận này?"
        message="Bản ghi sẽ bị xóa khỏi lịch sử và trừ bớt số lượt tương ứng."
        confirmLabel="Xóa"
        isDestructive
        onConfirm={handleDeleteLog}
        onCancel={() => {
          setIsConfirmDeleteOpen(false);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
};
