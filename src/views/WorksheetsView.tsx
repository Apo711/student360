import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Worksheet, StudentWorksheetScoreRow, Student } from '../types';
import { EmptyState } from '../components/EmptyState';
import {
  FileSpreadsheet,
  Plus,
  Save,
  FileText,
  Trash2,
} from 'lucide-react';

interface WorksheetsViewProps {
  currentDate: string;
  onSelectStudent: (studentId: string) => void;
}

export const WorksheetsView: React.FC<WorksheetsViewProps> = ({
  currentDate,
  onSelectStudent,
}) => {
  const { showSuccess, showError } = useToast();

  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedWorksheetId, setSelectedWorksheetId] = useState<string | null>(null);
  const [stats, setStats] = useState<{ average: number; max: number; min: number; count: number } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSavingScores, setIsSavingScores] = useState<boolean>(false);

  // New Worksheet Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [subjectCode, setSubjectCode] = useState<string>('TOAN');
  const [maxScore, setMaxScore] = useState<number>(10);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Score editing map: studentId -> { score, notes }
  const [scoreInputs, setScoreInputs] = useState<Record<string, { score: string; notes: string }>>({});

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      const [wsRes, stuRes] = await Promise.all([
        api.getWorksheets(),
        api.getStudents(),
      ]);
      setWorksheets(wsRes.data);
      setStudents(stuRes.data);

      if (wsRes.data.length > 0 && !selectedWorksheetId) {
        setSelectedWorksheetId(wsRes.data[0].id);
      }
    } catch (err: any) {
      showError('Lỗi tải phiếu bài tập', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Load scores when selected worksheet changes
  useEffect(() => {
    if (!selectedWorksheetId) return;

    const loadWorksheetScores = async () => {
      try {
        const res = await api.getWorksheetScores(selectedWorksheetId);
        const scoreData = res.data;
        const scoreList = scoreData?.scores || [];
        setStats(scoreData?.stats || null);

        // Pre-fill score inputs
        const map: Record<string, { score: string; notes: string }> = {};
        students.forEach((s) => {
          map[s.id] = { score: '', notes: '' };
        });

        scoreList.forEach((sc: any) => {
          map[sc.student_id] = {
            score: sc.score !== null && sc.score !== undefined ? String(sc.score) : '',
            notes: sc.notes || '',
          };
        });

        setScoreInputs(map);
      } catch (err: any) {
        console.error('Failed to load scores', err);
      }
    };

    loadWorksheetScores();
  }, [selectedWorksheetId, students]);

  // Create Worksheet
  const handleCreateWorksheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      showError('Vui lòng nhập tên phiếu bài tập');
      return;
    }

    try {
      const res = await api.createWorksheet({
        title,
        subject_code: subjectCode,
        max_score: maxScore,
        date: currentDate,
        file: pdfFile || undefined,
      });

      showSuccess('Tạo phiếu bài tập thành công');
      setIsCreateModalOpen(false);
      setTitle('');
      setPdfFile(null);
      loadInitialData();
      if (res.data?.id) setSelectedWorksheetId(res.data.id);
    } catch (err: any) {
      showError('Lỗi tạo phiếu bài tập', err.message);
    }
  };

  // Save All Scores
  const handleSaveAllScores = async () => {
    if (!selectedWorksheetId) return;
    setIsSavingScores(true);

    try {
      const payload = (Object.entries(scoreInputs) as [string, { score: string; notes: string }][]).map(([studentId, val]) => ({
        student_id: studentId,
        score: val.score !== '' ? parseFloat(val.score) : null,
        notes: val.notes || undefined,
      }));

      const res = await api.saveWorksheetScores(selectedWorksheetId, payload);
      if (res.stats) setStats(res.stats);
      showSuccess('Đã lưu điểm cho toàn lớp!');
    } catch (err: any) {
      showError('Lỗi lưu điểm', err.message);
    } finally {
      setIsSavingScores(false);
    }
  };

  // Delete Worksheet
  const handleDeleteWorksheet = async (id: string) => {
    try {
      await api.deleteWorksheet(id);
      showSuccess('Đã xóa phiếu bài tập');
      setSelectedWorksheetId(null);
      loadInitialData();
    } catch (err: any) {
      showError('Lỗi xóa', err.message);
    }
  };

  const currentWorksheet = worksheets.find((w) => w.id === selectedWorksheetId);

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-1">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Đánh giá thường xuyên</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Phiếu Bài Tập &amp; Nhập Điểm Nhanh
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Tải lên file PDF phiếu bài tập, nhập điểm trực tiếp cho cả lớp dạng bảng và tự động tổng hợp phổ điểm thống kê.
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>+ Thêm Phiếu bài tập mới</span>
        </button>
      </div>

      {/* Main Split Layout: Left Worksheet Selector vs Right Score Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (4 Cols): List of Worksheets */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Danh sách Phiếu bài tập ({worksheets.length})
            </h3>

            {worksheets.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Chưa có phiếu bài tập nào được tạo.
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-thin">
                {worksheets.map((ws) => {
                  const isSelected = ws.id === selectedWorksheetId;
                  return (
                    <div
                      key={ws.id}
                      onClick={() => setSelectedWorksheetId(ws.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                        isSelected
                          ? 'bg-emerald-50/60 border-emerald-400 shadow-2xs'
                          : 'bg-slate-50/50 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            {ws.subject_code}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900 truncate">{ws.title}</h4>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Thang: <span className="font-bold">{ws.max_score}đ</span> · Ngày: {ws.date}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteWorksheet(ws.id);
                        }}
                        className="p-1 text-slate-300 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right (8 Cols): Score Entry Table & Stats */}
        <div className="lg:col-span-8 space-y-4">
          {!currentWorksheet ? (
            <EmptyState
              icon={<FileSpreadsheet className="w-6 h-6" />}
              title="Chưa chọn phiếu bài tập"
              description="Vui lòng chọn một phiếu bài tập từ danh sách bên trái hoặc tạo phiếu mới."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-5">
              {/* Header Info & File Link */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{currentWorksheet.title}</h3>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Thang {currentWorksheet.max_score} điểm
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Môn {currentWorksheet.subject_code} · Ngày giao: {currentWorksheet.date}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {currentWorksheet.file_url && (
                    <a
                      href={currentWorksheet.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Xem file PDF</span>
                    </a>
                  )}

                  <button
                    disabled={isSavingScores}
                    onClick={handleSaveAllScores}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingScores ? 'Đang lưu...' : 'Lưu toàn bộ điểm'}</span>
                  </button>
                </div>
              </div>

              {/* Statistics strip */}
              {stats && (
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                    <div className="text-[11px] text-emerald-700 font-semibold">Điểm trung bình</div>
                    <div className="text-base font-bold text-emerald-950 mt-0.5">{stats.average}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100">
                    <div className="text-[11px] text-sky-700 font-semibold">Điểm cao nhất</div>
                    <div className="text-base font-bold text-sky-950 mt-0.5">{stats.max}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100">
                    <div className="text-[11px] text-amber-700 font-semibold">Điểm thấp nhất</div>
                    <div className="text-base font-bold text-amber-950 mt-0.5">{stats.min}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100 border border-slate-200">
                    <div className="text-[11px] text-slate-600 font-semibold">Đã chấm / Sĩ số</div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {stats.count} / {students.length}
                    </div>
                  </div>
                </div>
              )}

              {/* Editable Score Table */}
              <div className="overflow-y-auto max-h-[480px] border border-slate-200 rounded-xl scrollbar-thin">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
                      <th className="p-3 w-12 text-center">STT</th>
                      <th className="p-3 w-32">Mã HS</th>
                      <th className="p-3 w-44">Họ và tên</th>
                      <th className="p-3 w-28">Điểm số (/{currentWorksheet.max_score})</th>
                      <th className="p-3">Ghi chú nhận xét bài làm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((stu, idx) => {
                      const curVal = scoreInputs[stu.id] || { score: '', notes: '' };
                      return (
                        <tr key={stu.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-3 font-mono text-slate-600">{stu.student_code}</td>
                          <td className="p-3 font-bold text-slate-900">
                            <span
                              onClick={() => onSelectStudent(stu.id)}
                              className="hover:text-sky-600 cursor-pointer underline decoration-dotted"
                            >
                              {stu.full_name}
                            </span>
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              max={currentWorksheet.max_score}
                              step={0.25}
                              placeholder="0.0"
                              value={curVal.score}
                              onChange={(e) => {
                                const val = e.target.value;
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [stu.id]: { ...prev[stu.id], score: val },
                                }));
                              }}
                              className="w-20 px-2 py-1 rounded border border-slate-300 font-bold text-emerald-800 text-center focus:border-emerald-500 focus:outline-none bg-white"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              placeholder="Ghi chú lỗi sai hoặc khen ngợi..."
                              value={curVal.notes}
                              onChange={(e) => {
                                const val = e.target.value;
                                setScoreInputs((prev) => ({
                                  ...prev,
                                  [stu.id]: { ...prev[stu.id], notes: val },
                                }));
                              }}
                              className="w-full px-2.5 py-1 rounded border border-slate-200 text-slate-800 focus:border-emerald-500 focus:outline-none"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom save trigger */}
              <div className="flex items-center justify-end">
                <button
                  disabled={isSavingScores}
                  onClick={handleSaveAllScores}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingScores ? 'Đang lưu...' : 'Lưu toàn bộ điểm'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- MODAL: CREATE WORKSHEET --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Tạo Phiếu bài tập mới</span>
            </h3>

            <form onSubmit={handleCreateWorksheet} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên phiếu bài tập *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Phiếu Toán tuần 5 - Phép nhân, Bài kiểm tra 15p..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mã môn</label>
                  <input
                    type="text"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Thang điểm tối đa</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={maxScore}
                    onChange={(e) => setMaxScore(parseInt(e.target.value) || 10)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none font-bold"
                  />
                </div>
              </div>

              {/* Upload file PDF/Image */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Đính kèm File PDF/Ảnh (Tùy chọn)</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-xl border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50/50 text-center cursor-pointer"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,image/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setPdfFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                  <FileText className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                  <span className="text-slate-700 font-medium">
                    {pdfFile ? pdfFile.name : 'Nhấp để chọn file PDF bài tập'}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Tạo phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
