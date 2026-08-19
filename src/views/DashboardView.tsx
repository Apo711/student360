import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  DashboardMetrics,
  LessonSession,
  AttendanceException,
  ActivityItem,
  Student,
  NavTab,
} from '../types';
import {
  Sparkles,
  ArrowRight,
  Plus,
  Zap,
} from 'lucide-react';

interface DashboardViewProps {
  currentDate: string;
  onNavigateTab: (tab: NavTab) => void;
  onOpenQuickLog: () => void;
  onSelectStudent: (studentId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentDate,
  onNavigateTab,
  onOpenQuickLog,
  onSelectStudent,
}) => {
  const { showSuccess, showError } = useToast();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [lessons, setLessons] = useState<LessonSession[]>([]);
  const [attendance, setAttendance] = useState<AttendanceException[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Quick 1-click log for student in Bento grid
  const [quickActionStudentId, setQuickActionStudentId] = useState<string | null>(null);

  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const [dashRes, stuRes] = await Promise.all([
        api.getDashboardToday(currentDate),
        api.getStudents(),
      ]);
      setMetrics(dashRes.metrics);
      setLessons(dashRes.lessons);
      setAttendance(dashRes.attendanceExceptions);
      setActivities(dashRes.recentActivities);
      setStudents(stuRes.data);
    } catch (err: any) {
      showError('Lỗi tải dữ liệu Dashboard', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [currentDate]);

  const handleQuickSpeech = async (studentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.createQuickLog({
        student_id: studentId,
        date: currentDate,
        log_type: 'phat_bieu',
        count: 1,
        notes: 'Phát biểu đóng góp xây dựng bài',
      });
      showSuccess('Đã cộng 1 lượt phát biểu!');
      loadDashboard();
    } catch (err: any) {
      showError('Lỗi ghi nhận', err.message);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return 'HS';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const activeLesson = lessons.length > 0 ? lessons[lessons.length - 1] : null;

  return (
    <div className="space-y-6 animate-in fade-in pb-10">
      {/* ========================================================================= */}
      {/* 1. TOP BENTO STATS GRID (4 Tiles) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {/* Sĩ số lớp */}
        <div
          onClick={() => onNavigateTab('students')}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between shadow-2xs hover:border-blue-300 hover:shadow-xs transition-all cursor-pointer group min-h-[110px]"
        >
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
            Sĩ số lớp
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold text-[#1E293B]">
              {metrics?.totalStudents || students.length || 32}
            </span>
            <span className="text-xs text-slate-400">học sinh</span>
          </div>
        </div>

        {/* Vắng hôm nay */}
        <div
          onClick={() => onNavigateTab('attendance')}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between shadow-2xs hover:border-rose-300 hover:shadow-xs transition-all cursor-pointer group min-h-[110px]"
        >
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
            Vắng hôm nay
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold text-[#EF4444]">
              {metrics?.attendanceExceptionCount !== undefined
                ? String(metrics.attendanceExceptionCount).padStart(2, '0')
                : '00'}
            </span>
            <span className="text-xs text-slate-400">
              {metrics?.attendanceExceptionCount === 0 ? 'đủ 100%' : 'ngoại lệ'}
            </span>
          </div>
        </div>

        {/* Phát biểu */}
        <div
          onClick={() => onNavigateTab('quick_logs')}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between shadow-2xs hover:border-emerald-300 hover:shadow-xs transition-all cursor-pointer group min-h-[110px]"
        >
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
            Phát biểu
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold text-[#10B981]">
              {metrics?.speechCount !== undefined
                ? String(metrics.speechCount).padStart(2, '0')
                : '00'}
            </span>
            <span className="text-xs text-slate-400">lượt hôm nay</span>
          </div>
        </div>

        {/* Tiến bộ */}
        <div
          onClick={() => onNavigateTab('weekend')}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between shadow-2xs hover:border-amber-300 hover:shadow-xs transition-all cursor-pointer group min-h-[110px]"
        >
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
            Tiến bộ
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-bold text-[#F59E0B]">
              {metrics?.milestonesCount !== undefined
                ? String(metrics.milestonesCount).padStart(2, '0')
                : '00'}
            </span>
            <span className="text-xs text-slate-400">khoảnh khắc</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MIDDLE BENTO ROW: CURRENT LESSON HERO (8 Cols) + AI INSIGHT (4 Cols) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CURRENT LESSON HERO TILE */}
        <div className="lg:col-span-8 bg-[#1E293B] rounded-2xl p-6 text-white relative overflow-hidden flex flex-col justify-between shadow-md min-h-[220px]">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 bg-blue-500 text-white rounded text-[10px] font-bold uppercase tracking-wider">
                {activeLesson ? 'Đang dạy' : 'Tiết học hôm nay'}
              </span>
              <span className="text-slate-400 text-xs font-medium">
                {currentDate}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
              {activeLesson
                ? `${activeLesson.subject_name}: ${activeLesson.lesson_name}`
                : 'Chưa chọn tiết học đang dạy'}
            </h2>

            <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-xl line-clamp-2">
              {activeLesson
                ? `Tiết PPCT: ${activeLesson.session_number} • ${activeLesson.notes || 'Chương trình chuẩn FPT Primary & Secondary'}`
                : 'Thầy/Cô có thể vào mục "Dạy hôm nay" để chọn bài học từ Syllabus hoặc thêm nhanh tiết dạy.'}
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 mt-6 pt-4 border-t border-slate-700/60">
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  Trạng thái
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-200">
                  {activeLesson ? 'Đang diễn ra' : 'Sẵn sàng'}
                </span>
              </div>
              <div className="w-px h-7 bg-slate-700"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  Phím tắt nhanh
                </span>
                <span className="text-xs sm:text-sm text-blue-400 font-mono font-semibold">
                  Phím N · Ghi nhận
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigateTab('teaching')}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-xs border border-white/15 transition-colors"
              >
                Đổi tiết dạy →
              </button>
              <button
                onClick={onOpenQuickLog}
                className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi nhận</span>
              </button>
            </div>
          </div>

          {/* Abstract glow decoration */}
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-blue-600 opacity-20 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* QUICK AI INSIGHT BENTO TILE */}
        <div className="lg:col-span-4 bg-[#F0F9FF] border border-[#BAE6FD] rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#0EA5E9] rounded-xl flex items-center justify-center text-white font-bold shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-[#0369A1] text-sm tracking-tight">
              AI Trợ lý học tập
            </span>
          </div>

          <div className="bg-white/90 p-3.5 rounded-xl text-xs leading-relaxed text-[#075985] border border-sky-100 shadow-2xs">
            {metrics && metrics.warningCount > 0 ? (
              <span>
                Hôm nay có <b>{metrics.warningCount} lượt nhắc nhở</b> nề nếp. Thầy/Cô nên dùng bảng AI Sư phạm để tổng hợp tin nhắn khéo léo trao đổi cùng phụ huynh chiều nay.
              </span>
            ) : (
              <span>
                Lớp học đang duy trì tinh thần rất tích cực với <b>{metrics?.speechCount || 0} lượt phát biểu</b>. Gợi ý thưởng sao khích lệ cho các nhóm học tập vào cuối giờ.
              </span>
            )}
          </div>

          <button
            onClick={() => onNavigateTab('ai_chat')}
            className="text-[11px] font-bold text-[#0EA5E9] uppercase tracking-wider text-left hover:underline flex items-center gap-1 mt-1 cursor-pointer"
          >
            <span>Xem phân tích lớp &amp; Hỏi AI →</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BOTTOM BENTO ROW: QUICK LOG LIST (7 Cols) + STUDENT QUICK GRID (5 Cols) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* QUICK LOG LIST (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm text-[#1E293B]">Hoạt động vừa ghi nhận</h3>
            </div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Thời gian thực
            </span>
          </div>

          <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[380px] scrollbar-thin">
            {activities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Chưa có hoạt động nào được ghi nhận hôm nay.
              </div>
            ) : (
              activities.slice(0, 8).map((act) => {
                let badgeStyle = 'bg-green-100 text-green-700';
                let badgeLabel = '✋ Phát biểu (+1)';

                if (act.logType === 'bi_nhac') {
                  badgeStyle = 'bg-red-100 text-red-700';
                  badgeLabel = '⚠ Bị nhắc';
                } else if (act.logType === 'tich_cuc') {
                  badgeStyle = 'bg-amber-100 text-amber-700';
                  badgeLabel = '🌱 Tích cực';
                } else if (act.category === 'attendance') {
                  badgeStyle = 'bg-rose-100 text-rose-700';
                  badgeLabel = '📋 Chuyên cần';
                } else if (act.category === 'milestone') {
                  badgeStyle = 'bg-purple-100 text-purple-700';
                  badgeLabel = '⭐ Tiến bộ';
                }

                const initials = getInitials(act.studentName);

                return (
                  <div
                    key={act.id}
                    onClick={() => onSelectStudent(act.studentId)}
                    className="flex items-center justify-between p-3 bg-slate-50/70 hover:bg-slate-100 rounded-xl border border-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {act.studentName}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {act.notes || act.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-2">
                      <span
                        className={`px-2.5 py-1 text-[10px] font-bold rounded-md uppercase tracking-tight ${badgeStyle}`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-[10px] text-slate-400 italic font-mono">
                        {act.time ? act.time.slice(11, 16) : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* STUDENT QUICK GRID (5 Cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-col gap-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#1E293B]">Lớp 3A1: Ghi nhận nhanh</h3>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-slate-200"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-slate-200"></div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {students.slice(0, 7).map((s) => {
              const initials = getInitials(s.full_name);
              return (
                <div
                  key={s.id}
                  onClick={(e) => handleQuickSpeech(s.id, e)}
                  title={`Click để +1 Phát biểu cho ${s.full_name}`}
                  className="aspect-square bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center justify-center hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer group transition-all p-1 text-center"
                >
                  <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-[10px] font-bold mb-1 group-hover:scale-110 transition-transform">
                    {initials}
                  </div>
                  <span className="text-[10px] font-medium text-slate-700 truncate w-full px-1">
                    {s.full_name.split(' ').pop()}
                  </span>
                </div>
              );
            })}

            {/* View All / Add button */}
            <div
              onClick={() => onNavigateTab('students')}
              className="aspect-square bg-[#EFF6FF] border border-blue-200 hover:bg-blue-100 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors p-1"
            >
              <span className="text-[18px] text-blue-600 font-bold leading-none">+</span>
              <span className="text-[9px] font-bold text-blue-600 uppercase tracking-tighter mt-0.5">
                Tất cả
              </span>
            </div>
          </div>

          <div className="mt-auto flex items-center gap-2.5 p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <div className="w-4 h-4 rounded-sm bg-amber-400 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
              ⚡
            </div>
            <span className="text-[11px] text-slate-500 leading-tight">
              Tip: Nhấn phím <b>N</b> để mở nhanh bảng chọn học sinh bằng bàn phím.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
