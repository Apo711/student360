import React, { useState, useRef } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  Archive,
  Download,
  Upload,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  FileCheck,
  HardDrive,
} from 'lucide-react';

export const BackupView: React.FC = () => {
  const { showSuccess, showError } = useToast();

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Trigger ZIP download
  const handleExportZip = async () => {
    setIsExporting(true);
    try {
      await api.downloadBackupZip();
      showSuccess('Tải gói sao lưu thành công!', 'File ZIP chứa toàn bộ cơ sở dữ liệu và file đính kèm.');
    } catch (err: any) {
      showError('Lỗi xuất dữ liệu', err.message);
    } finally {
      setIsExporting(false);
    }
  };

  // Trigger Restore
  const handleRestoreSubmit = async () => {
    if (!restoreFile) {
      showError('Chưa chọn file', 'Vui lòng chọn file backup .zip cần khôi phục.');
      return;
    }

    setIsRestoring(true);
    try {
      const res = await api.restoreBackup(restoreFile);
      showSuccess(
        'Khôi phục dữ liệu thành công!',
        `Hệ thống đã tự động tạo bản sao lưu an toàn trước đó: ${res.safetyBackup || 'OK'}. Ứng dụng sẽ tải lại.`
      );
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      showError('Lỗi khôi phục', err.message);
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 text-sky-700 text-xs font-bold uppercase tracking-wider mb-1">
          <HardDrive className="w-4 h-4" />
          <span>Bảo toàn dữ liệu cục bộ (Local-First)</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Sao Lưu &amp; Khôi Phục Dữ Liệu
        </h2>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
          Ứng dụng lưu trữ hoàn toàn độc lập và an toàn trên thiết bị của giáo viên. Bạn có thể tải gói sao lưu ZIP nén toàn bộ hồ sơ, nhật ký, điểm và tài liệu để chuyển đổi máy tính hoặc lưu trữ an toàn.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CARD 1: EXPORT / BACKUP */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Download className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Xuất file sao lưu (ZIP)</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tải về toàn bộ cơ sở dữ liệu SQLite, thông tin học sinh, lịch sử chuyên cần, phiếu bài tập và ảnh đại diện thành 1 file <code>student360_backup_*.zip</code>.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1 text-slate-700">
              <div className="font-semibold flex items-center gap-1.5 text-slate-900">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <span>Thành phần trong gói ZIP:</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-slate-500 space-y-0.5">
                <li>Cơ sở dữ liệu: <code>student360.sqlite</code></li>
                <li>Thư mục ảnh đại diện: <code>uploads/avatars/</code></li>
                <li>Thư mục phiếu bài tập: <code>uploads/worksheets/</code></li>
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              disabled={isExporting}
              onClick={handleExportZip}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Đang đóng gói file ZIP...' : 'Tải gói sao lưu ngay (.ZIP)'}</span>
            </button>
          </div>
        </div>

        {/* CARD 2: RESTORE */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Upload className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Khôi phục từ file sao lưu (ZIP)</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tải lên file ZIP đã sao lưu trước đó. Hệ thống sẽ tự động tạo một bản lưu an toàn (Safety Snapshot) trước khi ghi đè dữ liệu mới.
            </p>

            {/* Upload selector */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-4 rounded-xl border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50/50 text-center cursor-pointer transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setRestoreFile(e.target.files[0]);
                  }
                }}
                className="hidden"
              />
              <Archive className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
              <div className="text-xs font-bold text-slate-800">
                {restoreFile ? restoreFile.name : 'Nhấp để chọn file sao lưu (.zip)'}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Chỉ chấp nhận file .zip hợp lệ của STUDENT360</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              disabled={!restoreFile || isRestoring}
              onClick={handleRestoreSubmit}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
              <span>{isRestoring ? 'Đang khôi phục dữ liệu...' : 'Bắt đầu khôi phục'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Safety Policy Notice */}
      <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex items-start gap-3 text-xs text-amber-950">
        <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold">Chính sách bảo toàn dữ liệu:</div>
          <p className="text-amber-800 leading-relaxed text-[11px]">
            Mỗi khi bạn thực hiện khôi phục từ file ZIP, hệ thống luôn tự động sao chép cơ sở dữ liệu hiện tại vào thư mục an toàn <code>backups/safety_backup_*.sqlite</code>. Bạn sẽ không bao giờ bị mất dữ liệu ngoài ý muốn.
          </p>
        </div>
      </div>
    </div>
  );
};
