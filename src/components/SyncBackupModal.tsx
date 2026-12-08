import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  DatabaseBackup,
  Download,
  Upload,
  X,
} from 'lucide-react';
import { FolderItem, MaterialItem, PortalBackupPayload } from '../types/portal';
import { generateMaterialsExport, validateBackupPayload } from '../utils/portalLogic';

interface SyncBackupModalProps {
  open: boolean;
  folders: FolderItem[];
  materials: MaterialItem[];
  defaultBaseUrl: string;
  onClose: () => void;
  onRestoreBackup: (payload: PortalBackupPayload, mode: 'merge' | 'replace') => void;
}

export function SyncBackupModal({
  open,
  folders,
  materials,
  defaultBaseUrl,
  onClose,
  onRestoreBackup,
}: SyncBackupModalProps) {
  const [activeTab, setActiveTab] = useState<'sync' | 'backup'>('sync');
  const [exportFormat, setExportFormat] = useState<'js' | 'json'>('js');
  const [baseUrl, setBaseUrl] = useState(defaultBaseUrl);
  const [studentOnly, setStudentOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const exportOutput = useMemo(
    () =>
      generateMaterialsExport(materials, folders, {
        format: exportFormat,
        baseUrl,
        studentOnly,
      }),
    [materials, folders, exportFormat, baseUrl, studentOnly],
  );

  if (!open) return null;

  const triggerTextDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(exportOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleDownloadExport = () => {
    if (exportFormat === 'js') {
      triggerTextDownload(exportOutput, 'materials-data.js', 'application/javascript');
    } else {
      triggerTextDownload(exportOutput, 'materials-index.json', 'application/json');
    }
  };

  const handleDownloadBackup = () => {
    const payload: PortalBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      folders,
      materials,
    };
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(
      JSON.stringify(payload, null, 2),
      `toeic1012-backup-${dateStamp}.json`,
      'application/json',
    );
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupPayload(parsed);
      if (!validation.valid) {
        setRestoreStatus({ type: 'error', message: validation.error });
        return;
      }

      onRestoreBackup(validation.data, restoreMode);
      setRestoreStatus({
        type: 'success',
        message: `Đã khôi phục thành công ${validation.data.folders.length} thư mục và ${validation.data.materials.length} tài liệu (${
          restoreMode === 'merge' ? 'Gộp thêm' : 'Ghi đè toàn bộ'
        }).`,
      });
    } catch {
      setRestoreStatus({
        type: 'error',
        message: 'Không thể đọc tệp JSON. Vui lòng chọn đúng tệp sao lưu của TOEIC 1012.',
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-backup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1A1A]/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-white rounded-[20px] border border-[#F2C6C6] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] flex items-center justify-between">
          <div>
            <h2 id="sync-backup-title" className="font-display text-lg font-bold text-[#1A1A1A]">
              Đồng bộ Portal Học viên & Sao lưu dữ liệu
            </h2>
            <p className="text-xs text-[#6E3B41] mt-0.5">
              Xuất mảng MATERIALS_DATA / materials-index.json hoặc chuyển danh mục giữa các máy tính
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ đồng bộ"
            className="p-2 rounded-full text-[#6B1D26] hover:bg-white/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-[#FCE4E4]">
          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            aria-pressed={activeTab === 'sync'}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'sync'
                ? 'bg-[#C93B4B] text-white'
                : 'bg-[#FFF7F7] text-[#6E3B41] hover:bg-[#FCE4E4]'
            }`}
          >
            <Code2 className="w-4 h-4" aria-hidden="true" />
            <span>Xuất MATERIALS_DATA / JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            aria-pressed={activeTab === 'backup'}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'backup'
                ? 'bg-[#C93B4B] text-white'
                : 'bg-[#FFF7F7] text-[#6E3B41] hover:bg-[#FCE4E4]'
            }`}
          >
            <DatabaseBackup className="w-4 h-4" aria-hidden="true" />
            <span>Sao lưu & Khôi phục</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'sync' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-6">
                  <label htmlFor="export-base-url" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                    Đường dẫn gốc trên GitHub Pages / Host (cho tệp tải lên)
                  </label>
                  <input
                    id="export-base-url"
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://toeic1012.github.io/materials"
                    className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-xs font-mono text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  />
                </div>

                <div className="sm:col-span-6 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExportFormat('js')}
                    aria-pressed={exportFormat === 'js'}
                    className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      exportFormat === 'js'
                        ? 'bg-[#FCE4E4] border-[#C93B4B] text-[#6B1D26]'
                        : 'bg-white border-[#F2C6C6] text-[#6E3B41]'
                    }`}
                  >
                    JS (MATERIALS_DATA)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat('json')}
                    aria-pressed={exportFormat === 'json'}
                    className={`flex-1 py-2 px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      exportFormat === 'json'
                        ? 'bg-[#FCE4E4] border-[#C93B4B] text-[#6B1D26]'
                        : 'bg-white border-[#F2C6C6] text-[#6E3B41]'
                    }`}
                  >
                    JSON (index.json)
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={studentOnly}
                  onChange={(e) => setStudentOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#C93B4B] cursor-pointer"
                />
                <span className="text-xs font-medium text-[#6E3B41]">
                  Chỉ xuất tài liệu thuộc nhóm <strong>Bản học viên</strong> (ẩn tài liệu Có đáp án GV & Khóa mật khẩu)
                </span>
              </label>

              <div className="rounded-[16px] border border-[#F2D2D2] overflow-hidden bg-[#FFF7F7]">
                <div className="px-4 py-2.5 bg-[#FCE4E4]/70 border-b border-[#F2D2D2] flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#6B1D26]">
                    {exportFormat === 'js' ? 'materials-data.js' : 'materials-index.json'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] text-xs font-semibold cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? 'Đã sao chép' : 'Sao chép mã'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadExport}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải xuống</span>
                    </button>
                  </div>
                </div>
                <pre
                  data-testid="sync-export-code"
                  className="p-4 text-xs font-mono text-[#1A1A1A] max-h-72 overflow-auto leading-relaxed"
                >
                  {exportOutput}
                </pre>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Export Backup Card */}
              <div className="p-5 rounded-[16px] bg-[#FFF7F7] border border-[#F2D2D2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1A1A1A]">
                    1. Sao lưu cấu trúc danh mục (.json)
                  </h3>
                  <p className="text-xs text-[#6E3B41] mt-1">
                    Lưu toàn bộ {folders.length} thư mục và {materials.length} bản ghi tài liệu để chuyển sang máy tính khác.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs transition-colors cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Tải bản sao lưu</span>
                </button>
              </div>

              {/* Restore Backup Card */}
              <div className="p-5 rounded-[16px] bg-white border border-[#F2D2D2] space-y-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1A1A1A]">
                    2. Khôi phục từ tệp sao lưu (.json)
                  </h3>
                  <p className="text-xs text-[#6E3B41] mt-1">
                    Chọn cách nhập dữ liệu khi khôi phục danh mục thư mục và tài liệu:
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1A1A1A] cursor-pointer">
                    <input
                      type="radio"
                      name="restore-mode"
                      value="merge"
                      checked={restoreMode === 'merge'}
                      onChange={() => setRestoreMode('merge')}
                      className="accent-[#C93B4B]"
                    />
                    <span>Gộp thêm vào dữ liệu hiện tại (Merge)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1A1A1A] cursor-pointer">
                    <input
                      type="radio"
                      name="restore-mode"
                      value="replace"
                      checked={restoreMode === 'replace'}
                      onChange={() => setRestoreMode('replace')}
                      className="accent-[#C93B4B]"
                    />
                    <span>Ghi đè toàn bộ danh mục (Replace)</span>
                  </label>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Chọn tệp sao lưu .json</span>
                </button>

                {restoreStatus && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 p-3 rounded-[14px] text-xs font-medium ${
                      restoreStatus.type === 'success'
                        ? 'bg-[#DCFCE7] text-[#166534]'
                        : 'bg-[#FEE2E2] text-[#B81D24]'
                    }`}
                  >
                    {restoreStatus.type === 'success' ? (
                      <Check className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{restoreStatus.message}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
