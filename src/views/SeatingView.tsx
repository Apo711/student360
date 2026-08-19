import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SeatingPosition, Student } from '../types';
import { QuickLogModal } from '../components/QuickLogModal';
import {
  Grid3X3,
  Shuffle,
  RotateCcw,
  Zap,
  Users,
  X,
} from 'lucide-react';

interface SeatingViewProps {
  currentDate: string;
  onSelectStudent: (studentId: string) => void;
}

export const SeatingView: React.FC<SeatingViewProps> = ({ currentDate, onSelectStudent }) => {
  const { showSuccess, showError } = useToast();

  const [grid, setGrid] = useState<{ rows: number; cols: number }>({ rows: 5, cols: 6 });
  const [seats, setSeats] = useState<SeatingPosition[]>([]);
  const [unassigned, setUnassigned] = useState<Array<{ id: string; full_name: string; student_code: string }>>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Selected seat for swapping or assigning
  const [selectedSeatKey, setSelectedSeatKey] = useState<string | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState<boolean>(false);

  // Quick Log modal trigger from desk
  const [quickLogStudentId, setQuickLogStudentId] = useState<string | null>(null);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState<boolean>(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [seatingRes, studentsRes] = await Promise.all([
        api.getSeating(),
        api.getStudents(),
      ]);
      setGrid(seatingRes.grid || { rows: 5, cols: 6 });
      setSeats(seatingRes.seats || []);
      setUnassigned(seatingRes.unassigned || []);
      setStudents(studentsRes.data || []);
    } catch (err: any) {
      showError('Lỗi tải sơ đồ lớp', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Shuffle randomly
  const handleShuffle = async () => {
    try {
      await api.shuffleSeating(grid.rows, grid.cols);
      showSuccess('Đã xáo trộn chỗ ngồi ngẫu nhiên!');
      loadData();
    } catch (err: any) {
      showError('Lỗi xáo trộn', err.message);
    }
  };

  // Reset to empty
  const handleReset = async () => {
    try {
      await api.resetSeating();
      showSuccess('Đã làm trống sơ đồ chỗ ngồi');
      loadData();
    } catch (err: any) {
      showError('Lỗi đặt lại', err.message);
    }
  };

  // Build a fast lookup: `${row}_${col}` -> SeatingPosition
  const seatMap = new Map<string, SeatingPosition>();
  seats.forEach((s) => {
    seatMap.set(`${s.row_index}_${s.col_index}`, s);
  });

  // Seat click handler
  const handleSeatClick = async (r: number, c: number) => {
    const seatKey = `${r}_${c}`;

    if (!selectedSeatKey) {
      // First click selects seat
      setSelectedSeatKey(seatKey);
    } else if (selectedSeatKey === seatKey) {
      // Clicked same seat -> open assign modal
      setIsAssignModalOpen(true);
    } else {
      // Swap two seats!
      const [r1, c1] = selectedSeatKey.split('_').map(Number);
      const s1 = seatMap.get(selectedSeatKey);
      const s2 = seatMap.get(seatKey);

      const nextSeats = seats.filter(
        (s) => !(s.row_index === r1 && s.col_index === c1) && !(s.row_index === r && s.col_index === c)
      );

      if (s1) {
        nextSeats.push({ ...s1, row_index: r, col_index: c });
      }
      if (s2) {
        nextSeats.push({ ...s2, row_index: r1, col_index: c1 });
      }

      try {
        await api.saveSeating({
          grid,
          seats: nextSeats.map((s) => ({
            student_id: s.student_id,
            row_index: s.row_index,
            col_index: s.col_index,
          })),
        });
        showSuccess('Đã đổi chỗ thành công');
        loadData();
      } catch (err: any) {
        showError('Lỗi đổi chỗ', err.message);
      }
      setSelectedSeatKey(null);
    }
  };

  // Assign a student to selected seat
  const handleAssignStudent = async (studentId: string | null) => {
    if (!selectedSeatKey) return;
    const [r, c] = selectedSeatKey.split('_').map(Number);

    // Remove student from anywhere else and from current seat
    const nextSeats = seats.filter(
      (s) => s.student_id !== studentId && !(s.row_index === r && s.col_index === c)
    );

    if (studentId) {
      const studentObj = students.find((st) => st.id === studentId);
      if (studentObj) {
        nextSeats.push({
          id: `seat_${studentId}`,
          student_id: studentId,
          full_name: studentObj.full_name,
          student_code: studentObj.student_code,
          avatar: studentObj.avatar,
          gender: studentObj.gender,
          row_index: r,
          col_index: c,
        });
      }
    }

    try {
      await api.saveSeating({
        grid,
        seats: nextSeats.map((s) => ({
          student_id: s.student_id,
          row_index: s.row_index,
          col_index: s.col_index,
        })),
      });
      showSuccess('Đã cập nhật chỗ ngồi');
      loadData();
    } catch (err: any) {
      showError('Lỗi xếp chỗ', err.message);
    }

    setIsAssignModalOpen(false);
    setSelectedSeatKey(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Controls Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-1">
            <Grid3X3 className="w-4 h-4" />
            <span>Không gian lớp học</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Sơ đồ Chỗ ngồi Lớp học
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Nhấp 1 ô rồi nhấp ô thứ hai để <strong>Đổi chỗ (Swap)</strong>. Nhấp 2 lần vào 1 ô để gán học sinh. Ghi nhận tức thì từ bàn học.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Row x Col config */}
          <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs">
            <span className="text-slate-500 font-semibold px-1">Lưới:</span>
            <select
              value={grid.rows}
              onChange={(e) => {
                const r = parseInt(e.target.value) || 5;
                setGrid((prev) => ({ ...prev, rows: r }));
                api.saveSeating({
                  grid: { rows: r, cols: grid.cols },
                  seats: seats.map((s) => ({
                    student_id: s.student_id,
                    row_index: s.row_index,
                    col_index: s.col_index,
                  })),
                });
              }}
              className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-bold text-slate-800"
            >
              {[3, 4, 5, 6, 7].map((r) => (
                <option key={r} value={r}>
                  {r} hàng
                </option>
              ))}
            </select>
            <span className="text-slate-400">×</span>
            <select
              value={grid.cols}
              onChange={(e) => {
                const c = parseInt(e.target.value) || 6;
                setGrid((prev) => ({ ...prev, cols: c }));
                api.saveSeating({
                  grid: { rows: grid.rows, cols: c },
                  seats: seats.map((s) => ({
                    student_id: s.student_id,
                    row_index: s.row_index,
                    col_index: s.col_index,
                  })),
                });
              }}
              className="bg-white border border-slate-200 rounded px-1.5 py-0.5 font-bold text-slate-800"
            >
              {[4, 5, 6, 7, 8].map((c) => (
                <option key={c} value={c}>
                  {c} cột
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleShuffle}
            className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs border border-indigo-200 transition-colors flex items-center gap-1.5 shadow-2xs"
          >
            <Shuffle className="w-4 h-4" />
            <span>Xáo trộn (Shuffle)</span>
          </button>

          <button
            onClick={handleReset}
            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 font-medium text-xs border border-slate-200 transition-colors flex items-center gap-1"
            title="Làm trống sơ đồ"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Podium (Bục giảng & Bảng) */}
      <div className="max-w-xl mx-auto text-center">
        <div className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white shadow-sm border border-slate-700 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2">
          <span>🎓 BỤC GIẢNG &amp; BẢNG ĐEN LỚP HỌC</span>
        </div>
      </div>

      {/* Seating Grid */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs overflow-x-auto">
        <div className="min-w-[650px] space-y-3">
          {Array.from({ length: grid.rows }).map((_, r) => (
            <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: grid.cols }).map((_, c) => {
                const seatKey = `${r}_${c}`;
                const seatItem = seatMap.get(seatKey);
                const isSelected = selectedSeatKey === seatKey;

                return (
                  <div
                    key={seatKey}
                    onClick={() => handleSeatClick(r, c)}
                    className={`h-24 p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between relative group ${
                      isSelected
                        ? 'border-sky-500 ring-2 ring-sky-500 bg-sky-50 shadow-md scale-102'
                        : seatItem
                        ? 'border-slate-200 bg-white hover:border-sky-300 hover:shadow-xs'
                        : 'border-dashed border-slate-200 bg-slate-50/50 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {seatItem ? (
                      <>
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate leading-tight group-hover:text-sky-700">
                              {seatItem.full_name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {seatItem.student_code}
                            </div>
                          </div>

                          <div className="w-5 h-5 rounded-full bg-sky-100 text-sky-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                            {seatItem.full_name.charAt(0)}
                          </div>
                        </div>

                        {/* Direct Quick Log Action Button on Desk */}
                        <div className="flex items-center justify-end pt-1 border-t border-slate-100 text-[10px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setQuickLogStudentId(seatItem.student_id);
                              setIsQuickLogOpen(true);
                            }}
                            className="px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold shadow-2xs transition-colors flex items-center gap-0.5"
                            title="Ghi nhận cho em này"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Ghi</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-300 group-hover:text-slate-500">
                        <span className="text-[11px] font-semibold">Bàn {r + 1}-{c + 1}</span>
                        <span className="text-[9px] text-slate-400">+ Gán HS</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Unassigned Students Tray */}
      {unassigned.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
          <div className="text-xs font-bold text-amber-950 mb-2 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-600" />
            <span>Học sinh chưa được xếp chỗ ({unassigned.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {unassigned.map((s) => (
              <span
                key={s.id}
                onClick={() => onSelectStudent(s.id)}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-slate-800 font-medium hover:border-amber-400 cursor-pointer shadow-2xs"
              >
                {s.full_name} ({s.student_code})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* --- MODAL: ASSIGN STUDENT TO SEAT --- */}
      {isAssignModalOpen && selectedSeatKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Xếp chỗ cho ô bàn ({selectedSeatKey.replace('_', ' - hàng/cột: ')})
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-500">Chọn một học sinh từ danh sách để gán vào vị trí này:</p>

              <div className="max-h-64 overflow-y-auto space-y-1.5 border border-slate-100 p-2 rounded-xl scrollbar-thin">
                <button
                  type="button"
                  onClick={() => handleAssignStudent(null)}
                  className="w-full p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-left text-xs transition-colors"
                >
                  ✕ Để trống bàn này (Hủy gán)
                </button>

                {students.map((s) => {
                  const isCur = seatMap.get(selectedSeatKey)?.student_id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleAssignStudent(s.id)}
                      className={`w-full p-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors ${
                        isCur
                          ? 'bg-sky-500 text-white font-bold'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <span className="truncate">{s.full_name}</span>
                      <span className="font-mono text-[10px] opacity-75">{s.student_code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Log Modal Triggered from Seat */}
      {isQuickLogOpen && quickLogStudentId && (
        <QuickLogModal
          isOpen={isQuickLogOpen}
          onClose={() => {
            setIsQuickLogOpen(false);
            setQuickLogStudentId(null);
          }}
          currentDate={currentDate}
          preselectedStudentId={quickLogStudentId}
          onSuccess={loadData}
        />
      )}
    </div>
  );
};
