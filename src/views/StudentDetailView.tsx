import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { StudentDetail, TimelineItem } from '../types';
import { QuickLogModal } from '../components/QuickLogModal';
import {
  ArrowLeft,
  Camera,
  Sparkles,
  Phone,
  User,
  Heart,
  BookOpen,
  CalendarCheck,
  Star,
  Plus,
  Trash2,
  Edit2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Target,
  Bus,
  ShieldAlert,
  MessageCircle,
  X,
  Save,
} from 'lucide-react';

interface StudentDetailViewProps {
  studentId: string;
  onBack: () => void;
  currentDate: string;
}

type TabType = 'overview_ai' | 'family' | 'care_insights' | 'timeline' | 'interventions';

export const StudentDetailView: React.FC<StudentDetailViewProps> = ({
  studentId,
  onBack,
  currentDate,
}) => {
  const { showSuccess, showError } = useToast();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview_ai');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // AI Analysis state
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzingAi, setIsAnalyzingAi] = useState<boolean>(false);

  // Modals & Quick Actions
  const [isQuickLogOpen, setIsQuickLogOpen] = useState<boolean>(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState<boolean>(false);
  const [isAddMilestoneOpen, setIsAddMilestoneOpen] = useState<boolean>(false);
  const [isAddInterventionOpen, setIsAddInterventionOpen] = useState<boolean>(false);
  const [isAddParentContactOpen, setIsAddParentContactOpen] = useState<boolean>(false);
  const [isAddAcademicNoteOpen, setIsAddAcademicNoteOpen] = useState<boolean>(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [editForm, setEditForm] = useState<any>({});
  const [milestoneForm, setMilestoneForm] = useState({ title: '', description: '', date: currentDate });
  const [interventionForm, setInterventionForm] = useState({
    issue: '',
    method: '',
    result: '',
    effectiveness: 4,
    date: currentDate,
  });
  const [parentContactForm, setParentContactForm] = useState({
    contact_person: '',
    channel: 'phone' as const,
    content: '',
    follow_up: '',
    date: currentDate,
  });
  const [academicNoteForm, setAcademicNoteForm] = useState({
    subject_code: '',
    notes: '',
    date: currentDate,
  });

  const loadStudentDetail = async () => {
    setIsLoading(true);
    try {
      const res = await api.getStudentDetail(studentId);
      setStudent(res.data);
      setEditForm(res.data);
    } catch (err: any) {
      showError('Lỗi tải hồ sơ học sinh', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStudentDetail();
  }, [studentId]);

  // AI Profile Analysis trigger
  const handleRunAiAnalysis = async () => {
    setIsAnalyzingAi(true);
    try {
      const res = await api.analyzeStudent(studentId);
      setAiAnalysis(res.analysis);
      showSuccess('Phân tích AI hoàn tất!', 'Đã tổng hợp 7 góc nhìn sư phạm.');
    } catch (err: any) {
      showError('Lỗi phân tích AI', err.message);
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  // Avatar upload
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const res = await api.uploadAvatar(studentId, e.target.files[0]);
        showSuccess('Cập nhật ảnh đại diện thành công');
        loadStudentDetail();
      } catch (err: any) {
        showError('Lỗi tải ảnh', err.message);
      }
    }
  };

  // Edit Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateStudent(studentId, editForm);
      showSuccess('Đã cập nhật hồ sơ học sinh');
      setIsEditProfileOpen(false);
      loadStudentDetail();
    } catch (err: any) {
      showError('Lỗi lưu hồ sơ', err.message);
    }
  };

  // Add Milestone
  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneForm.title) return;
    try {
      await api.createMilestone({ student_id: studentId, ...milestoneForm });
      showSuccess('Đã ghi nhận tiến bộ! 🌟');
      setIsAddMilestoneOpen(false);
      setMilestoneForm({ title: '', description: '', date: currentDate });
      loadStudentDetail();
    } catch (err: any) {
      showError('Lỗi', err.message);
    }
  };

  // Add Intervention
  const handleAddIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interventionForm.issue || !interventionForm.method) return;
    try {
      await api.createIntervention({ student_id: studentId, ...interventionForm });
      showSuccess('Đã lưu biện pháp can thiệp');
      setIsAddInterventionOpen(false);
      setInterventionForm({ issue: '', method: '', result: '', effectiveness: 4, date: currentDate });
      loadStudentDetail();
    } catch (err: any) {
      showError('Lỗi', err.message);
    }
  };

  // Add Parent Contact
  const handleAddParentContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parentContactForm.contact_person || !parentContactForm.content) return;
    try {
      await api.createParentContact({ student_id: studentId, ...parentContactForm });
      showSuccess('Đã lưu lịch sử trao đổi phụ huynh');
      setIsAddParentContactOpen(false);
      setParentContactForm({ contact_person: '', channel: 'phone', content: '', follow_up: '', date: currentDate });
      loadStudentDetail();
    } catch (err: any) {
      showError('Lỗi', err.message);
    }
  };

  // Add Academic Note
  const handleAddAcademicNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicNoteForm.notes) return;
    try {
      await api.createAcademicNote({ student_id: studentId, ...academicNoteForm });
      showSuccess('Đã lưu nhận xét học tập');
      setIsAddAcademicNoteOpen(false);
      setAcademicNoteForm({ subject_code: '', notes: '', date: currentDate });
      loadStudentDetail();
    } catch (err: any) {
      showError('Lỗi', err.message);
    }
  };

  if (isLoading || !student) {
    return (
      <div className="py-16 text-center text-xs text-slate-400">
        Đang tải hồ sơ 360° của học sinh...
      </div>
    );
  }

  const father = student.parents?.find((p) => p.role === 'father');
  const mother = student.parents?.find((p) => p.role === 'mother');

  const speechTotal = student.quickLogs?.filter((q) => q.log_type === 'phat_bieu').reduce((sum, q) => sum + (q.count || 1), 0) || 0;
  const warningTotal = student.quickLogs?.filter((q) => q.log_type === 'bi_nhac').reduce((sum, q) => sum + (q.count || 1), 0) || 0;

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Top Navigation & Action Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách học sinh</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditProfileOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-xl transition-colors shadow-2xs"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Sửa thông tin</span>
          </button>

          <button
            onClick={() => setIsQuickLogOpen(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 px-3.5 py-1.5 rounded-xl transition-colors shadow-xs"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Ghi nhận nhanh (N)</span>
          </button>
        </div>
      </div>

      {/* Hero 360 Profile Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          {/* Avatar + Main Identity */}
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <div className="w-20 h-20 rounded-2xl bg-sky-100 text-sky-700 font-bold text-2xl flex items-center justify-center border-2 border-sky-200 overflow-hidden shadow-xs">
                {student.avatar ? (
                  <img
                    src={student.avatar}
                    alt={student.full_name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  student.full_name.charAt(0).toUpperCase()
                )}
              </div>
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute inset-0 bg-slate-900/40 rounded-2xl flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title="Thay đổi ảnh đại diện"
              >
                <Camera className="w-5 h-5" />
              </button>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {student.full_name}
                </h2>
                <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200">
                  {student.student_code}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-medium">
                  {student.gender || 'Chưa rõ'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Ngày sinh: <span className="font-medium text-slate-700">{student.birth_date || 'Chưa cập nhật'}</span>
                {student.is_bus ? (
                  <span className="ml-2 inline-flex items-center gap-1 text-indigo-600 font-medium">
                    <Bus className="w-3 h-3" />
                    Xe tuyến ({student.bus_info || 'Có'})
                  </span>
                ) : null}
              </p>

              {/* Quick KPI badges */}
              <div className="flex items-center gap-2 flex-wrap mt-3">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  💬 {speechTotal} phát biểu
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  ⚠️ {warningTotal} lần bị nhắc
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                  🌟 {student.milestones?.length || 0} cột mốc tiến bộ
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                  📅 {student.attendance?.length || 0} ngoại lệ chuyên cần
                </span>
              </div>
            </div>
          </div>

          {/* AI Trigger button */}
          <div className="shrink-0 w-full md:w-auto">
            <button
              id="btn-ai-profile-summary"
              disabled={isAnalyzingAi}
              onClick={handleRunAiAnalysis}
              className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAnalyzingAi ? 'AI đang tổng hợp hồ sơ...' : 'GPT tóm tắt hồ sơ (7 mục)'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="border-b border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview_ai')}
          className={`px-4 py-2.5 border-b-2 transition-all shrink-0 ${
            activeTab === 'overview_ai'
              ? 'border-sky-600 text-sky-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          ✨ Phân tích AI &amp; Tổng quan
        </button>
        <button
          onClick={() => setActiveTab('family')}
          className={`px-4 py-2.5 border-b-2 transition-all shrink-0 ${
            activeTab === 'family'
              ? 'border-sky-600 text-sky-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          👨‍👩‍👧 Thông tin &amp; Gia đình
        </button>
        <button
          onClick={() => setActiveTab('care_insights')}
          className={`px-4 py-2.5 border-b-2 transition-all shrink-0 ${
            activeTab === 'care_insights'
              ? 'border-sky-600 text-sky-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          💡 Chăm sóc &amp; Hiểu HS
        </button>
        <button
          onClick={() => setActiveTab('timeline')}
          className={`px-4 py-2.5 border-b-2 transition-all shrink-0 ${
            activeTab === 'timeline'
              ? 'border-sky-600 text-sky-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          📈 Dòng thời gian ({student.timeline?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('interventions')}
          className={`px-4 py-2.5 border-b-2 transition-all shrink-0 ${
            activeTab === 'interventions'
              ? 'border-sky-600 text-sky-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          🌟 Tiến bộ &amp; Can thiệp ({student.milestones?.length || 0})
        </button>
      </div>

      {/* --- TAB 1: OVERVIEW & AI ANALYSIS --- */}
      {activeTab === 'overview_ai' && (
        <div className="space-y-6">
          {/* AI 7-Point Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 border border-amber-200 shadow-2xs">
            <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-amber-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-2xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Báo cáo Phân tích Sư phạm AI 360°
                  </h3>
                  <p className="text-[11px] text-amber-800/80">
                    Tuân thủ 7 tiêu chuẩn sư phạm FPT · Đã lọc quyền riêng tư (PII Safe)
                  </p>
                </div>
              </div>

              <button
                disabled={isAnalyzingAi}
                onClick={handleRunAiAnalysis}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors"
              >
                {aiAnalysis ? 'Phân tích lại' : 'Tạo phân tích'}
              </button>
            </div>

            {aiAnalysis ? (
              <div className="prose prose-sm prose-slate max-w-none text-xs text-slate-800 leading-relaxed whitespace-pre-line space-y-2">
                {aiAnalysis}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500 space-y-3">
                <p>Nhấp vào nút bên dưới để AI tự động tổng hợp hồ sơ 360° thành 7 mục sư phạm cụ thể.</p>
                <button
                  onClick={handleRunAiAnalysis}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs shadow-xs"
                >
                  ⚡ Tạo bản tóm tắt hồ sơ ngay
                </button>
              </div>
            )}
          </div>

          {/* Core Insights Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Goals */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <Target className="w-4 h-4 text-sky-600" />
                <span>Mục tiêu học tập &amp; rèn luyện</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-500">Mục tiêu học kỳ:</div>
                  <div className="text-slate-800 font-medium mt-0.5">
                    {student.semester_goals || 'Chưa thiết lập mục tiêu học kỳ.'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-500">Mục tiêu năm học:</div>
                  <div className="text-slate-800 font-medium mt-0.5">
                    {student.yearly_goals || 'Chưa thiết lập mục tiêu năm học.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Health & Special notes */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Lưu ý sức khỏe &amp; đưa đón</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100">
                  <div className="text-[11px] font-semibold text-rose-700">Lưu ý sức khỏe / dị ứng:</div>
                  <div className="text-slate-800 font-medium mt-0.5">
                    {student.health_notes || 'Không có ghi nhận bệnh lý hay dị ứng đặc biệt.'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-[11px] font-semibold text-slate-500">Người đưa đón:</div>
                  <div className="text-slate-800 font-medium mt-0.5">
                    {student.pickup_person ? `${student.pickup_person} (${student.pickup_phone || 'Không SĐT'})` : 'Bố mẹ tự đưa đón'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: FAMILY INFO --- */}
      {activeTab === 'family' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Father */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <User className="w-4 h-4 text-sky-600" />
                <span>Thông tin Bố</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-700">Father</span>
            </div>
            {father ? (
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px]">Họ và tên:</span>
                  <div className="font-bold text-slate-900 text-sm">{father.full_name}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Số điện thoại:</span>
                  <div className="font-mono font-semibold text-sky-700 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{father.phone || 'Chưa cập nhật'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Nghề nghiệp:</span>
                  <div className="text-slate-700">{father.job || 'Chưa ghi nhận'}</div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">Chưa có thông tin bố</div>
            )}
          </div>

          {/* Mother */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <User className="w-4 h-4 text-rose-500" />
                <span>Thông tin Mẹ</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700">Mother</span>
            </div>
            {mother ? (
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 text-[11px]">Họ và tên:</span>
                  <div className="font-bold text-slate-900 text-sm">{mother.full_name}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Số điện thoại:</span>
                  <div className="font-mono font-semibold text-rose-700 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{mother.phone || 'Chưa cập nhật'}</span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Nghề nghiệp:</span>
                  <div className="text-slate-700">{mother.job || 'Chưa ghi nhận'}</div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">Chưa có thông tin mẹ</div>
            )}
          </div>
        </div>
      )}

      {/* --- TAB 3: CARE & INSIGHTS --- */}
      {activeTab === 'care_insights' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>Sở thích &amp; Đặc điểm tính cách</span>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 text-[11px]">Sở thích / Đam mê:</span>
                <p className="text-slate-800 font-medium mt-0.5 leading-relaxed">
                  {student.interests || 'Chưa có ghi nhận'}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[11px]">Đặc điểm tính cách:</span>
                <p className="text-slate-800 font-medium mt-0.5 leading-relaxed">
                  {student.personality_traits || 'Chưa có ghi nhận'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
              <BookOpen className="w-4 h-4 text-sky-600" />
              <span>Năng lực &amp; Môn học</span>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 text-[11px]">Môn học thế mạnh:</span>
                <p className="text-emerald-700 font-bold mt-0.5">
                  {student.strong_subjects || 'Chưa có ghi nhận'}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[11px]">Môn học cần hỗ trợ:</span>
                <p className="text-amber-700 font-bold mt-0.5">
                  {student.support_needed_subjects || 'Chưa có ghi nhận'}
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[11px]">Môn học yêu thích:</span>
                <p className="text-slate-800 font-medium mt-0.5">
                  {student.favorite_subjects || 'Chưa có ghi nhận'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 4: UNIFIED TIMELINE --- */}
      {activeTab === 'timeline' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Dòng thời gian học tập &amp; Ghi nhận ({student.timeline?.length || 0})
            </h3>
            <button
              onClick={() => setIsAddAcademicNoteOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm nhận xét học tập</span>
            </button>
          </div>

          {student.timeline?.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 rounded-2xl bg-white border border-slate-200">
              Chưa có ghi nhận nào trong dòng thời gian của học sinh.
            </div>
          ) : (
            <div className="space-y-2.5">
              {student.timeline.map((item, idx) => {
                let badgeColor = 'bg-slate-100 text-slate-700';
                let icon = <Clock className="w-3.5 h-3.5 text-slate-500" />;

                if (item.category === 'quick_log') {
                  if (item.log_type === 'phat_bieu') {
                    badgeColor = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
                    icon = <Zap className="w-3.5 h-3.5 text-emerald-600" />;
                  } else if (item.log_type === 'bi_nhac') {
                    badgeColor = 'bg-amber-50 text-amber-800 border border-amber-200';
                    icon = <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />;
                  }
                } else if (item.category === 'milestone') {
                  badgeColor = 'bg-purple-50 text-purple-800 border border-purple-200';
                  icon = <Star className="w-3.5 h-3.5 text-purple-600" />;
                } else if (item.category === 'attendance') {
                  badgeColor = 'bg-rose-50 text-rose-800 border border-rose-200';
                  icon = <CalendarCheck className="w-3.5 h-3.5 text-rose-600" />;
                } else if (item.category === 'score') {
                  badgeColor = 'bg-sky-50 text-sky-800 border border-sky-200';
                  icon = <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />;
                }

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-sky-300 transition-all flex items-start gap-3 shadow-2xs"
                  >
                    <div className="mt-0.5 p-1.5 rounded-lg bg-slate-50 border border-slate-100 shrink-0">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{item.title}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${badgeColor}`}>
                            {item.typeLabel}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">{item.date}</span>
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 5: MILESTONES & INTERVENTIONS --- */}
      {activeTab === 'interventions' && (
        <div className="space-y-6">
          {/* Milestones Section */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <Star className="w-4 h-4 text-purple-600" />
                <span>Khoảnh khắc tiến bộ (Milestones)</span>
              </div>
              <button
                onClick={() => setIsAddMilestoneOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 font-bold text-xs transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi nhận tiến bộ</span>
              </button>
            </div>

            {student.milestones?.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Chưa có cột mốc tiến bộ nào được ghi nhận cho em.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {student.milestones.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl border border-purple-100 bg-purple-50/40 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-purple-950">🌟 {m.title}</span>
                      <span className="text-[10px] text-purple-700 font-mono">{m.date}</span>
                    </div>
                    {m.description && (
                      <p className="text-xs text-slate-700 leading-relaxed">{m.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interventions Section */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <Target className="w-4 h-4 text-sky-600" />
                <span>Biện pháp giáo dục đã thử &amp; Hiệu quả</span>
              </div>
              <button
                onClick={() => setIsAddInterventionOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-xs transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm biện pháp</span>
              </button>
            </div>

            {student.interventions?.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Chưa có biện pháp can thiệp nào được ghi nhận.
              </div>
            ) : (
              <div className="space-y-3">
                {student.interventions.map((iv) => (
                  <div key={iv.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">Vấn đề: {iv.issue}</span>
                      <span className="text-amber-600 font-bold">
                        {'⭐'.repeat(iv.effectiveness || 3)} ({iv.effectiveness}/5)
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium">Biện pháp:</span>{' '}
                      <span className="text-slate-800">{iv.method}</span>
                    </div>
                    {iv.result && (
                      <div>
                        <span className="text-slate-500 font-medium">Kết quả:</span>{' '}
                        <span className="text-slate-800">{iv.result}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Parent Contacts History */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs text-slate-900">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Lịch sử trao đổi với Phụ huynh</span>
              </div>
              <button
                onClick={() => setIsAddParentContactOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ghi nhận trao đổi PH</span>
              </button>
            </div>

            {student.parentContacts?.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Chưa có nhật ký trao đổi phụ huynh nào.
              </div>
            ) : (
              <div className="space-y-3">
                {student.parentContacts.map((pc) => (
                  <div key={pc.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        Trao đổi với {pc.contact_person} (Qua {pc.channel})
                      </span>
                      <span className="text-slate-400 font-mono text-[11px]">{pc.date}</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{pc.content}</p>
                    {pc.follow_up && (
                      <div className="text-sky-700 text-[11px] font-semibold mt-1">
                        👉 Cần theo dõi tiếp: {pc.follow_up}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- QUICK LOG MODAL FOR THIS STUDENT --- */}
      <QuickLogModal
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        currentDate={currentDate}
        preselectedStudentId={studentId}
        onSuccess={loadStudentDetail}
      />

      {/* --- MODAL: EDIT PROFILE --- */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <h3 className="text-sm font-bold text-slate-900">Chỉnh sửa hồ sơ 360°</h3>
              <button
                onClick={() => setIsEditProfileOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Mã học sinh *</label>
                  <input
                    type="text"
                    required
                    value={editForm.student_code || ''}
                    onChange={(e) => setEditForm({ ...editForm, student_code: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={editForm.birth_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, birth_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Giới tính</label>
                  <select
                    value={editForm.gender || 'Nam'}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none bg-white"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Sở thích</label>
                <input
                  type="text"
                  value={editForm.interests || ''}
                  onChange={(e) => setEditForm({ ...editForm, interests: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Đặc điểm tính cách</label>
                <input
                  type="text"
                  value={editForm.personality_traits || ''}
                  onChange={(e) => setEditForm({ ...editForm, personality_traits: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Môn học thế mạnh</label>
                  <input
                    type="text"
                    value={editForm.strong_subjects || ''}
                    onChange={(e) => setEditForm({ ...editForm, strong_subjects: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Môn học cần hỗ trợ</label>
                  <input
                    type="text"
                    value={editForm.support_needed_subjects || ''}
                    onChange={(e) => setEditForm({ ...editForm, support_needed_subjects: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-3 border border-slate-200">
                <div className="font-bold text-slate-800">Thông tin Phụ huynh</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-0.5">Họ tên Bố</label>
                    <input
                      type="text"
                      value={editForm.father_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, father_name: e.target.value })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-0.5">SĐT Bố</label>
                    <input
                      type="text"
                      value={editForm.father_phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, father_phone: e.target.value })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 block mb-0.5">Họ tên Mẹ</label>
                    <input
                      type="text"
                      value={editForm.mother_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, mother_name: e.target.value })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 block mb-0.5">SĐT Mẹ</label>
                    <input
                      type="text"
                      value={editForm.mother_phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, mother_phone: e.target.value })}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Lưu ý sức khỏe / Dị ứng</label>
                <input
                  type="text"
                  value={editForm.health_notes || ''}
                  onChange={(e) => setEditForm({ ...editForm, health_notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ADD MILESTONE --- */}
      {isAddMilestoneOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-purple-900 mb-3 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-purple-600" />
              <span>Ghi nhận Cột mốc tiến bộ của học sinh</span>
            </h3>
            <form onSubmit={handleAddMilestone} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tiêu đề tiến bộ *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Chủ động giơ tay giải bài khó, Tự tin đọc bài trước lớp..."
                  value={milestoneForm.title}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  placeholder="Mô tả cụ thể sự tiến bộ và bối cảnh xảy ra..."
                  value={milestoneForm.description}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ngày ghi nhận</label>
                <input
                  type="date"
                  value={milestoneForm.date}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddMilestoneOpen(false)}
                  className="px-3 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold"
                >
                  Lưu tiến bộ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ADD INTERVENTION --- */}
      {isAddInterventionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-sky-900 mb-3 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-sky-600" />
              <span>Thêm biện pháp giáo dục đã thử</span>
            </h3>
            <form onSubmit={handleAddIntervention} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vấn đề cần can thiệp *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Mất tập trung đầu giờ, Chưa thuộc bảng cửu chương..."
                  value={interventionForm.issue}
                  onChange={(e) => setInterventionForm({ ...interventionForm, issue: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Biện pháp đã áp dụng *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="VD: Chuyển lên bàn 1 gần bục giảng, Giao nhiệm vụ đếm đồ dùng..."
                  value={interventionForm.method}
                  onChange={(e) => setInterventionForm({ ...interventionForm, method: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kết quả ghi nhận</label>
                <input
                  type="text"
                  placeholder="VD: Học sinh tập trung hơn 15 phút đầu, giảm quay sang bạn..."
                  value={interventionForm.result}
                  onChange={(e) => setInterventionForm({ ...interventionForm, result: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Đánh giá hiệu quả (1-5 sao)</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setInterventionForm({ ...interventionForm, effectiveness: star })}
                      className={`flex-1 py-1 rounded-lg border text-xs font-bold ${
                        interventionForm.effectiveness === star
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      {star} ⭐
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddInterventionOpen(false)}
                  className="px-3 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold"
                >
                  Lưu biện pháp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ADD PARENT CONTACT --- */}
      {isAddParentContactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-emerald-900 mb-3 flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Ghi nhận trao đổi với Phụ huynh</span>
            </h3>
            <form onSubmit={handleAddParentContact} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Người trao đổi *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Mẹ em An, Bố em An..."
                    value={parentContactForm.contact_person}
                    onChange={(e) => setParentContactForm({ ...parentContactForm, contact_person: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kênh liên hệ</label>
                  <select
                    value={parentContactForm.channel}
                    onChange={(e) => setParentContactForm({ ...parentContactForm, channel: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none bg-white"
                  >
                    <option value="phone">Gọi điện thoại</option>
                    <option value="zalo">Nhắn tin Zalo</option>
                    <option value="direct">Gặp trực tiếp</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nội dung trao đổi *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="VD: Thông báo tình hình tập trung của con, PH cam kết nhắc con làm bài..."
                  value={parentContactForm.content}
                  onChange={(e) => setParentContactForm({ ...parentContactForm, content: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nội dung cần theo dõi tiếp</label>
                <input
                  type="text"
                  placeholder="VD: Kiểm tra vở bài tập toán vào thứ 6..."
                  value={parentContactForm.follow_up}
                  onChange={(e) => setParentContactForm({ ...parentContactForm, follow_up: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddParentContactOpen(false)}
                  className="px-3 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Lưu liên hệ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: ADD ACADEMIC NOTE --- */}
      {isAddAcademicNoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 p-5">
            <h3 className="text-sm font-bold text-sky-900 mb-3">Thêm nhận xét học tập</h3>
            <form onSubmit={handleAddAcademicNote} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Môn học (Tùy chọn)</label>
                <input
                  type="text"
                  placeholder="VD: TOAN, TV, STEM..."
                  value={academicNoteForm.subject_code}
                  onChange={(e) => setAcademicNoteForm({ ...academicNoteForm, subject_code: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none uppercase font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nội dung nhận xét *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="VD: Em nắm bài rất nhanh, tính toán chính xác nhưng chữ viết cần nắn nót hơn..."
                  value={academicNoteForm.notes}
                  onChange={(e) => setAcademicNoteForm({ ...academicNoteForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddAcademicNoteOpen(false)}
                  className="px-3 py-1.5 rounded-lg border text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold"
                >
                  Lưu nhận xét
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
