import React, { useState } from 'react';
import {
  Check,
  Cloud,
  DatabaseBackup,
  Folder,
  FolderOpen,
  FolderPlus,
  KeyRound,
  Layers,
  Pencil,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { FolderItem, MaterialItem } from '../types/portal';
import { derivePrefixFromFolderName } from '../utils/portalLogic';

interface FolderSidebarProps {
  folders: FolderItem[];
  materials: MaterialItem[];
  activeSection: 'materials' | 'keys' | 'drive';
  selectedFolderId: string;
  googleConnected: boolean;
  onSelectFolder: (folderId: string) => void;
  onSelectKeySection: () => void;
  onSelectDriveSection: () => void;
  onCreateFolder: (name: string, prefix: string) => void;
  onRenameFolder: (folderId: string, newName: string, newPrefix: string) => void;
  onRequestDeleteFolder: (folder: FolderItem) => void;
  onOpenSyncModal: () => void;
  onOpenSettingsModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function FolderSidebar({
  folders,
  materials,
  activeSection,
  selectedFolderId,
  googleConnected,
  onSelectFolder,
  onSelectKeySection,
  onSelectDriveSection,
  onCreateFolder,
  onRenameFolder,
  onRequestDeleteFolder,
  onOpenSyncModal,
  onOpenSettingsModal,
  mobileOpen,
  onCloseMobile,
}: FolderSidebarProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrefix, setNewPrefix] = useState('');
  const [createError, setCreateError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrefix, setEditPrefix] = useState('');

  const countByFolder = (folderId: string) =>
    materials.filter((m) => m.folderId === folderId).length;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError('Nhập tên thư mục.');
      return;
    }
    const prefix = (newPrefix.trim() || derivePrefixFromFolderName(trimmed))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    onCreateFolder(trimmed, prefix || 'TL');
    setNewName('');
    setNewPrefix('');
    setCreateError('');
    setIsCreating(false);
  };

  const startEditing = (folder: FolderItem) => {
    setEditingId(folder.id);
    setEditName(folder.name);
    setEditPrefix(folder.prefix);
  };

  const handleRenameSubmit = (e: React.FormEvent, folderId: string) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) return;
    const prefix = (editPrefix.trim() || derivePrefixFromFolderName(trimmed))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    onRenameFolder(folderId, trimmed, prefix || 'TL');
    setEditingId(null);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFF7F7] border-r border-[#F2D2D2]">
      <div className="p-4 flex items-center justify-between border-b border-[#FCE4E4]">
        <h2 className="font-display text-sm font-bold text-[#6B1D26]">
          Khóa học & Chuyên đề
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsCreating((v) => !v);
              setCreateError('');
            }}
            aria-label="Tạo thư mục mới"
            title="Tạo thư mục mới"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#C93B4B] bg-white border border-[#F28482] hover:bg-[#FCE4E4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mới</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Đóng thanh thư mục"
            className="lg:hidden p-1.5 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Create Folder Form */}
      {isCreating && (
        <form
          onSubmit={handleCreateSubmit}
          className="mx-3 mt-3 p-3 rounded-[16px] bg-white border border-[#F28482] space-y-2.5"
        >
          <div>
            <label htmlFor="new-folder-name" className="block text-xs font-semibold text-[#6E3B41] mb-1">
              Tên thư mục mới
            </label>
            <input
              id="new-folder-name"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (createError) setCreateError('');
              }}
              placeholder="vd: Luyện đề ETS 2026"
              autoFocus
              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
            />
          </div>
          <div>
            <label htmlFor="new-folder-prefix" className="block text-xs font-semibold text-[#6E3B41] mb-1">
              Tiền tố Mã ID (tùy chọn)
            </label>
            <input
              id="new-folder-prefix"
              type="text"
              maxLength={4}
              value={newPrefix}
              onChange={(e) => setNewPrefix(e.target.value.toUpperCase())}
              placeholder={newName ? derivePrefixFromFolderName(newName) : 'vd: ETS'}
              className="w-full rounded-xl border border-[#F2C6C6] px-3 py-1.5 text-xs font-mono uppercase text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
            />
          </div>
          {createError && <p className="text-xs text-[#B81D24] font-medium">{createError}</p>}
          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setCreateError('');
              }}
              className="px-3 py-1 rounded-full text-xs font-medium text-[#6E3B41] hover:bg-[#FFF7F7] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#C93B4B] text-white hover:bg-[#B32E3D] cursor-pointer"
            >
              Tạo thư mục
            </button>
          </div>
        </form>
      )}

      {/* Folder Tree & Dedicated Key Management Section */}
      <nav aria-label="Danh sách thư mục tài liệu" className="flex-1 overflow-y-auto p-3 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectFolder('all');
            onCloseMobile();
          }}
          aria-current={activeSection === 'materials' && selectedFolderId === 'all' ? 'page' : undefined}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            activeSection === 'materials' && selectedFolderId === 'all'
              ? 'bg-[#C93B4B] text-white'
              : 'text-[#1A1A1A] hover:bg-[#FCE4E4]/70'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Tất cả tài liệu</span>
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              activeSection === 'materials' && selectedFolderId === 'all'
                ? 'text-white/90'
                : 'text-[#6E3B41]'
            }`}
          >
            {materials.length}
          </span>
        </button>

        {/* Dedicated Key Management Section */}
        <button
          type="button"
          onClick={() => {
            onSelectKeySection();
            onCloseMobile();
          }}
          aria-current={activeSection === 'keys' ? 'page' : undefined}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            activeSection === 'keys'
              ? 'bg-[#C93B4B] text-white'
              : 'text-[#6B1D26] bg-white/80 border border-[#F2C6C6] hover:bg-[#FCE4E4]/80'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <KeyRound
              className={`w-4 h-4 shrink-0 ${activeSection === 'keys' ? 'text-white' : 'text-[#C93B4B]'}`}
              aria-hidden="true"
            />
            <span className="truncate">Quản lý mã Key</span>
          </span>
          <span
            className={`text-xs font-mono tabular-nums ${
              activeSection === 'keys' ? 'text-white/90' : 'text-[#6E3B41]'
            }`}
          >
            {materials.filter((m) => Boolean(m.accessKey?.trim())).length}
          </span>
        </button>

        {/* Dedicated Google Drive Cloud Section */}
        <button
          type="button"
          onClick={() => {
            onSelectDriveSection();
            onCloseMobile();
          }}
          aria-current={activeSection === 'drive' ? 'page' : undefined}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            activeSection === 'drive'
              ? 'bg-[#C93B4B] text-white'
              : 'text-[#6B1D26] bg-white/80 border border-[#F2C6C6] hover:bg-[#FCE4E4]/80'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Cloud
              className={`w-4 h-4 shrink-0 ${activeSection === 'drive' ? 'text-white' : 'text-[#C93B4B]'}`}
              aria-hidden="true"
            />
            <span className="truncate">Google Drive</span>
          </span>
          <span
            className={`text-[11px] font-semibold shrink-0 ${
              activeSection === 'drive'
                ? 'text-white/90'
                : googleConnected
                  ? 'text-[#15803D]'
                  : 'text-[#6E3B41]'
            }`}
          >
            {googleConnected
              ? `${materials.filter((m) => m.sourceKind === 'drive').length}`
              : 'Kết nối'}
          </span>
        </button>

        <div className="pt-3 pb-1 px-3 text-xs font-semibold text-[#6E3B41]">
          Thư mục chuyên đề ({folders.length})
        </div>

        {folders.map((folder) => {
          const isSelected = activeSection === 'materials' && selectedFolderId === folder.id;
          const fileCount = countByFolder(folder.id);

          if (editingId === folder.id) {
            return (
              <form
                key={folder.id}
                onSubmit={(e) => handleRenameSubmit(e, folder.id)}
                className="p-2.5 rounded-[16px] bg-white border border-[#F28482] space-y-2"
              >
                <input
                  type="text"
                  aria-label="Tên thư mục mới"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                  className="w-full rounded-lg border border-[#F2C6C6] px-2.5 py-1 text-xs font-medium text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
                />
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    aria-label="Tiền tố ID thư mục"
                    maxLength={4}
                    value={editPrefix}
                    onChange={(e) => setEditPrefix(e.target.value.toUpperCase())}
                    className="w-16 rounded-lg border border-[#F2C6C6] px-2 py-1 text-xs font-mono uppercase text-[#1A1A1A]"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Hủy đổi tên"
                      className="p-1.5 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="submit"
                      aria-label="Lưu tên thư mục"
                      className="p-1.5 rounded-full bg-[#C93B4B] text-white hover:bg-[#B32E3D] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </form>
            );
          }

          return (
            <div
              key={folder.id}
              className={`group flex items-center gap-1 rounded-full pr-1.5 transition-colors ${
                isSelected ? 'bg-[#C93B4B] text-white' : 'hover:bg-[#FCE4E4]/70 text-[#1A1A1A]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectFolder(folder.id);
                  onCloseMobile();
                }}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 pl-3.5 pr-1.5 py-2.5 text-sm font-medium text-left cursor-pointer focus:outline-none"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {isSelected ? (
                    <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Folder className="w-4 h-4 shrink-0 text-[#C93B4B]" aria-hidden="true" />
                  )}
                  <span className="truncate">{folder.name}</span>
                </span>
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isSelected ? 'text-white/90' : 'text-[#6E3B41]'
                  }`}
                >
                  {fileCount}
                </span>
              </button>

              <div
                className={`items-center shrink-0 ${
                  isSelected
                    ? 'flex'
                    : 'hidden group-hover:flex group-focus-within:flex'
                }`}
              >
                <button
                  type="button"
                  onClick={() => startEditing(folder)}
                  aria-label={`Đổi tên thư mục ${folder.name}`}
                  title="Đổi tên thư mục"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white/85 hover:bg-white/20 hover:text-white'
                      : 'text-[#6E3B41] hover:bg-white hover:text-[#C93B4B]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeleteFolder(folder)}
                  aria-label={`Xóa thư mục ${folder.name}`}
                  title="Xóa thư mục"
                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white/85 hover:bg-white/20 hover:text-white'
                      : 'text-[#6E3B41] hover:bg-white hover:text-[#B81D24]'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Sync & Security Utilities */}
      <div className="p-3 border-t border-[#FCE4E4] space-y-2 bg-white/70">
        <button
          type="button"
          onClick={() => {
            onOpenSyncModal();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4]/60 text-[#6B1D26] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <DatabaseBackup className="w-4 h-4 text-[#C93B4B] shrink-0" aria-hidden="true" />
          <span>Đồng bộ & Sao lưu</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettingsModal();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4]/50 font-medium text-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shield className="w-4 h-4 text-[#C93B4B] shrink-0" aria-hidden="true" />
          <span>Cài đặt bảo mật</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed 260px Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-[calc(100vh-71px)] sticky top-[71px]">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1A1A1A]/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
