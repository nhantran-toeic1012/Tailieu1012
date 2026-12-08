import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  HardDrive,
  LogOut,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { FolderItem, MaterialItem } from '../types/portal';
import { GoogleAccountProfile } from '../services/googleAuthService';
import {
  DRIVE_APP_FOLDER_NAME,
  DRIVE_CATALOG_FILENAME,
  DriveFileEntry,
  DriveFolderInfo,
} from '../services/googleDriveService';
import { countMaterialsByStorage, formatBytes, formatDateVi } from '../utils/portalLogic';
import { GoogleSignInButton } from './GoogleSignInButton';
import { ConfirmDialog } from './ConfirmDialog';

interface GoogleDriveWorkspaceProps {
  folders: FolderItem[];
  materials: MaterialItem[];
  localStorageBytes: number;
  googleUser: GoogleAccountProfile | null;
  googleConnected: boolean;
  isSigningIn: boolean;
  authError: string | null;
  driveFolder: DriveFolderInfo | null;
  driveFiles: DriveFileEntry[];
  isLoadingDrive: boolean;
  isBusy: boolean;
  busyMessage: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefreshDrive: () => Promise<void>;
  onMigrateLocalToDrive: (materialsToMove: MaterialItem[], freeLocalAfter: boolean) => Promise<void>;
  onBackupCatalogToDrive: () => Promise<void>;
  onRestoreCatalogFromDrive: () => Promise<void>;
  onDeleteDriveFile: (file: DriveFileEntry) => Promise<void>;
  onOpenUploadToDrive: () => void;
}

type PendingDriveAction =
  | { type: 'backup_catalog' }
  | { type: 'restore_catalog' }
  | { type: 'migrate_files'; items: MaterialItem[]; freeLocal: boolean }
  | { type: 'delete_file'; file: DriveFileEntry };

