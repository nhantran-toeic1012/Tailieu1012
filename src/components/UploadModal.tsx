import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Cloud,
  HardDrive,
  Hash,
  Link2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FolderItem,
  MaterialCategory,
  MaterialExtension,
  MaterialFormat,
  MaterialItem,
} from '../types/portal';
import {
  ACCEPTED_FILE_EXTENSIONS,
  assignBatchIds,
  defaultAccessKeyForMaterial,
  detectExternalPlatform,
  detectFileFormat,
  formatBytes,
  generateNextId,
  parseTitleFromFilename,
  validateMaterialInput,
} from '../utils/portalLogic';
import { FormatIcon, getExtensionLabel } from './FormatIcon';
import { GoogleSignInButton } from './GoogleSignInButton';

export interface StagedUploadPayload {
  item: MaterialItem;
  blob?: Blob;
  targetStorage?: 'local' | 'drive';
}

interface QueuedFileItem {
  tempId: string;
  file: File;
  id: string;
  title: string;
  folderId: string;
  format: MaterialFormat;
  extension: MaterialExtension;
  mimeType: string;
  category: MaterialCategory;
  notes: string;
}

interface UploadModalProps {
  open: boolean;
  folders: FolderItem[];
  existingMaterials: MaterialItem[];
  defaultFolderId: string;
  googleConnected: boolean;
  defaultTargetStorage?: 'local' | 'drive';
  onGoogleSignIn: () => Promise<void>;
  onClose: () => void;
  onSaveUploads: (payloads: StagedUploadPayload[]) => Promise<void>;
}

