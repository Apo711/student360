import React from 'react';
import { NavTab } from '../types';
import { Search, Plus, Calendar, Menu } from 'lucide-react';

interface HeaderProps {
  currentTab?: NavTab;
  currentDate: string;
  onDateChange: (date: string) => void;
  onOpenSearch: () => void;
  onOpenQuickLog: () => void;
  onOpenMobileSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDate,
  onDateChange,
  onOpenSearch,
  onOpenQuickLog,
  onOpenMobileSidebar,
}) => {
  return (
    <header
      id="app-header"
      className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between shrink-0 z-30"
    >
      {/* Search Bar (Pill with shortcut /) */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        {onOpenMobileSidebar && (
          <button
            id="btn-open-sidebar-mobile"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
            title="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div
          onClick={onOpenSearch}
          className="flex items-center gap-3 bg-slate-50 hover:bg-slate-100/80 px-4 py-2 rounded-full border border-slate-200 w-full cursor-pointer transition-colors"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs text-slate-400 flex-1 truncate">
            Tìm học sinh, mã số, phụ huynh, phiếu bài tập...
          </span>
          <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-400 font-mono">
            /
          </span>
        </div>
      </div>

      {/* Right Action Controls: Working Date & Quick Log Button */}
      <div className="flex items-center gap-3 shrink-0 ml-3">
        {/* Working Date Selector */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
          <Calendar className="w-3.5 h-3.5 text-slate-500" />
          <input
            type="date"
            id="global-work-date-input"
            value={currentDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="bg-transparent border-none text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer p-0"
            title="Ngày làm việc"
          />
        </div>

        {/* Primary Action Button (+ Ghi nhận mới) */}
        <button
          id="btn-header-quick-log"
          onClick={onOpenQuickLog}
          className="bg-[#2563EB] hover:bg-blue-600 active:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
          title="Ghi nhận nhanh (Phím tắt: N)"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden xs:inline">+ Ghi nhận mới</span>
          <kbd className="hidden md:inline-block px-1 py-0.2 text-[10px] font-mono bg-blue-700/80 text-white rounded">
            N
          </kbd>
        </button>
      </div>
    </header>
  );
};
