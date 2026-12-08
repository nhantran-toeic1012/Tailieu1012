import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Pencil,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { FolderItem, MaterialItem } from '../types/portal';
import {
  generateRandomFileKey,
  normalizeVietnamese,
  validateFileKeyChange,
  verifyTeacherMasterKey,
} from '../utils/portalLogic';
import { FormatIcon, getExtensionLabel } from './FormatIcon';
import { StudentCodesPanel } from './StudentCodesPanel';

interface KeyManagementWorkspaceProps {
  folders: FolderItem[];
  materials: MaterialItem[];
  searchQuery: string;
  teacherMasterKey: string;
  studentAccessCodes: string[];
  copiedKey: string | null;
  onCopyText: (key: string, text: string, label: string) => void;
  onSaveFileKey: (materialUid: string, newAccessKey: string) => void;
  onUpdateStudentCodes: (newCodes: string[]) => void;
  onOpenSettingsModal: () => void;
}

export function KeyManagementWorkspace({
  folders,
  materials,
  searchQuery,
  teacherMasterKey,
  studentAccessCodes,
  copiedKey,
  onCopyText,
  onSaveFileKey,
  onUpdateStudentCodes,
  onOpenSettingsModal,
}: KeyManagementWorkspaceProps) {
  const [teacherKeyInput, setTeacherKeyInput] = useState('');
  const [showTeacherKey, setShowTeacherKey] = useState(false);
  const [verifiedTeacherKey, setVerifiedTeacherKey] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState('');

  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState('');
  const [draftError, setDraftError] = useState('');

  const teacherInputRef = useRef<HTMLInputElement>(null);

  const isTeacherVerified =
    verifiedTeacherKey !== null &&
    verifyTeacherMasterKey(verifiedTeacherKey, teacherMasterKey);

  // Automatically re-lock if the teacher changes the master Teacher Key in settings
  useEffect(() => {
    if (
      verifiedTeacherKey !== null &&
      !verifyTeacherMasterKey(verifiedTeacherKey, teacherMasterKey)
    ) {
      setVerifiedTeacherKey(null);
      setEditingUid(null);
      setDraftKey('');
      setDraftError('');
    }
  }, [teacherMasterKey, verifiedTeacherKey]);

  const folderNameMap = useMemo(
    () => new Map(folders.map((f) => [f.id, f.name])),
    [folders],
  );

  const filteredMaterials = useMemo(() => {
    const q = normalizeVietnamese(searchQuery.trim());
    return materials
      .filter((item) => {
        if (folderFilter !== 'all' && item.folderId !== folderFilter) return false;
        if (q) {
          const hay = normalizeVietnamese(
            `${item.id} ${item.title} ${folderNameMap.get(item.folderId) ?? ''}`,
          );
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  }, [materials, folderFilter, searchQuery, folderNameMap]);

  const lockedCount = useMemo(
    () => materials.filter((m) => Boolean(m.accessKey && m.accessKey.trim())).length,
    [materials],
  );

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTeacherMasterKey(teacherKeyInput, teacherMasterKey)) {
      setVerifiedTeacherKey(null);
      setVerifyError(
        'Key Giáo viên không chính xác. Chỉ giáo viên có Key Giáo viên mới có thể xem hoặc đổi mã Key tài liệu.',
      );
      return;
    }
    setVerifiedTeacherKey(teacherKeyInput.trim());
    setTeacherKeyInput('');
    setShowTeacherKey(false);
    setVerifyError('');
  };

  const handleRelockVault = () => {
    setVerifiedTeacherKey(null);
    setTeacherKeyInput('');
    setVerifyError('');
    setEditingUid(null);
    setDraftKey('');
    setDraftError('');
  };

  const handleStartEdit = (item: MaterialItem) => {
    if (!isTeacherVerified) {
      setVerifyError('Vui lòng nhập Key Giáo viên trước khi thay đổi mã Key tài liệu.');
      teacherInputRef.current?.focus();
      return;
    }
    setEditingUid(item.uid);
    setDraftKey(item.accessKey ?? '');
    setDraftError('');
  };

  const handleCancelEdit = () => {
    setEditingUid(null);
    setDraftKey('');
    setDraftError('');
  };

  const handleSaveRowKey = (e: React.FormEvent, item: MaterialItem) => {
    e.preventDefault();
    const validation = validateFileKeyChange({
      teacherKeyInput: verifiedTeacherKey ?? '',
      expectedTeacherKey: teacherMasterKey,
      newFileKey: draftKey,
    });

    if (!validation.valid) {
      if (validation.errors.teacherKey) {
        setVerifiedTeacherKey(null);
        setVerifyError(validation.errors.teacherKey);
        setEditingUid(null);
        return;
      }
      setDraftError(validation.errors.newFileKey ?? 'Mã Key không hợp lệ.');
      return;
    }

    onSaveFileKey(item.uid, draftKey.trim());
    setEditingUid(null);
    setDraftKey('');
    setDraftError('');
  };

  return (
    <main className="flex-1 min-w-0 bg-white px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A1A1A] tracking-tight">
            Quản lý mã Key tài liệu
          </h1>
          <p className="text-sm text-[#6E3B41] mt-1">
            Mục quản lý tập trung mã Key riêng cho {lockedCount}/{materials.length} tài liệu · Chỉ
            giáo viên nhập đúng Key Giáo viên mới được xem hoặc thay đổi.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettingsModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF7F7] border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Settings2 className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
          <span>Đổi Key Giáo viên</span>
        </button>
      </div>

      {/* Teacher Key Gate Card */}
      {!isTeacherVerified ? (
        <section
          aria-label="Xác thực Key Giáo viên"
          data-testid="key-vault-locked-banner"
          className="rounded-[20px] bg-[#FFF7F7] border-2 border-[#F28482] p-5 sm:p-6 shadow-soft-red"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5 max-w-xl">
              <div className="w-11 h-11 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-[#1A1A1A]">
                  Mục mã Key đang được khóa bảo vệ
                </h2>
                <p className="text-xs text-[#6E3B41] mt-1 leading-relaxed">
                  Toàn bộ mã Key của từng file đang được ẩn và khóa chỉnh sửa. Hãy nhập{' '}
                  <strong className="text-[#6B1D26]">Key Giáo viên</strong> để mở quyền xem, sao
                  chép và đổi mã Key tài liệu.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleVerifySubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto lg:min-w-[380px]"
              noValidate
            >
              <label htmlFor="vault-teacher-key-input" className="sr-only">
                Nhập Key Giáo viên
              </label>
              <div className="relative flex-1">
                <input
                  ref={teacherInputRef}
                  id="vault-teacher-key-input"
                  type={showTeacherKey ? 'text' : 'password'}
                  value={teacherKeyInput}
                  onChange={(e) => {
                    setTeacherKeyInput(e.target.value);
                    if (verifyError) setVerifyError('');
                  }}
                  placeholder="Nhập Key Giáo viên..."
                  className="w-full rounded-full bg-white border border-[#F28482] pl-4 pr-10 py-2.5 text-sm font-mono font-semibold text-[#1A1A1A] placeholder:font-sans placeholder:font-normal placeholder:text-[#6E3B41]/65 focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                />
                <button
                  type="button"
                  onClick={() => setShowTeacherKey((v) => !v)}
                  aria-label={showTeacherKey ? 'Ẩn Key Giáo viên' : 'Hiện Key Giáo viên'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6E3B41] hover:text-[#C93B4B] cursor-pointer"
                >
                  {showTeacherKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer shrink-0"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Xác thực Key GV</span>
              </button>
            </form>
          </div>

          {verifyError && (
            <p
              role="alert"
              className="mt-3.5 px-4 py-2.5 rounded-[14px] bg-[#FEE2E2] text-xs font-semibold text-[#B81D24]"
            >
              {verifyError}
            </p>
          )}
        </section>
      ) : (
        <section
          aria-label="Trạng thái đã xác thực Giáo viên"
          data-testid="key-vault-verified-banner"
          className="rounded-[20px] bg-[#DCFCE7] border border-[#86EFAC] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white text-[#15803D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[#14532D]">
                Đã xác thực Key Giáo viên
              </p>
              <p className="text-xs text-[#166534] mt-0.5">
                Bạn có thể xem, sao chép hoặc đổi mã Key riêng cho từng tài liệu bên dưới. Khi rời
                khỏi mục này, quyền chỉnh sửa sẽ tự động khóa lại.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRelockVault}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#86EFAC] hover:bg-[#F0FDF4] text-[#14532D] font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Khóa lại mục Key</span>
          </button>
        </section>
      )}

      {/* Student Portal Access Codes Card (Strictly gated behind Teacher Key) */}
      <section
        aria-label="Mã xác thực Học viên vào cổng"
        className="rounded-[20px] bg-white border border-[#F2D2D2] shadow-soft-red p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#1A1A1A]">
                Mã xác thực Học viên (Cổng vào Web)
              </h2>
              <p className="text-xs text-[#6E3B41] mt-0.5">
                Giáo viên có thể tạo nhiều mã cùng lúc để cấp cho từng học viên · Chỉ xem và cấp mã khi đã xác thực Mã Giáo viên.
              </p>
            </div>
          </div>

          {!isTeacherVerified && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] text-xs font-mono text-[#6E3B41] self-start sm:self-auto shrink-0">
              <Lock className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
              <span>•••••••• (Cần Mã GV để xem / tạo mã)</span>
            </div>
          )}
        </div>

        {isTeacherVerified && (
          <StudentCodesPanel
            codes={studentAccessCodes}
            verifiedTeacherCode={verifiedTeacherKey ?? ''}
            expectedTeacherCode={teacherMasterKey}
            onUpdateCodes={onUpdateStudentCodes}
            onAuthInvalid={handleRelockVault}
          />
        )}
      </section>

      {/* Folder Filter Bar */}
      <section
        aria-label="Lọc danh sách mã Key theo thư mục"
        className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#FCE4E4]"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chọn thư mục">
          <button
            type="button"
            onClick={() => setFolderFilter('all')}
            aria-pressed={folderFilter === 'all'}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              folderFilter === 'all'
                ? 'bg-[#C93B4B] text-white'
                : 'bg-[#FFF7F7] text-[#6E3B41] border border-[#F2C6C6] hover:border-[#F28482]'
            }`}
          >
            Tất cả ({materials.length})
          </button>
          {folders.map((folder) => {
            const active = folderFilter === folder.id;
            const count = materials.filter((m) => m.folderId === folder.id).length;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setFolderFilter(folder.id)}
                aria-pressed={active}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#C93B4B] text-white'
                    : 'bg-[#FFF7F7] text-[#6E3B41] border border-[#F2C6C6] hover:border-[#F28482]'
                }`}
              >
                {folder.name} ({count})
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-[#6E3B41] tabular-nums">
          Hiển thị {filteredMaterials.length} tài liệu
        </span>
      </section>

      {/* Per-File Key Management Table */}
      <section
        aria-label="Bảng quản lý mã Key từng tài liệu"
        data-testid="key-vault-table"
        className="rounded-[20px] border border-[#F2D2D2] bg-white shadow-soft-red overflow-hidden"
      >
        {filteredMaterials.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="font-display text-sm font-bold text-[#1A1A1A]">
              Không tìm thấy tài liệu phù hợp
            </p>
            <p className="text-xs text-[#6E3B41] mt-1">
              Thử đổi bộ lọc thư mục hoặc xóa từ khóa tìm kiếm trên thanh tiêu đề.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF7F7] border-b border-[#FCE4E4] text-xs font-bold text-[#6B1D26]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Mã ID</th>
                  <th className="py-3.5 px-4">Tên tài liệu</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Thư mục</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Định dạng</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Mã Key tài liệu</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FCE4E4] text-sm">
                {filteredMaterials.map((item) => {
                  const folderName = folderNameMap.get(item.folderId) ?? 'Chưa phân loại';
                  const isEditingThis = isTeacherVerified && editingUid === item.uid;
                  const keyCopied = copiedKey === `filekey-${item.uid}`;

                  return (
                    <tr
                      key={item.uid}
                      data-testid={`key-row-${item.id}`}
                      className="hover:bg-[#FFF7F7]/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold text-xs text-[#C93B4B]">
                        {item.id}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-[#1A1A1A] truncate">{item.title}</div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[#6E3B41] whitespace-nowrap">
                        {folderName}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#1A1A1A]">
                          <FormatIcon
                            format={item.format}
                            extension={item.extension}
                            className="w-4 h-4 text-[#C93B4B]"
                          />
                          {getExtensionLabel(item.extension)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[260px]">
                        {!isTeacherVerified ? (
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#6E3B41]">
                            <Lock className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
                            <span aria-label="Mã key đang bị ẩn">••••••••</span>
                          </span>
                        ) : isEditingThis ? (
                          <form
                            onSubmit={(e) => handleSaveRowKey(e, item)}
                            className="space-y-1.5"
                            noValidate
                          >
                            <div className="flex items-center gap-1.5">
                              <label htmlFor={`edit-key-input-${item.uid}`} className="sr-only">
                                Mã Key mới cho {item.id}
                              </label>
                              <input
                                id={`edit-key-input-${item.uid}`}
                                type="text"
                                value={draftKey}
                                onChange={(e) => {
                                  setDraftKey(e.target.value);
                                  if (draftError) setDraftError('');
                                }}
                                placeholder="Nhập mã Key mới..."
                                autoFocus
                                className="w-40 rounded-xl border border-[#F28482] bg-white px-3 py-1.5 text-xs font-mono font-semibold text-[#6B1D26] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftKey(generateRandomFileKey(item.id));
                                  setDraftError('');
                                }}
                                aria-label={`Tạo key ngẫu nhiên cho ${item.id}`}
                                title="Tạo mã Key ngẫu nhiên"
                                className="p-1.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-[#C93B4B] cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="submit"
                                aria-label={`Lưu key cho ${item.id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Lưu Key</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                aria-label={`Hủy đổi key cho ${item.id}`}
                                className="p-1.5 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {draftError && (
                              <p role="alert" className="text-[11px] font-semibold text-[#B81D24]">
                                {draftError}
                              </p>
                            )}
                          </form>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <KeyRound className="w-3.5 h-3.5 text-[#C93B4B] shrink-0" aria-hidden="true" />
                            <span className="font-mono text-xs font-bold text-[#6B1D26]">
                              {item.accessKey || 'Chưa đặt'}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {!isTeacherVerified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6E3B41]/80">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Cần Key GV</span>
                          </span>
                        ) : isEditingThis ? (
                          <span className="text-xs font-semibold text-[#C93B4B]">Đang sửa...</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {item.accessKey && (
                              <button
                                type="button"
                                onClick={() =>
                                  onCopyText(
                                    `filekey-${item.uid}`,
                                    item.accessKey ?? '',
                                    `Đã sao chép mã Key của ${item.id}`,
                                  )
                                }
                                aria-label={`Sao chép mã key của ${item.id}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                              >
                                {keyCopied ? (
                                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>{keyCopied ? 'Đã chép' : 'Chép'}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleStartEdit(item)}
                              aria-label={`Đổi key cho ${item.id}`}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#FCE4E4] hover:bg-[#C93B4B] text-[#6B1D26] hover:text-white font-semibold text-xs transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>Đổi Key</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