export function UploadModal({
  open,
  folders,
  existingMaterials,
  defaultFolderId,
  googleConnected,
  defaultTargetStorage = 'local',
  onGoogleSignIn,
  onClose,
  onSaveUploads,
}: UploadModalProps) {
  const initialFolderId =
    defaultFolderId !== 'all' && folders.some((f) => f.id === defaultFolderId)
      ? defaultFolderId
      : folders[0]?.id ?? '';

  const [activeTab, setActiveTab] = useState<'files' | 'url'>('files');
  const [targetStorage, setTargetStorage] = useState<'local' | 'drive'>(defaultTargetStorage);
  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [batchFolderId, setBatchFolderId] = useState(initialFolderId);
  const [batchCategory, setBatchCategory] = useState<MaterialCategory>('student');
  const [fileError, setFileError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // External URL state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkFolderId, setLinkFolderId] = useState(initialFolderId);
  const [linkId, setLinkId] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkCategory, setLinkCategory] = useState<MaterialCategory>('student');
  const [linkNotes, setLinkNotes] = useState('');
  const [linkErrors, setLinkErrors] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFolderPrefix = (folderId: string) =>
    folders.find((f) => f.id === folderId)?.prefix ?? 'TL';

  useEffect(() => {
    if (!open) return;
    const fallbackFolder =
      defaultFolderId !== 'all' && folders.some((f) => f.id === defaultFolderId)
        ? defaultFolderId
        : folders[0]?.id ?? '';
    setBatchFolderId(fallbackFolder);
    setLinkFolderId(fallbackFolder);
    const prefix = folders.find((f) => f.id === fallbackFolder)?.prefix ?? 'TL';
    const nextSuggestedId = generateNextId(
      prefix,
      existingMaterials.map((m) => m.id),
    );
    setLinkId(nextSuggestedId);
    setQueue([]);
    setFileError('');
    setLinkUrl('');
    setLinkTitle('');
    setLinkNotes('');
    setLinkCategory('student');
    setLinkErrors({});
    setActiveTab('files');
    setTargetStorage(googleConnected && defaultTargetStorage === 'drive' ? 'drive' : 'local');
  }, [open, defaultFolderId, folders, existingMaterials, googleConnected, defaultTargetStorage]);

  if (!open) return null;

  const enqueueFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const unsupportedNames: string[] = [];
    const validFiles: { file: File; info: ReturnType<typeof detectFileFormat> }[] = [];

    for (const file of incoming) {
      const info = detectFileFormat(file.name, file.type);
      if (!info.supported) {
        unsupportedNames.push(file.name);
      } else {
        validFiles.push({ file, info });
      }
    }

    if (unsupportedNames.length > 0) {
      setFileError(
        `Định dạng chưa hỗ trợ: ${unsupportedNames.join(', ')}. Hỗ trợ: ${ACCEPTED_FILE_EXTENSIONS.join(', ')}`,
      );
    } else {
      setFileError('');
    }

    if (validFiles.length === 0) return;

    const targetFolder = batchFolderId || folders[0]?.id || '';
    const prefix = getFolderPrefix(targetFolder);
    const existingIds = [
      ...existingMaterials.map((m) => m.id),
      ...queue.map((q) => q.id),
    ];
    const generatedIds = assignBatchIds(validFiles.length, prefix, existingIds);

    const newItems: QueuedFileItem[] = validFiles.map(({ file, info }, idx) => ({
      tempId: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      id: generatedIds[idx],
      title: parseTitleFromFilename(file.name),
      folderId: targetFolder,
      format: info.format,
      extension: info.extension,
      mimeType: info.mimeType,
      category: batchCategory,
      notes: '',
    }));

    setQueue((prev) => [...prev, ...newItems]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      enqueueFiles(e.dataTransfer.files);
    }
  };

  const applyBatchFolder = (folderId: string) => {
    setBatchFolderId(folderId);
    if (queue.length === 0) return;
    const prefix = getFolderPrefix(folderId);
    const newIds = assignBatchIds(
      queue.length,
      prefix,
      existingMaterials.map((m) => m.id),
    );
    setQueue((prev) =>
      prev.map((item, idx) => ({
        ...item,
        folderId,
        id: newIds[idx],
      })),
    );
  };

  const applyBatchCategory = (category: MaterialCategory) => {
    setBatchCategory(category);
    setQueue((prev) => prev.map((item) => ({ ...item, category })));
  };

  const renumberQueueIds = () => {
    if (queue.length === 0) return;
    const runningIds = existingMaterials.map((m) => m.id);
    setQueue((prev) =>
      prev.map((item) => {
        const prefix = getFolderPrefix(item.folderId);
        const next = generateNextId(prefix, runningIds);
        runningIds.push(next);
        return { ...item, id: next };
      }),
    );
    setFileError('');
  };

  const updateQueuedItem = (tempId: string, patch: Partial<QueuedFileItem>) => {
    setQueue((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, ...patch } : item)),
    );
    if (fileError) setFileError('');
  };

  const removeQueuedItem = (tempId: string) => {
    setQueue((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const handleSaveBatch = async () => {
    if (queue.length === 0) {
      setFileError('Vui lòng chọn hoặc kéo thả ít nhất 1 tệp để tải lên.');
      return;
    }

    const seenIds = new Set(existingMaterials.map((m) => m.id.trim().toUpperCase()));
    for (const q of queue) {
      const trimmedId = q.id.trim();
      const trimmedTitle = q.title.trim();
      if (!trimmedId || !trimmedTitle) {
        setFileError('Mỗi tài liệu cần có đầy đủ Mã ID và Tiêu đề hiển thị.');
        return;
      }
      if (!/^[A-Za-z0-9_-]{2,24}$/.test(trimmedId)) {
        setFileError(`Mã ID "${trimmedId}" không hợp lệ (chỉ dùng chữ, số, _, -).`);
        return;
      }
      const upper = trimmedId.toUpperCase();
      if (seenIds.has(upper)) {
        setFileError(`Mã ID "${trimmedId}" bị trùng lặp. Hãy nhấn "Đánh số tăng dần" hoặc sửa lại.`);
        return;
      }
      seenIds.add(upper);
    }

    if (targetStorage === 'drive' && !googleConnected) {
      setFileError('Vui lòng đăng nhập Google Drive trước khi lưu tệp lên đám mây.');
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const payloads: StagedUploadPayload[] = queue.map((q, idx) => ({
        item: {
          uid: `mat-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          id: q.id.trim(),
          title: q.title.trim(),
          folderId: q.folderId,
          format: q.format,
          extension: q.extension,
          mimeType: q.mimeType,
          fileName: q.file.name,
          fileSize: q.file.size,
          sourceKind: targetStorage === 'drive' ? 'drive' : 'blob',
          category: q.category,
          accessKey: defaultAccessKeyForMaterial(q.id),
          notes: q.notes.trim(),
          createdAt: now,
          updatedAt: now,
        },
        blob: q.file,
        targetStorage,
      }));
      await onSaveUploads(payloads);
      onClose();
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : 'Không thể tải tệp lên. Vui lòng thử lại.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleLinkFolderChange = (folderId: string) => {
    setLinkFolderId(folderId);
    const prefix = getFolderPrefix(folderId);
    const nextId = generateNextId(
      prefix,
      existingMaterials.map((m) => m.id),
    );
    setLinkId(nextId);
  };

  const handleSaveExternalUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateMaterialInput(
      {
        id: linkId,
        title: linkTitle,
        folderId: linkFolderId,
        sourceKind: 'link',
        externalUrl: linkUrl,
      },
      existingMaterials,
    );

    if (!validation.valid) {
      setLinkErrors(validation.errors);
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const payload: StagedUploadPayload = {
        item: {
          uid: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          id: linkId.trim(),
          title: linkTitle.trim(),
          folderId: linkFolderId,
          format: 'link',
          extension: 'url',
          mimeType: 'text/uri-list',
          fileSize: 0,
          externalUrl: linkUrl.trim(),
          sourceKind: 'link',
          category: linkCategory,
          accessKey: defaultAccessKeyForMaterial(linkId),
          notes: linkNotes.trim(),
          createdAt: now,
          updatedAt: now,
        },
      };
      await onSaveUploads([payload]);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1A1A]/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-[20px] border border-[#F2C6C6] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] flex items-center justify-between gap-4">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-bold text-[#1A1A1A]">
              Tải tài liệu giảng dạy lên hệ thống
            </h2>
            <p className="text-xs text-[#6E3B41] mt-0.5">
              Hỗ trợ kéo thả hàng loạt (.html, .pdf, .docx, .xlsx, .tex, .mp3, .wav, .m4a, .mp4) hoặc dán Link ngoài
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ tải lên"
            className="p-2 rounded-full text-[#6B1D26] hover:bg-white/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-[#FCE4E4]">
          <button
            type="button"
            onClick={() => setActiveTab('files')}
            aria-pressed={activeTab === 'files'}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'files'
                ? 'bg-[#C93B4B] text-white'
                : 'bg-[#FFF7F7] text-[#6E3B41] hover:bg-[#FCE4E4]'
            }`}
          >
            <UploadCloud className="w-4 h-4" aria-hidden="true" />
            <span>Tải tệp lên (Hàng loạt)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            aria-pressed={activeTab === 'url'}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'url'
                ? 'bg-[#C93B4B] text-white'
                : 'bg-[#FFF7F7] text-[#6E3B41] hover:bg-[#FCE4E4]'
            }`}
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>Thêm bằng đường link (URL)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'files' ? (
            <div className="space-y-5">
              {/* Storage Destination Toggle: Local IndexedDB vs Google Drive */}
              <div className="p-3.5 rounded-[16px] bg-[#FFF7F7] border border-[#F2D2D2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#6B1D26]">Nơi lưu trữ tệp gốc</p>
                  <p className="text-[11px] text-[#6E3B41]">
                    {targetStorage === 'drive'
                      ? 'Lưu trực tiếp lên Google Drive — không chiếm bộ nhớ IndexedDB trình duyệt.'
                      : 'Lưu cục bộ trong IndexedDB trình duyệt trên máy tính này.'}
                  </p>
                </div>

                <div
                  className="inline-flex items-center p-1 rounded-full bg-white border border-[#F2C6C6] shrink-0 self-start sm:self-auto"
                  role="group"
                  aria-label="Chọn nơi lưu trữ tệp"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTargetStorage('local');
                      if (fileError) setFileError('');
                    }}
                    aria-pressed={targetStorage === 'local'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      targetStorage === 'local'
                        ? 'bg-[#C93B4B] text-white'
                        : 'text-[#6E3B41] hover:text-[#1A1A1A]'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>IndexedDB</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetStorage('drive');
                      if (fileError) setFileError('');
                    }}
                    aria-pressed={targetStorage === 'drive'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      targetStorage === 'drive'
                        ? 'bg-[#C93B4B] text-white'
                        : 'text-[#6E3B41] hover:text-[#1A1A1A]'
                    }`}
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Google Drive</span>
                  </button>
                </div>
              </div>

              {targetStorage === 'drive' && !googleConnected && (
                <div className="p-4 rounded-[16px] bg-white border border-[#F28482] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#6B1D26] font-medium">
                    Bạn cần đăng nhập tài khoản Google để tải tệp trực tiếp lên Google Drive.
                  </p>
                  <GoogleSignInButton onClick={onGoogleSignIn} />
                </div>
              )}

              {/* Drag & Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-[20px] border-2 border-dashed p-7 text-center transition-colors ${
                  isDragging
                    ? 'border-[#C93B4B] bg-[#FCE4E4]/70'
                    : 'border-[#F28482] bg-[#FFF7F7]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_FILE_EXTENSIONS.join(',')}
                  onChange={(e) => {
                    if (e.target.files) {
                      enqueueFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
                <div className="w-12 h-12 mx-auto rounded-2xl bg-white border border-[#F2C6C6] text-[#C93B4B] flex items-center justify-center mb-3">
                  <UploadCloud className="w-6 h-6" aria-hidden="true" />
                </div>
                <p className="font-display font-bold text-sm text-[#1A1A1A]">
                  Kéo và thả nhiều tệp vào đây (10–20 tệp cùng lúc)
                </p>
                <p className="text-xs text-[#6E3B41] mt-1">
                  {targetStorage === 'drive'
                    ? 'Tệp sẽ được tải trực tiếp lên thư mục TOEIC 1012 trên Google Drive'
                    : 'Tệp được lưu trực tiếp vào IndexedDB không giới hạn 5MB'}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 px-5 py-2 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Chọn tệp từ máy tính
                </button>
              </div>

              {fileError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-[14px] bg-[#FEE2E2] text-[#B81D24] text-xs font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{fileError}</span>
                </div>
              )}

              {/* Batch Configuration Bar */}
              {queue.length > 0 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-[16px] bg-[#FFF7F7] border border-[#F2D2D2] flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label
                          htmlFor="batch-folder-select"
                          className="block text-xs font-semibold text-[#6E3B41] mb-1"
                        >
                          Áp dụng chung Thư mục
                        </label>
                        <select
                          id="batch-folder-select"
                          value={batchFolderId}
                          onChange={(e) => applyBatchFolder(e.target.value)}
                          className="rounded-full bg-white border border-[#F28482] px-3.5 py-1.5 text-xs font-medium text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                        >
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} ({f.prefix}_XX)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="batch-category-select"
                          className="block text-xs font-semibold text-[#6E3B41] mb-1"
                        >
                          Phân loại chung
                        </label>
                        <select
                          id="batch-category-select"
                          value={batchCategory}
                          onChange={(e) => applyBatchCategory(e.target.value as MaterialCategory)}
                          className="rounded-full bg-white border border-[#F28482] px-3.5 py-1.5 text-xs font-medium text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                        >
                          {(Object.keys(CATEGORY_LABELS) as MaterialCategory[]).map((cat) => (
                            <option key={cat} value={cat}>
                              {CATEGORY_LABELS[cat]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={renumberQueueIds}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <Hash className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Đánh số ID tăng dần</span>
                    </button>
                  </div>

                  {/* Staged Queue Items */}
                  <div className="space-y-3">
                    {queue.map((q) => (
                      <div
                        key={q.tempId}
                        className="p-4 rounded-[16px] bg-white border border-[#F2D2D2] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FormatIcon
                              format={q.format}
                              extension={q.extension}
                              className="w-4 h-4 text-[#C93B4B] shrink-0"
                            />
                            <span className="text-xs font-semibold text-[#1A1A1A] truncate">
                              {q.file.name}
                            </span>
                            <span className="text-xs font-mono text-[#6E3B41] shrink-0">
                              {getExtensionLabel(q.extension)} · {formatBytes(q.file.size)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeQueuedItem(q.tempId)}
                            aria-label={`Bỏ tệp ${q.file.name}`}
                            className="p-1.5 rounded-full text-[#6E3B41] hover:bg-[#FEE2E2] hover:text-[#B81D24] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-3">
                            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
                              Mã bài tập (ID)
                            </label>
                            <input
                              type="text"
                              value={q.id}
                              onChange={(e) => updateQueuedItem(q.tempId, { id: e.target.value })}
                              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs font-mono font-semibold text-[#C93B4B] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
                              Tiêu đề hiển thị
                            </label>
                            <input
                              type="text"
                              value={q.title}
                              onChange={(e) => updateQueuedItem(q.tempId, { title: e.target.value })}
                              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
                              Thư mục
                            </label>
                            <select
                              value={q.folderId}
                              onChange={(e) =>
                                updateQueuedItem(q.tempId, { folderId: e.target.value })
                              }
                              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs text-[#1A1A1A] bg-white focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                            >
                              {folders.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-4">
                            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
                              Phân loại
                            </label>
                            <select
                              value={q.category}
                              onChange={(e) =>
                                updateQueuedItem(q.tempId, {
                                  category: e.target.value as MaterialCategory,
                                })
                              }
                              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs text-[#1A1A1A] bg-white focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                            >
                              {(Object.keys(CATEGORY_LABELS) as MaterialCategory[]).map((cat) => (
                                <option key={cat} value={cat}>
                                  {CATEGORY_LABELS[cat]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-8">
                            <label className="block text-[11px] font-semibold text-[#6E3B41] mb-1">
                              Ghi chú nội bộ (tùy chọn)
                            </label>
                            <input
                              type="text"
                              value={q.notes}
                              onChange={(e) => updateQueuedItem(q.tempId, { notes: e.target.value })}
                              placeholder="vd: Giao về nhà buổi 3..."
                              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* External URL Form */
            <form id="external-url-form" onSubmit={handleSaveExternalUrl} className="space-y-4" noValidate>
              <div>
                <label htmlFor="upload-link-url" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                  Đường dẫn tài liệu ngoài (GitHub Pages, Google Drive, YouTube, Quizlet...)
                </label>
                <input
                  id="upload-link-url"
                  type="url"
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    if (linkErrors.externalUrl) {
                      setLinkErrors((prev) => ({ ...prev, externalUrl: '' }));
                    }
                  }}
                  placeholder="https://toeic1012.github.io/smart-listening-03"
                  className="w-full rounded-[14px] border border-[#F28482] bg-[#FFF7F7] focus:bg-white px-4 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                />
                {linkUrl.trim().startsWith('http') && !linkErrors.externalUrl && (
                  <p className="mt-1 text-xs text-[#6E3B41]">
                    Nguồn nhận diện: <strong className="text-[#6B1D26]">{detectExternalPlatform(linkUrl)}</strong>
                  </p>
                )}
                {linkErrors.externalUrl && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#B81D24]">
                    {linkErrors.externalUrl}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-4">
                  <label htmlFor="upload-link-id" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                    Mã bài tập (ID)
                  </label>
                  <input
                    id="upload-link-id"
                    type="text"
                    value={linkId}
                    onChange={(e) => {
                      setLinkId(e.target.value);
                      if (linkErrors.id) setLinkErrors((prev) => ({ ...prev, id: '' }));
                    }}
                    placeholder="vd: SL_03"
                    className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2.5 text-sm font-mono font-semibold text-[#C93B4B] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  />
                  {linkErrors.id && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#B81D24]">
                      {linkErrors.id}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-8">
                  <label htmlFor="upload-link-title" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                    Tiêu đề hiển thị
                  </label>
                  <input
                    id="upload-link-title"
                    type="text"
                    value={linkTitle}
                    onChange={(e) => {
                      setLinkTitle(e.target.value);
                      if (linkErrors.title) setLinkErrors((prev) => ({ ...prev, title: '' }));
                    }}
                    placeholder="vd: Luyện đề ETS 2026 — Test 01 Online"
                    className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  />
                  {linkErrors.title && (
                    <p role="alert" className="mt-1 text-xs font-medium text-[#B81D24]">
                      {linkErrors.title}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="upload-link-folder" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                    Thư mục / Khóa học
                  </label>
                  <select
                    id="upload-link-folder"
                    value={linkFolderId}
                    onChange={(e) => handleLinkFolderChange(e.target.value)}
                    className="w-full rounded-[14px] border border-[#F2C6C6] bg-white px-3.5 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  >
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="upload-link-category" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                    Phân loại tài liệu
                  </label>
                  <select
                    id="upload-link-category"
                    value={linkCategory}
                    onChange={(e) => setLinkCategory(e.target.value as MaterialCategory)}
                    className="w-full rounded-[14px] border border-[#F2C6C6] bg-white px-3.5 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as MaterialCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="text-xs text-[#6E3B41] bg-[#FFF7F7] border border-[#FCE4E4] rounded-[14px] px-3.5 py-2.5">
                Tài liệu mới sẽ tự động được khóa bằng mã Key mặc định. Để xem hoặc thay đổi mã Key,
                vui lòng vào mục <strong className="text-[#6B1D26]">Quản lý mã Key</strong> và xác
                thực Key Giáo viên.
              </p>

              <div>
                <label htmlFor="upload-link-notes" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                  Ghi chú nội bộ
                </label>
                <textarea
                  id="upload-link-notes"
                  rows={2}
                  value={linkNotes}
                  onChange={(e) => setLinkNotes(e.target.value)}
                  placeholder="Ghi chú cho giáo viên về thời điểm dùng tài liệu hoặc mật khẩu..."
                  className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#FFF7F7] border-t border-[#FCE4E4] flex items-center justify-between gap-3">
          <span className="text-xs text-[#6E3B41]">
            {activeTab === 'files'
              ? queue.length > 0
                ? `Đang chuẩn bị lưu ${queue.length} tệp vào thư viện`
                : 'Chưa có tệp nào trong hàng đợi'
              : 'Đường link sẽ được đưa vào danh sách đồng bộ ngay'}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-white border border-[#F2C6C6] text-[#6E3B41] hover:text-[#1A1A1A] font-semibold text-xs transition-colors cursor-pointer"
            >
              Hủy
            </button>

            {activeTab === 'files' ? (
              <button
                type="button"
                disabled={isSaving || queue.length === 0}
                onClick={handleSaveBatch}
                className="px-6 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-semibold text-xs transition-colors cursor-pointer"
              >
                {isSaving
                  ? 'Đang lưu...'
                  : queue.length > 1
                    ? `Lưu tất cả (${queue.length} tệp)`
                    : 'Lưu tài liệu'}
              </button>
            ) : (
              <button
                type="submit"
                form="external-url-form"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] disabled:opacity-50 text-white font-display font-semibold text-xs transition-colors cursor-pointer"
              >
                {isSaving ? 'Đang lưu...' : 'Lưu liên kết'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
