import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AttendanceException, Student, AttendanceStatus } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import {
  CalendarCheck,
  Plus,
  Trash2,
  CheckCircle,
} from 'lucide-react';

interface AttendanceViewProps {
  currentDate: string;
  onSelectStudent: (studentId: string) => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ currentDate, onSelectStudent }) => {
  const { showSuccess, showError } = useToast();

  const [date, setDate] = useState<string>(currentDate);
  const [exceptions, setExceptions] = useState<AttendanceException[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Add Exception Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formStatus, setFormStatus] = useState<AttendanceStatus>('vang_co_phep');
  const [formNotes, setFormNotes] = useState<string>('');

  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [attRes, stuRes] = await Promise.all([
        api.getAttendance(date),
        api.getStudents(),
      ]);
      setExceptions(attRes.data);
      setStudents(stuRes.data);
    } catch (err: any) {
      showError('Lỗi tải chuyên cần', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [date]);

  const handleAddException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentId) {
      showError('Vui lòng chọn học sinh');
      return;
    }

    try {
      await api.saveAttendance({
        student_id: formStudentId,
        date: date,
        status: formStatus,
        notes: formNotes,
      });

      showSuccess('Đã lưu ngoại lệ chuyên cần');
      setIsAddModalOpen(false);
      setFormStudentId('');
      setFormNotes('');
      loadData();
    } catch (err: any) {
      showError('Lỗi lưu điểm danh', err.message);
    }
  };

  const handleUpdateStatus = async (
    exc: AttendanceException,
    newStatus: AttendanceStatus
  ) => {
    try {
      await api.saveAttendance({
        student_id: exc.student_id,
        date: exc.date,
        status: newStatus,
        notes: exc.notes,
      });
      showSuccess('Đã cập nhật trạng thái');
      loadData();
    } catch (err: any) {
      showError('Lỗi', err.message);
    }
  };

  const handleDeleteException = async () => {
    if (!deleteTargetId) return;
    try {
      await api.deleteAttendance(deleteTargetId);
      showSuccess('Đã xóa ngoại lệ (Học sinh được đánh dấu Có mặt)');
      setIsConfirmDeleteOpen(false);
      setDeleteTargetId(null);
      loadData();
    } catch (err: any) {
      showError('Lỗi xóa', err.message);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-700 text-xs font-bold uppercase tracking-wider mb-1">
            <CalendarCheck className="w-4 h-4" />
            <span>Chuyên cần ngoại lệ</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Điểm danh ngày {date}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Nguyên tắc tối giản: Mặc định tất cả học sinh đều <strong>CÓ MẶT</strong>. Giáo viên chỉ ghi nhận các trường hợp vắng hoặc đi trễ phát sinh.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50"
          />

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Ghi nhận vắng / trễ</span>
          </button>
        </div>
      </div>

      {/* Info Callout */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-950">
        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Trạng thái chuyên cần hôm nay:</strong> Tổng sĩ số {students.length} học sinh. Có{' '}
          <strong>{students.length - exceptions.length}</strong> học sinh có mặt đầy đủ,{' '}
          <strong>{exceptions.length}</strong> trường hợp ngoại lệ (vắng/trễ/về sớm).
        </div>
      </div>

      {/* Exceptions List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Danh sách học sinh vắng / đi trễ ({exceptions.length})
          </h3>
        </div>

        {exceptions.length === 0 ? (
          <EmptyState
            icon={<CheckCircle className="w-6 h-6 text-emerald-600" />}
            title="Tuyệt vời! Không có ngoại lệ nào."
            description={`Tất cả ${students.length} học sinh đều có mặt đầy đủ trong ngày ${date}.`}
            actionButton={
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200"
              >
                + Thêm ngoại lệ nếu có học sinh nghỉ
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <th className="p-3.5 w-12 text-center">STT</th>
                  <th className="p-3.5 w-44">Học sinh</th>
                  <th className="p-3.5 w-48">Trạng thái chuyên cần</th>
                  <th className="p-3.5">Lý do &amp; Ghi chú của phụ huynh</th>
                  <th className="p-3.5 w-20 text-center">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exceptions.map((exc, idx) => (
                  <tr key={exc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 text-center text-slate-400 font-mono">{idx + 1}</td>
                    <td className="p-3.5">
                      <div
                        onClick={() => onSelectStudent(exc.student_id)}
                        className="font-bold text-slate-900 hover:text-sky-600 cursor-pointer underline decoration-dotted"
                      >
                        {exc.student_name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 font-normal">
                        {exc.student_code}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={exc.status}
                        onChange={(e) => handleUpdateStatus(exc, e.target.value as AttendanceStatus)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 bg-white cursor-pointer focus:outline-none"
                      >
                        <option value="vang_co_phep">🔴 Vắng có phép</option>
                        <option value="vang_khong_phep">🚫 Vắng không phép</option>
                        <option value="vang_tiet">⚠️ Vắng tiết</option>
                        <option value="di_tre">⏰ Đi trễ</option>
                        <option value="ve_som">🏃 Về sớm</option>
                      </select>
                    </td>
                    <td className="p-3.5 text-slate-700 leading-snug">
                      {exc.notes || <span className="text-slate-300 italic">Không có ghi chú lý do</span>}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => {
                          setDeleteTargetId(exc.id);
                          setIsConfirmDeleteOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Xóa ngoại lệ (Chuyển thành có mặt)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- MODAL: ADD ATTENDANCE EXCEPTION --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4 text-rose-600" />
              <span>Ghi nhận Ngoại lệ chuyên cần ({date})</span>
            </h3>

            <form onSubmit={handleAddException} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chọn học sinh *</label>
                <select
                  required
                  value={formStudentId}
                  onChange={(e) => setFormStudentId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none bg-white text-slate-900 font-medium"
                >
                  <option value="">-- Chọn học sinh từ danh sách --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.student_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Trạng thái ngoại lệ *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormStatus('vang_co_phep')}
                    className={`p-2 rounded-lg border text-left font-bold transition-all ${
                      formStatus === 'vang_co_phep'
                        ? 'bg-rose-50 text-rose-800 border-rose-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    🔴 Vắng có phép
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormStatus('vang_khong_phep')}
                    className={`p-2 rounded-lg border text-left font-bold transition-all ${
                      formStatus === 'vang_khong_phep'
                        ? 'bg-rose-100 text-rose-900 border-rose-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    🚫 Vắng không phép
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormStatus('di_tre')}
                    className={`p-2 rounded-lg border text-left font-bold transition-all ${
                      formStatus === 'di_tre'
                        ? 'bg-amber-50 text-amber-800 border-amber-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    ⏰ Đi trễ
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormStatus('ve_som')}
                    className={`p-2 rounded-lg border text-left font-bold transition-all ${
                      formStatus === 've_som'
                        ? 'bg-indigo-50 text-indigo-800 border-indigo-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    🏃 Về sớm
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Lý do / Ghi chú</label>
                <textarea
                  rows={2}
                  placeholder="VD: Phụ huynh xin nghỉ do ốm sốt, Gia đình có việc bận..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  Lưu ngoại lệ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        title="Học sinh này đã có mặt?"
        message="Xóa ngoại lệ sẽ khôi phục trạng thái Có mặt đầy đủ cho học sinh trong ngày này."
        confirmLabel="Khôi phục Có mặt"
        onConfirm={handleDeleteException}
        onCancel={() => {
          setIsConfirmDeleteOpen(false);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
};
