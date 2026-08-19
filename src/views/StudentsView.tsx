import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Student, ImportReport } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import {
  Users,
  Search,
  Plus,
  Upload,
  Trash2,
  Edit3,
  CheckSquare,
  Square,
  ArrowUpDown,
  Phone,
  MessageSquare,
  AlertTriangle,
  Star,
  X,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';

interface StudentsViewProps {
  onSelectStudent: (studentId: string) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({ onSelectStudent }) => {
  const { showSuccess, showError } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'name' | 'code' | 'speech' | 'warning'>('name');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isQuickEditOpen, setIsQuickEditOpen] = useState<boolean>(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Import State
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Quick edit table state
  const [quickEditRows, setQuickEditRows] = useState<
    Array<{
      id: string;
      student_code: string;
      full_name: string;
      father_name: string;
      father_phone: string;
      mother_name: string;
      mother_phone: string;
    }>
  >([]);

  // Add Form state
  const [newStudent, setNewStudent] = useState({
    student_code: '',
    full_name: '',
    birth_date: '',
    gender: 'Nam',
    interests: '',
    personality_traits: '',
    strong_subjects: '',
    support_needed_subjects: '',
    father_name: '',
    father_phone: '',
    mother_name: '',
    mother_phone: '',
  });

  const loadStudents = async () => {
    setIsLoading(true);
    try {
      const res = await api.getStudents();
      setStudents(res.data);
    } catch (err: any) {
      showError('Lỗi tải danh sách học sinh', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  // Filter & Sort
  const filteredStudents = students
    .filter((s) => {
      const q = searchTerm.toLowerCase();
      const nameMatch = s.full_name.toLowerCase().includes(q);
      const codeMatch = s.student_code.toLowerCase().includes(q);
      const parentMatch = s.parents?.some(
        (p) => p.full_name.toLowerCase().includes(q) || p.phone.includes(q)
      );
      return nameMatch || codeMatch || parentMatch;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.full_name.localeCompare(b.full_name);
      if (sortBy === 'code') return a.student_code.localeCompare(b.student_code);
      if (sortBy === 'speech') return (b.speech_count || 0) - (a.speech_count || 0);
      if (sortBy === 'warning') return (b.warning_count || 0) - (a.warning_count || 0);
      return 0;
    });

  // Toggle selection
  const handleToggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredStudents.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStudents.map((s) => s.id)));
    }
  };

  // Delete Handlers
  const handleConfirmDelete = async () => {
    try {
      if (deleteTargetId) {
        await api.deleteStudent(deleteTargetId);
        showSuccess('Đã xóa học sinh', 'Đã xóa học sinh và toàn bộ lịch sử liên quan.');
      } else if (selectedIds.size > 0) {
        await api.bulkDeleteStudents(Array.from(selectedIds));
        showSuccess('Đã xóa nhiều học sinh', `Đã xóa ${selectedIds.size} học sinh thành công.`);
        setSelectedIds(new Set());
      }
      setIsConfirmDeleteOpen(false);
      setDeleteTargetId(null);
      loadStudents();
    } catch (err: any) {
      showError('Lỗi xóa học sinh', err.message);
    }
  };

  // Open Quick Edit modal
  const handleOpenQuickEdit = () => {
    const rows = students.map((s) => {
      const father = s.parents?.find((p) => p.role === 'father');
      const mother = s.parents?.find((p) => p.role === 'mother');
      return {
        id: s.id,
        student_code: s.student_code,
        full_name: s.full_name,
        father_name: father?.full_name || '',
        father_phone: father?.phone || '',
        mother_name: mother?.full_name || '',
        mother_phone: mother?.phone || '',
      };
    });
    setQuickEditRows(rows);
    setIsQuickEditOpen(true);
  };

  const handleSaveQuickEdit = async () => {
    try {
      await api.quickUpdateStudents(quickEditRows);
      showSuccess('Cập nhật thành công', 'Đã lưu thay đổi mã học sinh và thông tin phụ huynh.');
      setIsQuickEditOpen(false);
      loadStudents();
    } catch (err: any) {
      showError('Lỗi lưu cập nhật', err.message);
    }
  };

  // Create Student
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudent.student_code || !newStudent.full_name) {
      showError('Thiếu thông tin', 'Vui lòng nhập Mã học sinh và Họ tên.');
      return;
    }

    try {
      await api.createStudent(newStudent);
      showSuccess('Thêm thành công', `Đã thêm học sinh ${newStudent.full_name}`);
      setIsAddModalOpen(false);
      setNewStudent({
        student_code: '',
        full_name: '',
        birth_date: '',
        gender: 'Nam',
        interests: '',
        personality_traits: '',
        strong_subjects: '',
        support_needed_subjects: '',
        father_name: '',
        father_phone: '',
        mother_name: '',
        mother_phone: '',
      });
      loadStudents();
    } catch (err: any) {
      showError('Lỗi thêm học sinh', err.message);
    }
  };

  // Import Excel
  const handleImportSubmit = async () => {
    if (!importFile) {
      showError('Chưa chọn file', 'Vui lòng chọn file Excel danh sách học sinh.');
      return;
    }

    setIsImporting(true);
    try {
      const res = await api.importStudentsExcel(importFile);
      setImportReport(res.report);
      showSuccess(
        'Import hoàn tất!',
        `Tạo mới: ${res.report.newStudents} HS · Bổ sung trường: ${res.report.supplemented} HS`
      );
      loadStudents();
    } catch (err: any) {
      showError('Lỗi import Excel', err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Control Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        {/* Search & Count */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="student-search-input"
              placeholder="Tìm theo tên, mã HS, tên phụ huynh, SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none bg-slate-50/50"
            />
          </div>

          <div className="text-xs font-semibold text-slate-500 shrink-0">
            Tổng: <span className="text-slate-900 font-bold">{filteredStudents.length}</span> HS
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {selectedIds.size > 0 && (
            <button
              onClick={() => {
                setDeleteTargetId(null);
                setIsConfirmDeleteOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs border border-rose-200 transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa ({selectedIds.size})</span>
            </button>
          )}

          <button
            id="btn-quick-edit-students"
            onClick={handleOpenQuickEdit}
            className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors flex items-center gap-1.5 shadow-2xs"
            title="Cập nhật nhanh mã & thông tin cha mẹ"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>Sửa nhanh mã &amp; PH</span>
          </button>

          <button
            id="btn-import-students-excel"
            onClick={() => {
              setImportReport(null);
              setImportFile(null);
              setIsImportModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs border border-emerald-200 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Excel</span>
          </button>

          <button
            id="btn-add-new-student"
            onClick={() => setIsAddModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm học sinh</span>
          </button>
        </div>
      </div>

      {/* Sorter & Select All toolbar */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <button
          onClick={handleSelectAll}
          className="flex items-center gap-1.5 font-medium hover:text-slate-900 transition-colors"
        >
          {selectedIds.size > 0 && selectedIds.size === filteredStudents.length ? (
            <CheckSquare className="w-4 h-4 text-sky-600" />
          ) : (
            <Square className="w-4 h-4 text-slate-400" />
          )}
          <span>{selectedIds.size > 0 ? `Đã chọn ${selectedIds.size} em` : 'Chọn tất cả'}</span>
        </button>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
          <span>Sắp xếp theo:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-transparent border-none text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value="name">Tên học sinh (A-Z)</option>
            <option value="code">Mã học sinh</option>
            <option value="speech">Số lượt phát biểu</option>
            <option value="warning">Số lần bị nhắc nhở</option>
          </select>
        </div>
      </div>

      {/* Student Cards Grid */}
      {filteredStudents.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="Chưa có học sinh nào"
          description="Lớp học chưa có dữ liệu. Bạn có thể thêm thủ công từng học sinh hoặc Import file danh sách từ Excel trường."
          actionButton={
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs shadow-xs"
              >
                Import Excel
              </button>
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white font-semibold text-xs shadow-xs"
              >
                + Thêm học sinh
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredStudents.map((stu) => {
            const isSelected = selectedIds.has(stu.id);
            const father = stu.parents?.find((p) => p.role === 'father');
            const mother = stu.parents?.find((p) => p.role === 'mother');

            return (
              <div
                key={stu.id}
                id={`student-card-${stu.id}`}
                onClick={() => onSelectStudent(stu.id)}
                className={`p-4 rounded-2xl border bg-white shadow-2xs hover:shadow-md hover:border-sky-300 transition-all cursor-pointer relative group flex flex-col justify-between ${
                  isSelected ? 'border-sky-500 ring-1 ring-sky-500 bg-sky-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Card Header: Avatar, Name, Code, Select checkbox */}
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={(e) => handleToggleSelect(stu.id, e)}
                      className="mt-1 text-slate-400 hover:text-sky-600 transition-colors shrink-0"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-sky-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-400" />
                      )}
                    </button>

                    {/* Avatar Circle */}
                    <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center text-sm border border-sky-200 shrink-0 overflow-hidden">
                      {stu.avatar ? (
                        <img
                          src={stu.avatar}
                          alt={stu.full_name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        stu.full_name.charAt(0).toUpperCase()
                      )}
                    </div>

                    {/* Name & Code */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-sm font-bold text-slate-900 truncate group-hover:text-sky-700 transition-colors">
                          {stu.full_name}
                        </h4>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {stu.student_code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {stu.gender || 'Chưa rõ'} · Sinh: {stu.birth_date || 'Chưa ghi'}
                      </p>
                    </div>
                  </div>

                  {/* Highlights / Badges */}
                  <div className="flex items-center gap-1.5 flex-wrap mt-3 pt-3 border-t border-slate-100 text-[11px]">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-100 font-semibold">
                      <MessageSquare className="w-3 h-3 text-emerald-600" />
                      <span>{stu.speech_count || 0} phát biểu</span>
                    </span>

                    {stu.warning_count ? (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-100 font-semibold">
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>{stu.warning_count} bị nhắc</span>
                      </span>
                    ) : null}

                    {stu.milestone_count ? (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-100 font-semibold">
                        <Star className="w-3 h-3 text-purple-600" />
                        <span>{stu.milestone_count} tiến bộ</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Parents Summary Preview */}
                  <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                    {father && (
                      <div className="flex items-center gap-1.5 text-[11px] truncate">
                        <span className="text-slate-400 font-medium shrink-0">Bố:</span>
                        <span className="font-medium text-slate-800 truncate">{father.full_name}</span>
                        {father.phone && (
                          <span className="text-slate-500 font-mono flex items-center gap-0.5 shrink-0">
                            <Phone className="w-2.5 h-2.5 text-slate-400" />
                            {father.phone}
                          </span>
                        )}
                      </div>
                    )}
                    {mother && (
                      <div className="flex items-center gap-1.5 text-[11px] truncate">
                        <span className="text-slate-400 font-medium shrink-0">Mẹ:</span>
                        <span className="font-medium text-slate-800 truncate">{mother.full_name}</span>
                        {mother.phone && (
                          <span className="text-slate-500 font-mono flex items-center gap-0.5 shrink-0">
                            <Phone className="w-2.5 h-2.5 text-slate-400" />
                            {mother.phone}
                          </span>
                        )}
                      </div>
                    )}
                    {!father && !mother && (
                      <div className="text-[11px] text-slate-400 italic">Chưa có thông tin phụ huynh</div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Quick Actions */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-sky-600 font-semibold group-hover:underline">
                    Xem hồ sơ 360° →
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTargetId(stu.id);
                      setIsConfirmDeleteOpen(true);
                    }}
                    className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Xóa học sinh"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- MODAL 1: ADD STUDENT --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Thêm học sinh mới</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã học sinh *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: HS001, FPT1024..."
                    value={newStudent.student_code}
                    onChange={(e) => setNewStudent({ ...newStudent, student_code: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Nguyễn Văn An"
                    value={newStudent.full_name}
                    onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={newStudent.birth_date}
                    onChange={(e) => setNewStudent({ ...newStudent, birth_date: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Giới tính</label>
                  <select
                    value={newStudent.gender}
                    onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none bg-white"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>

              {/* Parents info */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="text-xs font-bold text-slate-800">Thông tin Phụ huynh (Tùy chọn)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Họ tên Bố</label>
                    <input
                      type="text"
                      placeholder="VD: Nguyễn Văn Ba"
                      value={newStudent.father_name}
                      onChange={(e) => setNewStudent({ ...newStudent, father_name: e.target.value })}
                      className="w-full text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">SĐT Bố</label>
                    <input
                      type="text"
                      placeholder="0912345678"
                      value={newStudent.father_phone}
                      onChange={(e) => setNewStudent({ ...newStudent, father_phone: e.target.value })}
                      className="w-full text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Họ tên Mẹ</label>
                    <input
                      type="text"
                      placeholder="VD: Trần Thị Mai"
                      value={newStudent.mother_name}
                      onChange={(e) => setNewStudent({ ...newStudent, mother_name: e.target.value })}
                      className="w-full text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">SĐT Mẹ</label>
                    <input
                      type="text"
                      placeholder="0987654321"
                      value={newStudent.mother_phone}
                      onChange={(e) => setNewStudent({ ...newStudent, mother_phone: e.target.value })}
                      className="w-full text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Interests & Subjects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Môn học mạnh</label>
                  <input
                    type="text"
                    placeholder="VD: Toán, STEM, Vẽ..."
                    value={newStudent.strong_subjects}
                    onChange={(e) => setNewStudent({ ...newStudent, strong_subjects: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Môn cần hỗ trợ</label>
                  <input
                    type="text"
                    placeholder="VD: Tiếng Việt (chính tả)..."
                    value={newStudent.support_needed_subjects}
                    onChange={(e) => setNewStudent({ ...newStudent, support_needed_subjects: e.target.value })}
                    className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs"
                >
                  Lưu học sinh
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: QUICK EDIT CODE & PARENTS TABLE --- */}
      {isQuickEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sửa nhanh Mã HS &amp; Thông tin Cha Mẹ</h3>
                <p className="text-[11px] text-slate-500">Chỉnh sửa trực tiếp dạng bảng và lưu một lần cho cả lớp</p>
              </div>
              <button
                onClick={() => setIsQuickEditOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 scrollbar-thin">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/75 text-slate-700 font-semibold border-b border-slate-200">
                    <th className="p-2.5 w-10">STT</th>
                    <th className="p-2.5 w-28">Mã HS *</th>
                    <th className="p-2.5 w-36">Họ tên HS</th>
                    <th className="p-2.5">Họ tên Bố</th>
                    <th className="p-2.5 w-28">SĐT Bố</th>
                    <th className="p-2.5">Họ tên Mẹ</th>
                    <th className="p-2.5 w-28">SĐT Mẹ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quickEditRows.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="p-2 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={row.student_code}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuickEditRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, student_code: val } : r))
                            );
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 font-mono text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-2 font-bold text-slate-800 truncate">{row.full_name}</td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={row.father_name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuickEditRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, father_name: val } : r))
                            );
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={row.father_phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuickEditRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, father_phone: val } : r))
                            );
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 font-mono text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={row.mother_name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuickEditRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, mother_name: val } : r))
                            );
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={row.mother_phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuickEditRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, mother_phone: val } : r))
                            );
                          }}
                          className="w-full px-2 py-1 rounded border border-slate-200 font-mono text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/90 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsQuickEditOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveQuickEdit}
                className="px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu toàn bộ thay đổi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 3: IMPORT EXCEL WITH PREVIEW & REPORT --- */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Import Danh sách học sinh từ Excel</h3>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900 leading-relaxed">
                <div className="font-bold mb-1">Quy tắc toàn vẹn dữ liệu:</div>
                <ul className="list-disc list-inside space-y-0.5 text-sky-800 text-[11px]">
                  <li>Mã học sinh (Mã HS) là định danh chính duy nhất.</li>
                  <li>Nếu Mã HS đã tồn tại: <strong>TUYỆT ĐỐI KHÔNG</strong> tạo trùng HS. Hệ thống chỉ bổ sung các trường hiện còn trống.</li>
                  <li>Tự động nhận diện linh hoạt các cột Họ tên, Ngày sinh, Giới tính, Cha, Mẹ, SĐT, v.v.</li>
                </ul>
              </div>

              {/* Upload Input */}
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
                      setImportFile(e.target.files[0]);
                      setImportReport(null);
                    }
                  }}
                  className="hidden"
                />
                <FileSpreadsheet className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-800">
                  {importFile ? importFile.name : 'Nhấp để chọn file Excel (.xlsx, .xls)'}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">Hỗ trợ file danh sách lớp mẫu của trường</p>
              </div>

              {/* Import Report summary if ready */}
              {importReport && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Kết quả Import:</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                      <div className="font-bold text-emerald-700 text-sm">{importReport.newStudents}</div>
                      <div className="text-[10px] text-emerald-600">Tạo mới</div>
                    </div>
                    <div className="p-2 rounded-lg bg-sky-50 border border-sky-200">
                      <div className="font-bold text-sky-700 text-sm">{importReport.supplemented}</div>
                      <div className="text-[10px] text-sky-600">Bổ sung trường</div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-100 border border-slate-200">
                      <div className="font-bold text-slate-700 text-sm">{importReport.skipped}</div>
                      <div className="text-[10px] text-slate-500">Giữ nguyên</div>
                    </div>
                  </div>

                  {importReport.errors.length > 0 && (
                    <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[11px] space-y-0.5">
                      <div className="font-bold">Lỗi phát sinh ({importReport.errors.length}):</div>
                      {importReport.errors.slice(0, 3).map((err, i) => (
                        <div key={i}>• {err}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/90 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={!importFile || isImporting}
                onClick={handleImportSubmit}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs"
              >
                {isImporting ? 'Đang xử lý...' : 'Bắt đầu Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Deletions */}
      <ConfirmDialog
        isOpen={isConfirmDeleteOpen}
        title={deleteTargetId ? 'Xóa học sinh này?' : `Xóa ${selectedIds.size} học sinh đã chọn?`}
        message="Hành động này sẽ xóa toàn bộ thông tin học sinh, lịch sử chuyên cần, phát biểu, điểm phiếu bài tập và phân tích liên quan."
        confirmLabel="Xóa vĩnh viễn"
        isDestructive
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setIsConfirmDeleteOpen(false);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
};
