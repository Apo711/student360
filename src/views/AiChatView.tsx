import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Student } from '../types';
import {
  Sparkles,
  Send,
  User,
  ShieldCheck,
  RotateCcw,
  Lightbulb,
} from 'lucide-react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface AiChatViewProps {
  onSelectStudent: (studentId: string) => void;
}

export const AiChatView: React.FC<AiChatViewProps> = ({ onSelectStudent }) => {
  const { showError } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Xin chào Thầy/Cô! Tôi là Trợ lý AI Sư phạm của STUDENT360. Tôi có thể hỗ trợ Thầy/Cô phân tích dữ liệu lớp học, tư vấn biện pháp sư phạm cá nhân hóa, soạn lời nhận xét học bạ, hoặc gợi ý tin nhắn trao đổi với phụ huynh.\n\n*Toàn bộ thông tin nhạy cảm (SĐT, ảnh, xe tuyến, sức khỏe riêng tư) đều được tự động bảo vệ theo tiêu chuẩn bảo mật dữ liệu.*',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const res = await api.getStudents();
        setStudents(res.data);
      } catch (err: any) {
        console.error('Failed to load students for AI chat', err);
      }
    };
    loadStudents();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const promptChips = [
    'Gợi ý biện pháp cho học sinh hay mất tập trung đầu giờ',
    'Đề xuất lời nhận xét học bạ cuối kỳ mang tính khích lệ',
    'Soạn tin nhắn trao đổi khéo léo với phụ huynh khi con bị nhắc',
    'Phân tích học sinh nào tiến bộ vượt bậc tuần qua',
    'Ý tưởng tổ chức hoạt động nhóm cho học sinh trầm tính',
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await api.chatAi({
        scope: selectedStudentId !== 'all' ? 'student' : 'all',
        studentId: selectedStudentId !== 'all' ? selectedStudentId : undefined,
        prompt: text,
      });

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      showError('Lỗi kết nối AI', err.message);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: '⚠️ Không thể kết nối với mô hình AI. Vui lòng kiểm tra lại cấu hình API key.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Đã làm mới phiên hội thoại. Thầy/Cô cần hỗ trợ phân tích hoặc giải pháp sư phạm nào?',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-4 animate-in fade-in max-w-5xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">AI Sư Phạm GPT · Trợ Lý Lớp Học</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Bảo vệ quyền riêng tư PII · Dữ liệu thực tế từ hồ sơ 360°</span>
            </p>
          </div>
        </div>

        {/* Scope Selector */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-600 shrink-0">Phạm vi:</span>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none"
          >
            <option value="all">Toàn bộ lớp học (Class-wide)</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                Học sinh: {s.full_name} ({s.student_code})
              </option>
            ))}
          </select>

          <button
            onClick={handleClearHistory}
            className="p-1.5 text-slate-400 hover:text-slate-700 bg-slate-50 rounded-xl border border-slate-200"
            title="Làm mới hội thoại"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1 text-[11px]">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          Gợi ý:
        </span>
        {promptChips.map((chip, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(chip)}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 text-slate-700 font-medium transition-all shrink-0 shadow-2xs text-[11px]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Chat Messages Log Area */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs h-[520px] flex flex-col overflow-hidden">
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 scrollbar-thin">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-sky-600 text-white rounded-tr-xs shadow-xs font-medium'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-xs shadow-2xs whitespace-pre-line'
                  }`}
                >
                  {msg.content}
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="bg-slate-50 border border-slate-200 text-slate-500 rounded-2xl p-3.5 text-xs rounded-tl-xs animate-pulse">
                AI đang suy nghĩ và tra cứu dữ liệu sư phạm...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              id="ai-chat-input-field"
              placeholder={
                selectedStudentId === 'all'
                  ? 'Hỏi AI về tình hình chung, biện pháp giảng dạy hoặc nhận xét học bạ...'
                  : 'Hỏi AI về biện pháp giáo dục cụ thể cho học sinh đã chọn...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:border-amber-500 shadow-2xs"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gửi</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