export function GoogleDriveWorkspace({
  folders,
  materials,
  localStorageBytes,
  googleUser,
  googleConnected,
  isSigningIn,
  authError,
  driveFolder,
  driveFiles,
  isLoadingDrive,
  isBusy,
  busyMessage,
  onSignIn,
  onSignOut,
  onRefreshDrive,
  onMigrateLocalToDrive,
  onBackupCatalogToDrive,
  onRestoreCatalogFromDrive,
  onDeleteDriveFile,
  onOpenUploadToDrive,
}: GoogleDriveWorkspaceProps) {
  const [freeLocalAfterMove, setFreeLocalAfterMove] = useState(true);
  const [pendingAction, setPendingAction] = useState<PendingDriveAction | null>(null);

  const storageBreakdown = useMemo(() => countMaterialsByStorage(materials), [materials]);
  const localMaterials = useMemo(
    () => materials.filter((m) => m.sourceKind === 'blob'),
    [materials],
  );
  const totalDriveBytes = useMemo(
    () => driveFiles.reduce((sum, f) => sum + (f.size || 0), 0),
    [driveFiles],
  );

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);

    if (action.type === 'backup_catalog') {
      await onBackupCatalogToDrive();
    } else if (action.type === 'restore_catalog') {
      await onRestoreCatalogFromDrive();
    } else if (action.type === 'migrate_files') {
      await onMigrateLocalToDrive(action.items, action.freeLocal);
    } else if (action.type === 'delete_file') {
      await onDeleteDriveFile(action.file);
    }
  };

  const confirmCopy = (() => {
    if (!pendingAction) return null;
    switch (pendingAction.type) {
      case 'backup_catalog':
        return {
          title: 'Xác nhận sao lưu danh mục lên Google Drive',
          description: `Hệ thống sẽ ghi đè hoặc tạo tệp "${DRIVE_CATALOG_FILENAME}" trong thư mục "${DRIVE_APP_FOLDER_NAME}" trên Google Drive với ${folders.length} thư mục và ${materials.length} tài liệu hiện tại.`,
          confirmLabel: 'Lưu lên Google Drive',
        };
      case 'restore_catalog':
        return {
          title: 'Xác nhận khôi phục danh mục từ Google Drive',
          description: `Hệ thống sẽ đọc tệp "${DRIVE_CATALOG_FILENAME}" từ Google Drive và gộp các thư mục, tài liệu (kèm liên kết Drive & mã Key) vào thư viện trên máy này.`,
          confirmLabel: 'Khôi phục từ Drive',
        };
      case 'migrate_files':
        return {
          title: 'Xác nhận chuyển tệp lên Google Drive',
          description:
            pendingAction.items.length === 1
              ? `Tải tệp "${pendingAction.items[0].title}" (${pendingAction.items[0].id}) lên thư mục "${DRIVE_APP_FOLDER_NAME}" trên Google Drive${
                  pendingAction.freeLocal
                    ? ' và giải phóng bản sao trong IndexedDB trình duyệt?'
                    : '?'
                }`
              : `Tải ${pendingAction.items.length} tệp từ IndexedDB lên thư mục "${DRIVE_APP_FOLDER_NAME}" trên Google Drive${
                  pendingAction.freeLocal
                    ? ' và xóa bản sao cục bộ để giải phóng dung lượng trình duyệt?'
                    : '?'
                }`,
          confirmLabel: 'Chuyển lên Drive',
        };
      case 'delete_file':
        return {
          title: 'Xác nhận xóa tệp khỏi Google Drive',
          description: `Bạn có chắc chắn muốn xóa vĩnh viễn tệp "${pendingAction.file.name}" khỏi Google Drive? Hành động này không thể hoàn tác.`,
          confirmLabel: 'Xóa khỏi Drive',
        };
    }
  })();

  return (
    <main className="flex-1 min-w-0 bg-white px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A1A1A] tracking-tight">
            Lưu trữ đám mây Google Drive
          </h1>
          <p className="text-sm text-[#6E3B41] mt-1">
            Mở rộng sức chứa ngoài IndexedDB, tải trực tiếp tệp nặng lên Google Drive và đồng bộ
            thư viện giữa nhiều máy tính của giáo viên.
          </p>
        </div>

        {googleConnected && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenUploadToDrive}
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] disabled:opacity-50 text-white font-display font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              <span>Tải tệp lên Drive</span>
            </button>

            <button
              type="button"
              onClick={onRefreshDrive}
              disabled={isLoadingDrive || isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF7F7] border border-[#F28482] hover:bg-[#FCE4E4] disabled:opacity-50 text-[#6B1D26] font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Làm mới</span>
            </button>
          </div>
        )}
      </div>

      {/* Storage Overview Stats */}
      <section aria-label="Tổng quan dung lượng lưu trữ" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4">
          <p className="text-xs font-semibold text-[#6E3B41]">Lưu trên Google Drive</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold text-[#C93B4B] tabular-nums">
            {storageBreakdown.driveCount} tệp
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">
            {googleConnected
              ? `Tổng dung lượng thư mục Drive: ${formatBytes(totalDriveBytes)}`
              : `Đã liên kết: ${formatBytes(storageBreakdown.driveBytes)}`}
          </p>
        </div>

        <div className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4">
          <p className="text-xs font-semibold text-[#6E3B41]">Lưu cục bộ (IndexedDB)</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold text-[#1A1A1A] tabular-nums">
            {formatBytes(localStorageBytes)}
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">
            {storageBreakdown.localCount} tệp đang nằm trên trình duyệt này
          </p>
        </div>

        <div className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4">
          <p className="text-xs font-semibold text-[#6E3B41]">Thư mục lưu trên Drive</p>
          <p className="mt-1.5 font-display text-base font-bold text-[#1A1A1A] truncate">
            {driveFolder?.name ?? DRIVE_APP_FOLDER_NAME}
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">
            Chỉ quản lý tệp do TOEIC 1012 tạo ra
          </p>
        </div>
      </section>

      {/* Connection / Sign-in Banner */}
      {!googleConnected ? (
        <section
          aria-label="Kết nối tài khoản Google Drive"
          data-testid="google-drive-connect-card"
          className="rounded-[20px] bg-[#FFF7F7] border-2 border-[#F28482] p-6 sm:p-7 shadow-soft-red flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
              <Cloud className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-[#1A1A1A]">
                Đăng nhập Google để mở khóa kho lưu trữ Google Drive
              </h2>
              <p className="text-xs sm:text-sm text-[#6E3B41] leading-relaxed">
                Ứng dụng sẽ tạo một thư mục riêng mang tên{' '}
                <strong className="text-[#6B1D26]">{DRIVE_APP_FOLDER_NAME}</strong> trên Google
                Drive của bạn để lưu file PDF, HTML, Audio, Video và bản sao lưu danh mục. Ứng dụng
                chỉ thao tác với các tệp do chính TOEIC 1012 tải lên và không truy cập tệp cá nhân
                khác của bạn.
              </p>
              {authError && (
                <p
                  role="alert"
                  className="mt-2 inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[#FEE2E2] text-xs font-semibold text-[#B81D24]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <GoogleSignInButton
              onClick={onSignIn}
              disabled={isSigningIn}
              label={isSigningIn ? 'Đang kết nối Google...' : 'Sign in with Google'}
            />
          </div>
        </section>
      ) : (
        <>
          {/* Connected Account Strip */}
          <section
            aria-label="Tài khoản Google Drive đang kết nối"
            data-testid="google-drive-connected-card"
            className="rounded-[20px] bg-[#DCFCE7] border border-[#86EFAC] px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              {googleUser?.photoURL ? (
                <img
                  src={googleUser.photoURL}
                  alt={googleUser.displayName ?? 'Tài khoản Google'}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full border border-[#86EFAC] shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-white text-[#15803D] font-display font-bold text-sm flex items-center justify-center shrink-0">
                  {(googleUser?.displayName || googleUser?.email || 'G').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#14532D] truncate">
                  Đã kết nối Google Drive · {googleUser?.displayName || 'Giáo viên TOEIC 1012'}
                </p>
                <p className="text-xs text-[#166534] truncate">
                  {googleUser?.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {driveFolder && (
                <a
                  href={driveFolder.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#86EFAC] hover:bg-[#F0FDF4] text-[#14532D] font-semibold text-xs transition-colors whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mở thư mục Drive</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={onSignOut}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#F2C6C6] hover:bg-[#FEE2E2] text-[#6B1D26] font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ngắt kết nối</span>
              </button>
            </div>
          </section>

          {busyMessage && (
            <div
              role="status"
              className="rounded-[16px] bg-[#FCE4E4] border border-[#F28482] px-4 py-3 text-xs font-semibold text-[#6B1D26] flex items-center gap-2.5"
            >
              <RefreshCw className="w-4 h-4 animate-spin text-[#C93B4B] shrink-0" aria-hidden="true" />
              <span>{busyMessage}</span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="rounded-[16px] bg-[#FEE2E2] border border-[#FCA5A5] px-4 py-3 text-xs font-semibold text-[#B81D24] flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          {/* Sync Catalog & Migrate Local Files Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Cloud Catalog Backup / Restore */}
            <section className="rounded-[20px] bg-white border border-[#F2D2D2] shadow-soft-red p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#1A1A1A]">
                    Đồng bộ danh mục giữa các máy tính
                  </h2>
                  <p className="text-xs text-[#6E3B41] mt-1 leading-relaxed">
                    Lưu cấu trúc thư mục, danh sách tài liệu, mã Key và liên kết Google Drive vào
                    tệp <span className="font-mono font-semibold">{DRIVE_CATALOG_FILENAME}</span>{' '}
                    trên Drive để mở lại trên máy tính khác.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setPendingAction({ type: 'backup_catalog' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] disabled:opacity-50 text-white font-display font-semibold text-xs transition-colors cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sao lưu danh mục lên Drive</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setPendingAction({ type: 'restore_catalog' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF7F7] border border-[#F28482] hover:bg-[#FCE4E4] disabled:opacity-50 text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Khôi phục danh mục từ Drive</span>
                </button>
              </div>
            </section>

            {/* Migrate Local IndexedDB Files to Drive */}
            <section className="rounded-[20px] bg-white border border-[#F2D2D2] shadow-soft-red p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#1A1A1A]">
                    Giải phóng bộ nhớ IndexedDB lên Google Drive
                  </h2>
                  <p className="text-xs text-[#6E3B41] mt-1 leading-relaxed">
                    Hiện có <strong className="text-[#1A1A1A]">{localMaterials.length} tệp</strong>{' '}
                    ({formatBytes(localStorageBytes)}) đang lưu cục bộ trên trình duyệt. Chuyển lên
                    Google Drive để tiết kiệm dung lượng máy.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#6E3B41] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={freeLocalAfterMove}
                  onChange={(e) => setFreeLocalAfterMove(e.target.checked)}
                  className="rounded border-[#F28482] accent-[#C93B4B]"
                />
                <span>Tự động xóa bản sao trong IndexedDB sau khi tải lên Drive thành công</span>
              </label>

              <div>
                <button
                  type="button"
                  disabled={isBusy || localMaterials.length === 0}
                  onClick={() =>
                    setPendingAction({
                      type: 'migrate_files',
                      items: localMaterials,
                      freeLocal: freeLocalAfterMove,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] disabled:opacity-50 disabled:cursor-not-allowed text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
                  <span>
                    {localMaterials.length > 0
                      ? `Chuyển tất cả ${localMaterials.length} tệp cục bộ lên Drive`
                      : 'Tất cả tệp đã nằm trên Google Drive'}
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* Files Stored in Google Drive Folder */}
          <section
            aria-label="Danh sách tệp trong thư mục Google Drive"
            className="rounded-[20px] border border-[#F2D2D2] bg-white shadow-soft-red overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#FFF7F7] border-b border-[#FCE4E4] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[#6B1D26]">
                  Tệp trong thư mục &ldquo;{driveFolder?.name ?? DRIVE_APP_FOLDER_NAME}&rdquo;
                </h2>
                <p className="text-xs text-[#6E3B41] mt-0.5">
                  {driveFiles.length} tệp · Tổng dung lượng {formatBytes(totalDriveBytes)}
                </p>
              </div>
            </div>

            {isLoadingDrive ? (
              <div className="py-12 px-6 text-center text-sm text-[#6E3B41]">
                Đang tải danh sách tệp từ Google Drive...
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <p className="font-display text-sm font-bold text-[#1A1A1A]">
                  Thư mục Google Drive chưa có tệp nào
                </p>
                <p className="text-xs text-[#6E3B41]">
                  Nhấn <strong>Tải tệp lên Drive</strong> hoặc chuyển tệp từ IndexedDB lên để bắt
                  đầu lưu trữ đám mây.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FFF7F7]/60 border-b border-[#FCE4E4] text-xs font-bold text-[#6B1D26]">
                      <th className="py-3 px-4">Tên tệp trên Drive</th>
                      <th className="py-3 px-4 whitespace-nowrap">Cập nhật</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Dung lượng</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FCE4E4] text-sm">
                    {driveFiles.map((file) => (
                      <tr key={file.id} className="hover:bg-[#FFF7F7]/70 transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#1A1A1A] max-w-md truncate">
                          {file.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#6E3B41] whitespace-nowrap tabular-nums">
                          {formatDateVi(file.modifiedTime)}
                        </td>
                        <td className="py-3 px-4 text-right text-xs font-mono text-[#6E3B41] whitespace-nowrap tabular-nums">
                          {formatBytes(file.size)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Mở ${file.name} trên Google Drive`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] hover:border-[#F28482] text-[#6B1D26] font-semibold text-xs"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Mở</span>
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setPendingAction({ type: 'delete_file', file })}
                              aria-label={`Xóa ${file.name} khỏi Google Drive`}
                              className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FEE2E2] hover:text-[#B81D24] disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Mandatory Explicit Confirmation Dialog for All Drive Mutations / Deletions */}
      <ConfirmDialog
        open={Boolean(confirmCopy)}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description ?? ''}
        confirmLabel={confirmCopy?.confirmLabel ?? 'Xác nhận'}
        onConfirm={handleConfirmPendingAction}
        onCancel={() => setPendingAction(null)}
      />
    </main>
  );
}
