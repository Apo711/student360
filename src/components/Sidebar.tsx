import React from 'react';
import { NavTab } from '../types';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Zap,
  CalendarCheck,
  Grid3X3,
  FileSpreadsheet,
  BarChart3,
  Sparkles,
  Database,
  GraduationCap,
} from 'lucide-react';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab?: (tab: NavTab) => void;
  onTabChange?: (tab: NavTab) => void;
  onOpenQuickLog?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

interface NavItem {
  id: NavTab;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  badge?: string;
  isAi?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  onTabChange,
  onOpenQuickLog,
  isOpenMobile,
  onCloseMobile,
}) => {
  const triggerTabChange = (tab: NavTab) => {
    if (onSelectTab) onSelectTab(tab);
    else if (onTabChange) onTabChange(tab);
    if (onCloseMobile) onCloseMobile();
  };

  const mainNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      sublabel: 'Bento Workbench & Chỉ số',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'students',
      label: 'Học sinh',
      sublabel: 'Hồ sơ 360° & Gia đình',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'teaching',
      label: 'Dạy hôm nay',
      sublabel: 'Syllabus & Tiết dạy',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'quick_logs',
      label: 'Ghi nhận nhanh',
      sublabel: 'Phát biểu, nhắc nhở',
      icon: <Zap className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'attendance',
      label: 'Điểm danh ngoại lệ',
      sublabel: 'Chỉ ghi khi vắng/trễ',
      icon: <CalendarCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'seating',
      label: 'Sơ đồ chỗ ngồi',
      sublabel: 'Vị trí & Bục giảng',
      icon: <Grid3X3 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'worksheets',
      label: 'Phiếu bài tập',
      sublabel: 'PDF & Điểm cả lớp',
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'weekend',
      label: 'Tổng kết tuần',
      sublabel: 'Phân tích & Nhóm HS',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
  ];

  const secondaryNavItems: NavItem[] = [
    {
      id: 'ai_chat',
      label: 'AI GPT Phân tích',
      sublabel: 'Tư vấn sư phạm bảo mật',
      icon: <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />,
      badge: 'GPT',
      isAi: true,
    },
    {
      id: 'backup',
      label: 'Sao lưu & Khôi phục',
      sublabel: 'Xuất/Nhập ZIP an toàn',
      icon: <Database className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Main Bento Sidebar */}
      <aside
        id="app-sidebar"
        className={`fixed lg:static top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-[#E2E8F0] flex flex-col shrink-0 transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 pb-4 flex flex-col gap-1 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-xs font-bold text-sm">
              <GraduationCap className="w-4 h-4" />
            </div>
            <h1 className="text-[#2563EB] font-bold text-lg tracking-tight">STUDENT360</h1>
          </div>
          <p className="text-[10px] text-[#64748B] uppercase tracking-widest font-semibold mt-1">
            Hồ sơ · Ghi nhận · Thấu hiểu
          </p>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-thin">
          <div className="px-3 pt-1 pb-1.5 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
            Không gian làm việc
          </div>

          {mainNavItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                onClick={() => triggerTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] shadow-2xs'
                    : 'text-[#64748B] hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className={`${isActive ? 'text-[#2563EB]' : 'text-slate-400'}`}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate leading-tight">{item.label}</div>
                </div>
              </button>
            );
          })}

          <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
            Công cụ AI &amp; Hệ thống
          </div>

          {secondaryNavItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-tab-${item.id}`}
                onClick={() => triggerTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB] shadow-2xs'
                    : 'text-[#64748B] hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className={`${isActive ? 'text-[#2563EB]' : 'text-slate-400'}`}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate leading-tight">{item.label}</div>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-md bg-amber-100 text-amber-800 uppercase tracking-wider">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Teacher Workbench Footer Card */}
        <div className="p-3 border-t border-slate-100 bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
            <div className="w-8 h-8 bg-sky-100 text-[#2563EB] rounded-full border border-sky-200 flex items-center justify-center font-bold text-xs">
              GV
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-slate-800 truncate">Thầy Nam Minh</span>
              <span className="text-[10px] text-slate-500 truncate">GVCN Lớp 3A1 · FPT</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
