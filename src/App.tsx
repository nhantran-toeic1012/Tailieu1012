import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  FolderItem,
  MaterialFormat,
  MaterialItem,
  PortalBackupPayload,
  SortOption,
  TeacherSettings,
  ViewMode,
} from './types/portal';
import { DEFAULT_TEACHER_SETTINGS, storageService } from './services/storageService';
import {
  clearGoogleAccessToken,
  getGoogleAccessToken,
  GoogleAccountProfile,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from './services/googleAuthService';
import {
  deleteDriveFile,
  downloadDriveFileBlob,
  DriveAuthExpiredError,
  DriveFileEntry,
  DriveFolderInfo,
  ensureAppFolder,
  listDriveFiles,
  loadCatalogFromDrive,
  saveCatalogToDrive,
  uploadFileToDrive,
} from './services/googleDriveService';
import { filterAndSortMaterials } from './utils/portalLogic';
import { StudentAccessGate } from './components/StudentAccessGate';
import { PortalHeader } from './components/PortalHeader';
import { FolderSidebar } from './components/FolderSidebar';
import { MaterialWorkspace } from './components/MaterialWorkspace';
import { StagedUploadPayload, UploadModal } from './components/UploadModal';
import { PreviewModal } from './components/PreviewModal';
import { EditMaterialModal } from './components/EditMaterialModal';
import { SyncBackupModal } from './components/SyncBackupModal';
import { SettingsModal } from './components/SettingsModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { KeyManagementWorkspace } from './components/KeyManagementWorkspace';
import { GoogleDriveWorkspace } from './components/GoogleDriveWorkspace';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() =>
    storageService.isSessionUnlocked(),
  );

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [settings, setSettings] = useState<TeacherSettings>(DEFAULT_TEACHER_SETTINGS);
  const [storageBytes, setStorageBytes] = useState(0);

  // Navigation & filter state
  const [activeSection, setActiveSection] = useState<'materials' | 'keys' | 'drive'>('materials');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<MaterialFormat | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Google Drive integration state (token lives strictly in-memory inside googleAuthService)
  const [googleUser, setGoogleUser] = useState<GoogleAccountProfile | null>(null);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [driveFolder, setDriveFolder] = useState<DriveFolderInfo | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileEntry[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isDriveBusy, setIsDriveBusy] = useState(false);
  const [driveBusyMessage, setDriveBusyMessage] = useState<string | null>(null);

  // Modals & confirmation state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadDefaultTarget, setUploadDefaultTarget] = useState<'local' | 'drive'>('local');
  const [previewMaterial, setPreviewMaterial] = useState<MaterialItem | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pendingDeleteMaterial, setPendingDeleteMaterial] = useState<MaterialItem | null>(
    null,
  );
  const [pendingDeleteFolder, setPendingDeleteFolder] = useState<FolderItem | null>(null);

  // Ephemeral feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const refreshStorageUsage = useCallback(async () => {
    const bytes = await storageService.getStorageUsageBytes();
    setStorageBytes(bytes);
  }, []);

  useEffect(() => {
    let active = true;
    storageService.initialize().then(async (initial) => {
      if (!active) return;
      setFolders(initial.folders);
      setMaterials(initial.materials);
      setSettings(initial.settings);
      await refreshStorageUsage();
      if (active) setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, [refreshStorageUsage]);

  const handleDriveAuthExpired = useCallback(() => {
    clearGoogleAccessToken();
    setGoogleConnected(false);
    setGoogleAuthError('Phiên kết nối Google Drive đã hết hạn. Vui lòng đăng nhập lại.');
  }, []);

  const refreshDriveWorkspace = useCallback(
    async (explicitToken?: string) => {
      const token = explicitToken ?? getGoogleAccessToken();
      if (!token) {
        setGoogleConnected(false);
        return;
      }
      setIsLoadingDrive(true);
      setGoogleAuthError(null);
      try {
        const folder = await ensureAppFolder(token);
        setDriveFolder(folder);
        const files = await listDriveFiles(token, folder.id);
        setDriveFiles(files);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleDriveAuthExpired();
        } else {
          setGoogleAuthError(
            err instanceof Error ? err.message : 'Không thể kết nối Google Drive.',
          );
        }
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [handleDriveAuthExpired],
  );

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (profile, token) => {
        setGoogleUser(profile);
        setGoogleConnected(true);
        void refreshDriveWorkspace(token);
      },
      () => {
        setGoogleConnected(false);
      },
    );
    return unsubscribe;
  }, [refreshDriveWorkspace]);

  const handleGoogleSignIn = useCallback(async () => {
    setIsGoogleSigningIn(true);
    setGoogleAuthError(null);
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser(user);
      setGoogleConnected(true);
      await refreshDriveWorkspace(accessToken);
      showToast(`Đã kết nối Google Drive (${user.email ?? user.displayName ?? 'Google'})`);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Bạn đã đóng cửa sổ đăng nhập Google.'
          : err instanceof Error
            ? err.message
            : 'Đăng nhập Google thất bại. Vui lòng thử lại.';
      setGoogleAuthError(msg);
    } finally {
      setIsGoogleSigningIn(false);
    }
  }, [refreshDriveWorkspace, showToast]);

  const handleGoogleSignOut = useCallback(async () => {
    await googleLogout();
    setGoogleUser(null);
    setGoogleConnected(false);
    setDriveFolder(null);
    setDriveFiles([]);
    setGoogleAuthError(null);
    showToast('Đã ngắt kết nối Google Drive');
  }, [showToast]);

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) ?? null,
    [folders, selectedFolderId],
  );

  const filteredMaterials = useMemo(
    () =>
      filterAndSortMaterials(materials, {
        folderId: selectedFolderId,
        format: formatFilter,
        searchQuery,
        sortBy,
      }),
    [materials, selectedFolderId, formatFilter, searchQuery, sortBy],
  );

  // Student Access Gate handlers
  const handleUnlock = (remember: boolean) => {
    storageService.setSessionUnlocked(true, remember);
    setIsUnlocked(true);
    showToast('Đã xác thực học viên · Chào mừng đến với TOEIC 1012');
  };

  const handleLock = () => {
    storageService.setSessionUnlocked(false, false);
    setIsUnlocked(false);
    setActiveSection('materials');
    setPreviewMaterial(null);
    setUploadOpen(false);
    setSyncOpen(false);
    setSettingsOpen(false);
  };

  // Folder CRUD
  const handleCreateFolder = (name: string, prefix: string) => {
    const newFolder: FolderItem = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      prefix,
      createdAt: new Date().toISOString(),
    };
    const nextFolders = [...folders, newFolder];
    setFolders(nextFolders);
    storageService.saveFolders(nextFolders);
    setActiveSection('materials');
    setSelectedFolderId(newFolder.id);
    showToast(`Đã tạo thư mục "${name}"`);
  };

  const handleRenameFolder = (folderId: string, newName: string, newPrefix: string) => {
    const nextFolders = folders.map((f) =>
      f.id === folderId ? { ...f, name: newName, prefix: newPrefix } : f,
    );
    setFolders(nextFolders);
    storageService.saveFolders(nextFolders);
    showToast(`Đã đổi tên thư mục thành "${newName}"`);
  };

  const handleConfirmDeleteFolder = async () => {
    if (!pendingDeleteFolder) return;
    const targetId = pendingDeleteFolder.id;
    const remainingFolders = folders.filter((f) => f.id !== targetId);

    const affectedMaterials = materials.filter((m) => m.folderId === targetId);
    let nextMaterials: MaterialItem[];

    if (remainingFolders.length > 0) {
      // Reassign materials safely to the first remaining folder so teacher never loses files unexpectedly
      const fallbackFolderId = remainingFolders[0].id;
      nextMaterials = materials.map((m) =>
        m.folderId === targetId ? { ...m, folderId: fallbackFolderId } : m,
      );
    } else {
      nextMaterials = materials.filter((m) => m.folderId !== targetId);
      await Promise.all(
        affectedMaterials.map((m) => storageService.deleteFileBlob(m.uid)),
      );
      await refreshStorageUsage();
    }

    setFolders(remainingFolders);
    setMaterials(nextMaterials);
    storageService.saveFolders(remainingFolders);
    storageService.saveMaterials(nextMaterials);

    if (selectedFolderId === targetId) {
      setSelectedFolderId('all');
    }

    showToast(
      affectedMaterials.length > 0 && remainingFolders.length > 0
        ? `Đã xóa thư mục "${pendingDeleteFolder.name}" và chuyển ${affectedMaterials.length} tài liệu sang "${remainingFolders[0].name}"`
        : `Đã xóa thư mục "${pendingDeleteFolder.name}"`,
    );
    setPendingDeleteFolder(null);
  };

  // Material CRUD
  const handleSaveUploads = async (payloads: StagedUploadPayload[]) => {
    const finalizedItems: MaterialItem[] = [];
    const needsDrive = payloads.some((p) => p.targetStorage === 'drive' && p.blob);

    let driveToken: string | null = null;
    let folderInfo = driveFolder;
    if (needsDrive) {
      driveToken = getGoogleAccessToken();
      if (!driveToken) {
        throw new Error('Phiên Google Drive đã hết hạn. Vui lòng đăng nhập Google lại.');
      }
      if (!folderInfo) {
        folderInfo = await ensureAppFolder(driveToken);
        setDriveFolder(folderInfo);
      }
    }

    for (const p of payloads) {
      if (p.targetStorage === 'drive' && p.blob && driveToken && folderInfo) {
        try {
          const uploaded = await uploadFileToDrive(
            driveToken,
            p.blob,
            `${p.item.id}_${p.item.fileName || `${p.item.id}.${p.item.extension}`}`,
            p.item.mimeType,
            folderInfo.id,
          );
          finalizedItems.push({
            ...p.item,
            sourceKind: 'drive',
            driveFileId: uploaded.id,
            driveWebViewLink: uploaded.webViewLink,
          });
        } catch (err) {
          if (err instanceof DriveAuthExpiredError) {
            handleDriveAuthExpired();
          }
          throw err;
        }
      } else {
        if (p.blob) {
          await storageService.saveFileBlob(p.item.uid, p.blob);
        }
        finalizedItems.push(p.item);
      }
    }

    const nextMaterials = [...finalizedItems, ...materials];
    setMaterials(nextMaterials);
    storageService.saveMaterials(nextMaterials);
    await refreshStorageUsage();
    if (needsDrive && driveToken) {
      await refreshDriveWorkspace(driveToken);
    }
    showToast(
      needsDrive
        ? finalizedItems.length > 1
          ? `Đã tải ${finalizedItems.length} tài liệu lên Google Drive`
          : `Đã tải tài liệu ${finalizedItems[0].id} lên Google Drive`
        : finalizedItems.length > 1
          ? `Đã lưu thành công ${finalizedItems.length} tài liệu vào thư viện`
          : `Đã thêm tài liệu ${finalizedItems[0].id}`,
    );
  };

  const handleMigrateLocalToDrive = async (
    itemsToMove: MaterialItem[],
    freeLocalAfter: boolean,
  ) => {
    const token = getGoogleAccessToken();
    if (!token) {
      handleDriveAuthExpired();
      return;
    }

    setIsDriveBusy(true);
    setGoogleAuthError(null);
    try {
      const folderInfo = driveFolder ?? (await ensureAppFolder(token));
      setDriveFolder(folderInfo);

      const updates = new Map<string, { driveFileId: string; driveWebViewLink?: string }>();
      let movedCount = 0;

      for (const item of itemsToMove) {
        setDriveBusyMessage(`Đang tải ${item.id} (${movedCount + 1}/${itemsToMove.length}) lên Google Drive...`);
        const blob = await storageService.getFileBlob(item.uid);
        if (!blob) continue;

        const uploaded = await uploadFileToDrive(
          token,
          blob,
          `${item.id}_${item.fileName || `${item.id}.${item.extension}`}`,
          item.mimeType,
          folderInfo.id,
        );
        updates.set(item.uid, {
          driveFileId: uploaded.id,
          driveWebViewLink: uploaded.webViewLink,
        });
        if (freeLocalAfter) {
          await storageService.deleteFileBlob(item.uid);
        }
        movedCount += 1;
      }

      if (updates.size > 0) {
        const now = new Date().toISOString();
        const nextMaterials = materials.map((m) => {
          const patch = updates.get(m.uid);
          if (!patch) return m;
          return {
            ...m,
            sourceKind: 'drive' as const,
            driveFileId: patch.driveFileId,
            driveWebViewLink: patch.driveWebViewLink,
            updatedAt: now,
          };
        });
        setMaterials(nextMaterials);
        storageService.saveMaterials(nextMaterials);
      }

      await refreshStorageUsage();
      await refreshDriveWorkspace(token);
      showToast(`Đã chuyển thành công ${movedCount} tài liệu lên Google Drive`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired();
      } else {
        setGoogleAuthError(
          err instanceof Error ? err.message : 'Không thể chuyển tệp lên Google Drive.',
        );
      }
    } finally {
      setIsDriveBusy(false);
      setDriveBusyMessage(null);
    }
  };

  const handleBackupCatalogToDrive = async () => {
    const token = getGoogleAccessToken();
    if (!token) {
      handleDriveAuthExpired();
      return;
    }

    setIsDriveBusy(true);
    setDriveBusyMessage('Đang sao lưu danh mục tài liệu lên Google Drive...');
    setGoogleAuthError(null);
    try {
      const folderInfo = driveFolder ?? (await ensureAppFolder(token));
      setDriveFolder(folderInfo);
      await saveCatalogToDrive(
        token,
        {
          version: 1,
          exportedAt: new Date().toISOString(),
          folders,
          materials,
        },
        folderInfo.id,
      );
      await refreshDriveWorkspace(token);
      showToast('Đã sao lưu danh mục TOEIC 1012 lên Google Drive');
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired();
      } else {
        setGoogleAuthError(
          err instanceof Error ? err.message : 'Sao lưu danh mục lên Google Drive thất bại.',
        );
      }
    } finally {
      setIsDriveBusy(false);
      setDriveBusyMessage(null);
    }
  };

  const handleRestoreCatalogFromDrive = async () => {
    const token = getGoogleAccessToken();
    if (!token) {
      handleDriveAuthExpired();
      return;
    }

    setIsDriveBusy(true);
    setDriveBusyMessage('Đang đọc danh mục tài liệu từ Google Drive...');
    setGoogleAuthError(null);
    try {
      const folderInfo = driveFolder ?? (await ensureAppFolder(token));
      setDriveFolder(folderInfo);
      const payload = await loadCatalogFromDrive(token, folderInfo.id);
      if (!payload) {
        showToast('Chưa có bản sao lưu danh mục nào trên Google Drive.');
        return;
      }
      handleRestoreBackup(payload, 'merge');
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired();
      } else {
        setGoogleAuthError(
          err instanceof Error ? err.message : 'Không thể đọc danh mục từ Google Drive.',
        );
      }
    } finally {
      setIsDriveBusy(false);
      setDriveBusyMessage(null);
    }
  };

  const handleDeleteDriveFileFromCloud = async (file: DriveFileEntry) => {
    const token = getGoogleAccessToken();
    if (!token) {
      handleDriveAuthExpired();
      return;
    }

    setIsDriveBusy(true);
    setDriveBusyMessage(`Đang xóa "${file.name}" khỏi Google Drive...`);
    setGoogleAuthError(null);
    try {
      await deleteDriveFile(token, file.id);
      const linkedMaterials = materials.filter((m) => m.driveFileId === file.id);
      if (linkedMaterials.length > 0) {
        const nextMaterials = materials.filter((m) => m.driveFileId !== file.id);
        setMaterials(nextMaterials);
        storageService.saveMaterials(nextMaterials);
      }
      await refreshDriveWorkspace(token);
      showToast(`Đã xóa tệp "${file.name}" khỏi Google Drive`);
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        handleDriveAuthExpired();
      } else {
        setGoogleAuthError(
          err instanceof Error ? err.message : 'Không thể xóa tệp khỏi Google Drive.',
        );
      }
    } finally {
      setIsDriveBusy(false);
      setDriveBusyMessage(null);
    }
  };

  const handleEditMaterial = (updated: MaterialItem) => {
    const nextMaterials = materials.map((m) => (m.uid === updated.uid ? updated : m));
    setMaterials(nextMaterials);
    storageService.saveMaterials(nextMaterials);
    if (previewMaterial?.uid === updated.uid) {
      setPreviewMaterial(updated);
    }
    showToast(`Đã cập nhật tài liệu ${updated.id}`);
  };

  const handleSaveFileKey = (materialUid: string, newAccessKey: string) => {
    const now = new Date().toISOString();
    let updatedItem: MaterialItem | null = null;
    const nextMaterials = materials.map((m) => {
      if (m.uid !== materialUid) return m;
      updatedItem = { ...m, accessKey: newAccessKey, updatedAt: now };
      return updatedItem;
    });
    setMaterials(nextMaterials);
    storageService.saveMaterials(nextMaterials);
    if (updatedItem && previewMaterial?.uid === materialUid) {
      setPreviewMaterial(updatedItem);
    }
    const label = updatedItem ? (updatedItem as MaterialItem).id : materialUid;
    showToast(`Đã cập nhật mã Key mới cho tài liệu ${label}`);
  };

  const handleConfirmDeleteMaterial = async () => {
    if (!pendingDeleteMaterial) return;
    const target = pendingDeleteMaterial;
    const nextMaterials = materials.filter((m) => m.uid !== target.uid);
    setMaterials(nextMaterials);
    storageService.saveMaterials(nextMaterials);
    if (target.sourceKind === 'blob') {
      await storageService.deleteFileBlob(target.uid);
      await refreshStorageUsage();
    } else if (target.sourceKind === 'drive' && target.driveFileId) {
      const token = getGoogleAccessToken();
      if (token) {
        try {
          await deleteDriveFile(token, target.driveFileId);
          await refreshDriveWorkspace(token);
        } catch (err) {
          if (err instanceof DriveAuthExpiredError) {
            handleDriveAuthExpired();
          }
        }
      }
    }
    if (previewMaterial?.uid === target.uid) {
      setPreviewMaterial(null);
    }
    showToast(`Đã xóa tài liệu ${target.id}`);
    setPendingDeleteMaterial(null);
  };

  const handleDownloadMaterial = async (material: MaterialItem) => {
    if (settings.lockDownloads) {
      showToast('Chức năng tải tài liệu xuống hiện đang bị khóa.');
      return;
    }
    let blob: Blob | null = null;

    if (material.sourceKind === 'blob') {
      blob = await storageService.getFileBlob(material.uid);
      if (!blob) {
        showToast('Không tìm thấy tệp gốc trong IndexedDB của trình duyệt này.');
        return;
      }
    } else if (material.sourceKind === 'drive' && material.driveFileId) {
      const token = getGoogleAccessToken();
      if (!token) {
        showToast('Vui lòng kết nối Google Drive để tải tệp này về máy.');
        setActiveSection('drive');
        return;
      }
      try {
        blob = await downloadDriveFileBlob(token, material.driveFileId);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          handleDriveAuthExpired();
        }
        showToast('Không thể tải tệp từ Google Drive.');
        return;
      }
    } else {
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = material.fileName || `${material.id}.${material.extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Đang tải xuống ${link.download}`);
  };

  const handleCopyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback copy via temporary textarea if clipboard API is restricted
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopiedKey(key);
    showToast(label);
    setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  };

  // Backup Restore & Settings
  const handleRestoreBackup = (
    payload: PortalBackupPayload,
    mode: 'merge' | 'replace',
  ) => {
    if (mode === 'replace') {
      setFolders(payload.folders);
      setMaterials(payload.materials);
      storageService.saveFolders(payload.folders);
      storageService.saveMaterials(payload.materials);
      setSelectedFolderId('all');
      showToast('Đã khôi phục toàn bộ danh mục từ tệp sao lưu');
      return;
    }

    const folderMap = new Map(folders.map((f) => [f.id, f]));
    for (const f of payload.folders) {
      if (!folderMap.has(f.id)) folderMap.set(f.id, f);
    }
    const mergedFolders = Array.from(folderMap.values());

    const existingMatByUid = new Map(materials.map((m) => [m.uid, m]));
    for (const m of payload.materials) {
      if (!existingMatByUid.has(m.uid)) existingMatByUid.set(m.uid, m);
    }
    const mergedMaterials = Array.from(existingMatByUid.values());

    setFolders(mergedFolders);
    setMaterials(mergedMaterials);
    storageService.saveFolders(mergedFolders);
    storageService.saveMaterials(mergedMaterials);
    showToast('Đã gộp dữ liệu sao lưu vào thư viện hiện tại');
  };

  const handleSaveSettings = (updated: TeacherSettings) => {
    setSettings(updated);
    storageService.saveSettings(updated);
    showToast('Đã cập nhật cài đặt bảo mật & đồng bộ');
  };

  const handleUpdateStudentCodes = (newCodes: string[]) => {
    const cleaned = Array.from(
      new Set(newCodes.map((c) => c.trim()).filter(Boolean)),
    );
    const updated: TeacherSettings = {
      ...settings,
      studentAccessCodes: cleaned,
    };
    setSettings(updated);
    storageService.saveSettings(updated);
    showToast(`Đã cập nhật danh sách Mã xác thực Học viên (${cleaned.length} mã)`);
  };

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#FFF7F7] flex items-center justify-center p-6">
        <p className="font-display text-sm font-semibold text-[#6E3B41]">
          Đang khởi tạo TOEIC 1012...
        </p>
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <StudentAccessGate
        expectedStudentCodes={settings.studentAccessCodes}
        expectedTeacherCode={settings.pin}
        defaultRemember={settings.rememberSession}
        onUnlock={handleUnlock}
        onUpdateStudentCodes={handleUpdateStudentCodes}
      />
    );
  }

  const affectedFolderFileCount = pendingDeleteFolder
    ? materials.filter((m) => m.folderId === pendingDeleteFolder.id).length
    : 0;

  return (
    <div className="min-h-screen bg-white text-[#1A1A1A] flex flex-col">
      <PortalHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenUpload={() => {
          setUploadDefaultTarget(googleConnected ? 'drive' : 'local');
          setUploadOpen(true);
        }}
        onLockPortal={handleLock}
        onToggleMobileMenu={() => setMobileMenuOpen(true)}
      />

      <div className="flex-1 flex min-h-0">
        <FolderSidebar
          folders={folders}
          materials={materials}
          activeSection={activeSection}
          selectedFolderId={selectedFolderId}
          googleConnected={googleConnected}
          onSelectFolder={(folderId) => {
            setActiveSection('materials');
            setSelectedFolderId(folderId);
          }}
          onSelectKeySection={() => setActiveSection('keys')}
          onSelectDriveSection={() => setActiveSection('drive')}
          onCreateFolder={handleCreateFolder}
          onRenameFolder={handleRenameFolder}
          onRequestDeleteFolder={setPendingDeleteFolder}
          onOpenSyncModal={() => setSyncOpen(true)}
          onOpenSettingsModal={() => setSettingsOpen(true)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {activeSection === 'keys' ? (
          <KeyManagementWorkspace
            folders={folders}
            materials={materials}
            searchQuery={searchQuery}
            teacherMasterKey={settings.pin}
            studentAccessCodes={settings.studentAccessCodes}
            copiedKey={copiedKey}
            onCopyText={handleCopyText}
            onSaveFileKey={handleSaveFileKey}
            onUpdateStudentCodes={handleUpdateStudentCodes}
            onOpenSettingsModal={() => setSettingsOpen(true)}
          />
        ) : activeSection === 'drive' ? (
          <GoogleDriveWorkspace
            folders={folders}
            materials={materials}
            localStorageBytes={storageBytes}
            googleUser={googleUser}
            googleConnected={googleConnected}
            isSigningIn={isGoogleSigningIn}
            authError={googleAuthError}
            driveFolder={driveFolder}
            driveFiles={driveFiles}
            isLoadingDrive={isLoadingDrive}
            isBusy={isDriveBusy}
            busyMessage={driveBusyMessage}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onRefreshDrive={() => refreshDriveWorkspace()}
            onMigrateLocalToDrive={handleMigrateLocalToDrive}
            onBackupCatalogToDrive={handleBackupCatalogToDrive}
            onRestoreCatalogFromDrive={handleRestoreCatalogFromDrive}
            onDeleteDriveFile={handleDeleteDriveFileFromCloud}
            onOpenUploadToDrive={() => {
              setUploadDefaultTarget('drive');
              setUploadOpen(true);
            }}
          />
        ) : (
          <MaterialWorkspace
            folders={folders}
            allMaterialsCount={materials.length}
            filteredMaterials={filteredMaterials}
            storageBytes={storageBytes}
            selectedFolder={selectedFolder}
            formatFilter={formatFilter}
            onFormatFilterChange={setFormatFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            copiedKey={copiedKey}
            onCopyText={handleCopyText}
            onPreview={setPreviewMaterial}
            onEdit={setEditingMaterial}
            downloadsLocked={settings.lockDownloads}
            onDownload={handleDownloadMaterial}
            onRequestDelete={setPendingDeleteMaterial}
            onOpenUpload={() => {
              setUploadDefaultTarget(googleConnected ? 'drive' : 'local');
              setUploadOpen(true);
            }}
            searchQuery={searchQuery}
            onResetFilters={() => {
              setFormatFilter('all');
              setSearchQuery('');
            }}
          />
        )}
      </div>

      {/* Modals */}
      <UploadModal
        open={uploadOpen}
        folders={folders}
        existingMaterials={materials}
        defaultFolderId={selectedFolderId}
        googleConnected={googleConnected}
        defaultTargetStorage={uploadDefaultTarget}
        onGoogleSignIn={handleGoogleSignIn}
        onClose={() => setUploadOpen(false)}
        onSaveUploads={handleSaveUploads}
      />

      <PreviewModal
        material={previewMaterial}
        folder={
          previewMaterial
            ? folders.find((f) => f.id === previewMaterial.folderId) ?? null
            : null
        }
        googleConnected={googleConnected}
        onGoogleSignIn={handleGoogleSignIn}
        onDriveAuthExpired={handleDriveAuthExpired}
        onClose={() => setPreviewMaterial(null)}
        downloadsLocked={settings.lockDownloads}
        onDownload={handleDownloadMaterial}
        onGoToKeySection={() => setActiveSection('keys')}
      />

      <EditMaterialModal
        material={editingMaterial}
        folders={folders}
        existingMaterials={materials}
        onClose={() => setEditingMaterial(null)}
        onSave={handleEditMaterial}
        onGoToKeySection={() => setActiveSection('keys')}
      />

      <SyncBackupModal
        open={syncOpen}
        folders={folders}
        materials={materials}
        defaultBaseUrl={settings.defaultExportBaseUrl}
        onClose={() => setSyncOpen(false)}
        onRestoreBackup={handleRestoreBackup}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteMaterial)}
        title="Xác nhận xóa tài liệu"
        description={
          pendingDeleteMaterial
            ? pendingDeleteMaterial.sourceKind === 'drive'
              ? `Bạn có chắc muốn xóa tài liệu "${pendingDeleteMaterial.title}" (Mã ${pendingDeleteMaterial.id})? Tệp liên kết trên Google Drive cũng sẽ bị xóa vĩnh viễn nếu đang kết nối.`
              : `Bạn có chắc muốn xóa tài liệu "${pendingDeleteMaterial.title}" (Mã ${pendingDeleteMaterial.id})? Tệp gốc lưu trong IndexedDB sẽ bị xóa vĩnh viễn.`
            : ''
        }
        confirmLabel="Xóa tài liệu"
        onConfirm={handleConfirmDeleteMaterial}
        onCancel={() => setPendingDeleteMaterial(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteFolder)}
        title="Xác nhận xóa thư mục"
        description={
          pendingDeleteFolder
            ? affectedFolderFileCount > 0 && folders.length > 1
              ? `Thư mục "${pendingDeleteFolder.name}" hiện có ${affectedFolderFileCount} tài liệu. Khi xóa thư mục này, các tài liệu bên trong sẽ được chuyển an toàn sang thư mục khác.`
              : `Bạn có chắc muốn xóa thư mục "${pendingDeleteFolder.name}"?`
            : ''
        }
        confirmLabel="Xóa thư mục"
        onConfirm={handleConfirmDeleteFolder}
        onCancel={() => setPendingDeleteFolder(null)}
      />

      {/* Ephemeral Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#6B1D26] text-white text-xs font-semibold shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F28482] shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
