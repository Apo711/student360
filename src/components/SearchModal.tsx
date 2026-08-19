import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { SearchResultItem, NavTab } from '../types';
import { Search, X, User, FileSpreadsheet, BookOpen, Star, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStudent: (studentId: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectStudent,
  onNavigateTab,
}) => {
  const [queryText, setQueryText] = useState<string>('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [intentTitle, setIntentTitle] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    } else {
      setQueryText('');
      setResults([]);
      setIntentTitle('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!queryText.trim()) {
      setResults([]);
      setIntentTitle('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await api.search(queryText);
        setResults(res.results || []);
        setIntentTitle(res.intent || '');
      } catch (e) {
        console.error('Search failed:', e);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [queryText]);

  if (!isOpen) return null;

  const quickChips = [
    { label: 'Ai vắng nhiều', query: 'ai vắng nhiều' },
    { label: 'Phát biểu nhiều', query: 'ai phát biểu nhiều' },
    { label: 'Bị nhắc nhở', query: 'ai bị nhắc' },
    { label: 'Khoảnh khắc tiến bộ', query: 'tiến bộ' },
    { label: 'Lưu ý đồng phục', query: 'đồng phục' },
    { label: 'Thiếu đồ dùng', query: 'đồ dùng' },
  ];

  const handleResultClick = (item: SearchResultItem) => {
    if (item.type === 'student' && item.id) {
      onSelectStudent(item.id);
      onClose();
    } else if (item.studentId) {
      onSelectStudent(item.studentId);
      onClose();
    } else if (item.type === 'worksheet') {
      onNavigateTab('worksheets');
      onClose();
    } else if (item.type === 'syllabus') {
      onNavigateTab('teaching');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div
        id="search-modal-container"
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95"
      >
        {/* Search Input Box */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            id="global-search-input-field"
            placeholder="Tìm theo tên học sinh, mã HS, môn học hoặc gõ: 'ai vắng nhiều', 'tiến bộ'..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            className="w-full bg-transparent text-sm sm:text-base text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          {queryText && (
            <button
              onClick={() => setQueryText('')}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 bg-slate-200/60 rounded-md"
          >
            ESC
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-slate-600 font-medium shrink-0 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Truy vấn nhanh:
          </span>
          {quickChips.map((chip) => (
            <button
              key={chip.label}
              onClick={() => setQueryText(chip.query)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-thin">
          {isLoading && (
            <div className="py-8 text-center text-xs text-slate-400">Đang tìm kiếm dữ liệu...</div>
          )}

          {!isLoading && intentTitle && (
            <div className="text-xs font-semibold text-sky-800 bg-sky-50 px-3 py-1.5 rounded-lg mb-2">
              🎯 {intentTitle}
            </div>
          )}

          {!isLoading && queryText && results.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              Không tìm thấy kết quả nào cho &quot;{queryText}&quot;.
            </div>
          )}

          {!isLoading &&
            results.map((r, idx) => {
              let icon = <User className="w-4 h-4 text-sky-600" />;
              let badgeColor = 'bg-sky-50 text-sky-700 border-sky-200';
              let badgeLabel = 'Học sinh';

              if (r.type === 'worksheet') {
                icon = <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
                badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                badgeLabel = 'Phiếu bài tập';
              } else if (r.type === 'syllabus') {
                icon = <BookOpen className="w-4 h-4 text-indigo-600" />;
                badgeColor = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                badgeLabel = 'PPCT';
              } else if (r.type === 'milestone') {
                icon = <Star className="w-4 h-4 text-amber-500" />;
                badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
                badgeLabel = 'Tiến bộ';
              } else if (r.type === 'quick_log') {
                icon = <AlertCircle className="w-4 h-4 text-slate-600" />;
                badgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
                badgeLabel = 'Ghi nhận';
              }

              return (
                <div
                  key={idx}
                  onClick={() => handleResultClick(r)}
                  className="p-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 p-2 rounded-lg bg-slate-100 group-hover:bg-white transition-colors shrink-0">
                      {icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-sky-900 truncate">
                          {r.title}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeColor}`}>
                          {badgeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{r.subtitle}</p>
                      {r.details && (
                        <p className="text-[11px] text-slate-400 mt-0.5 font-mono truncate">{r.details}</p>
                      )}
                    </div>
                  </div>

                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
