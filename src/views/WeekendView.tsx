import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { WeekendSummary, WeekendGroups } from '../types';
import { EmptyState } from '../components/EmptyState';
import {
  BarChart3,
  Calendar,
  Sparkles,
  MessageSquare,
  AlertTriangle,
  Star,
  CalendarCheck,
} from 'lucide-react';

interface WeekendViewProps {
  currentDate: string;
  onSelectStudent: (studentId: string) => void;
}

export const WeekendView: React.FC<WeekendViewProps> = ({ currentDate, onSelectStudent }) => {
  const { showSuccess, showError } = useToast();

  // Default to past 7 days
  const todayObj = new Date(currentDate);
  const prior7Days = new Date(todayObj);
  prior7Days.setDate(prior7Days.getDate() - 6);

  const [startDate, setStartDate] = useState<string>(prior7Days.toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState<string>(currentDate);

  const [summary, setSummary] = useState<WeekendSummary | null>(null);
  const [groups, setGroups] = useState<WeekendGroups | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // AI Weekly Summary
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);

  const loadAnalysis = async () => {
    setIsLoading(true);
    try {
      const res = await api.getWeekendDashboard(startDate, endDate);
      setSummary(res.summary);
      setGroups(res.groups);
    } catch (err: any) {
      showError('Lỗi tải phân tích cuối tuần', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, [startDate, endDate]);

  const handleGenerateAiSummary = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await api.chatAi({
        scope: 'all',
        prompt: `Hãy tổng hợp báo cáo sư phạm tuần từ ngày ${startDate} đến ngày ${endDate} cho lớp học: nêu rõ tình hình học tập chung, đánh giá 4 nhóm học sinh (hăng hái, cần quan sát, có tiến bộ, chuyên cần) và đề xuất 3 giải pháp trọng tâm cho tuần tới.`,
      });
      setAiSummary(res.answer);
      showSuccess('AI đã tổng kết tuần thành công!');
    } catch (err: any) {
      showError('Lỗi tạo tổng kết AI', err.message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>Phân tích định kỳ</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Tổng Kết &amp; Phân Tích Tuần
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Tự động phân nhóm sư phạm 4 góc nhìn: Học sinh hăng hái, Cần quan sát thêm, Ghi nhận tiến bộ và Chuyên cần lưu ý.
          </p>
        </div>

        {/* Date range picker */}
        <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
          <Calendar className="w-4 h-4 text-slate-400" />
          <span className="text-slate-500 font-medium">Từ:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-300 font-semibold text-slate-800 bg-white"
          />
          <span className="text-slate-500 font-medium">Đến:</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2 py-1 rounded-lg border border-slate-300 font-semibold text-slate-800 bg-white"
          />
        </div>
      </div>

      {/* AI Weekly Pedagogical Summary Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-bold shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                AI Sư Phạm · Bản Tổng Hợp Cuối Tuần
              </h3>
              <p className="text-[11px] text-indigo-200">
                Gợi ý định hướng sư phạm và kế hoạch tuần tiếp theo
              </p>
            </div>
          </div>

          <button
            disabled={isGeneratingAi}
            onClick={handleGenerateAiSummary}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-xs transition-colors"
          >
            {isGeneratingAi ? 'Đang tạo tổng hợp...' : aiSummary ? 'Tạo lại tổng hợp' : 'Tạo tổng kết tuần'}
          </button>
        </div>

        {aiSummary && (
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-xs border border-white/15 text-xs leading-relaxed text-indigo-50 whitespace-pre-line space-y-2">
            {aiSummary}
          </div>
        )}
      </div>

      {/* 4 Focus Groups Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GROUP 1: TOP ACTIVE SPEECH */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-xs text-emerald-800">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>1. Phát biểu tích cực &amp; Hăng hái ({groups?.positiveSpeech.length || 0})</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
              Top đóng góp
            </span>
          </div>

          {(!groups || groups.positiveSpeech.length === 0) ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Chưa có lượt phát biểu nào trong giai đoạn này.
            </div>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin">
              {groups.positiveSpeech.map((item: any, idx: number) => (
                <div
                  key={item.student_id || idx}
                  onClick={() => onSelectStudent(item.student_id)}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-emerald-50/30 hover:border-emerald-300 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{item.full_name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{item.student_code}</div>
                    </div>
                  </div>

                  <span className="font-bold text-xs text-emerald-700 font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    +{item.speech_count || item.count || 1} lượt
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* GROUP 2: NEEDS ATTENTION / WARNINGS */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>2. Cần quan sát thêm / Bị nhắc ({groups?.needsObservation.length || 0})</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700">
              Cần theo dõi
            </span>
          </div>

          {(!groups || groups.needsObservation.length === 0) ? (
            <div className="py-6 text-center text-xs text-slate-400">
              🎉 Rất tốt! Không có học sinh nào bị nhắc nhở nhiều trong tuần.
            </div>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin">
              {groups.needsObservation.map((item: any, idx: number) => (
                <div
                  key={item.student_id || idx}
                  onClick={() => onSelectStudent(item.student_id)}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-amber-50/30 hover:border-amber-300 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.full_name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Lý do gần nhất: {item.latest_notes || 'Nhắc nề nếp chung'}
                    </div>
                  </div>

                  <span className="font-bold text-xs text-amber-700 font-mono bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    {item.warning_count || item.count || 1} lần nhắc
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* GROUP 3: PROGRESS MILESTONES */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-xs text-purple-800">
              <Star className="w-4 h-4 text-purple-600" />
              <span>3. Khoảnh khắc tiến bộ ghi nhận ({groups?.progress.length || 0})</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700">
              Điểm sáng tuần
            </span>
          </div>

          {(!groups || groups.progress.length === 0) ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Chưa có cột mốc tiến bộ nào được ghi nhận trong tuần này.
            </div>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin">
              {groups.progress.map((item: any, idx: number) => (
                <div
                  key={idx}
                  onClick={() => onSelectStudent(item.student_id)}
                  className="p-3 rounded-xl border border-purple-100 bg-purple-50/30 hover:border-purple-300 transition-all cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-950">{item.full_name}</span>
                    <span className="text-[10px] font-mono text-purple-700">{item.date}</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800">🌟 {item.milestone_title || item.title}</div>
                  {(item.milestone_desc || item.description) && (
                    <p className="text-[11px] text-slate-500 leading-relaxed">{item.milestone_desc || item.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* GROUP 4: ATTENDANCE EXCEPTIONS */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-xs text-rose-800">
              <CalendarCheck className="w-4 h-4 text-rose-600" />
              <span>4. Chuyên cần lưu ý ({groups?.attendanceAlert.length || 0})</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700">
              Vắng / Đi trễ
            </span>
          </div>

          {(!groups || groups.attendanceAlert.length === 0) ? (
            <div className="py-6 text-center text-xs text-slate-400">
              🎉 Xuất sắc! 100% học sinh đi học đầy đủ và đúng giờ suốt tuần.
            </div>
          ) : (
            <div className="space-y-2 max-h-[320px] overflow-y-auto scrollbar-thin">
              {groups.attendanceAlert.map((item: any, idx: number) => (
                <div
                  key={idx}
                  onClick={() => onSelectStudent(item.student_id)}
                  className="p-3 rounded-xl border border-rose-100 bg-rose-50/30 hover:border-rose-300 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.full_name}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {item.date}: {item.notes || 'Không ghi rõ lý do'}
                    </div>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 shrink-0">
                    {(item.status || 'Vắng').replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
