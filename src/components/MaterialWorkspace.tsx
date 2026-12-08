import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  LayoutGrid,
  Link2,
  Lock,
  Pencil,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FolderItem,
  FORMAT_LABELS,
  MaterialFormat,
  MaterialItem,
  SortOption,
  ViewMode,
} from '../types/portal';
import { detectExternalPlatform, formatBytes, formatDateVi } from '../utils/portalLogic';
import { FormatIcon, getExtensionLabel, getFormatAccentClasses } from './FormatIcon';

interface MaterialWorkspaceProps {
  folders: FolderItem[];
  allMaterialsCount: number;
  filteredMaterials: MaterialItem[];
  storageBytes: number;
  selectedFolder: FolderItem | null;
  formatFilter: MaterialFormat | 'all';
  onFormatFilterChange: (format: MaterialFormat | 'all') => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  copiedKey: string | null;
  onCopyText: (key: string, text: string, label: string) => void;
  onPreview: (material: MaterialItem) => void;
  onEdit: (material: MaterialItem) => void;
  downloadsLocked: boolean;
  onDownload: (material: MaterialItem) => void;
  onRequestDelete: (material: MaterialItem) => void;
  onOpenUpload: () => void;
  searchQuery: string;
  onResetFilters: () => void;
}

const FORMAT_FILTER_OPTIONS: (MaterialFormat | 'all')[] = [
  'all',
  'html',
  'pdf',
  'audio',
  'video',
  'document',
  'link',
];

export function MaterialWorkspace({
  folders,
  allMaterialsCount,
  filteredMaterials,
  storageBytes,
  selectedFolder,
  formatFilter,
  onFormatFilterChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  copiedKey,
  onCopyText,
  onPreview,
  onEdit,
  downloadsLocked,
  onDownload,
  onRequestDelete,
  onOpenUpload,
  searchQuery,
  onResetFilters,
}: MaterialWorkspaceProps) {
  const folderNameMap = new Map(folders.map((f) => [f.id, f.name]));

  const hasActiveFilter = formatFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <main className="flex-1 min-w-0 bg-white px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Title & Folder Context */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A1A1A] tracking-tight">
            {selectedFolder ? selectedFolder.name : 'Tất cả tài liệu giảng dạy'}
          </h1>
          <p className="text-sm text-[#6E3B41] mt-1">
            {selectedFolder
              ? `Tiền tố mã tự động: ${selectedFolder.prefix}_XX · Hiển thị ${filteredMaterials.length} tài liệu`
              : `Quản lý tập trung toàn bộ học liệu TOEIC 1012 · Hiển thị ${filteredMaterials.length} trên ${allMaterialsCount} tài liệu`}
          </p>
        </div>
      </div>

      {/* Quick Stats Bar (3 Clean Cards) */}
      <section aria-label="Thống kê nhanh" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          data-testid="stat-total-materials"
          className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4"
        >
          <p className="text-xs font-semibold text-[#6E3B41]">Tổng số tài liệu</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold text-[#1A1A1A] tabular-nums">
            {allMaterialsCount}
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">Đã lưu trong thư viện nội bộ</p>
        </div>

        <div
          data-testid="stat-storage-used"
          className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4"
        >
          <p className="text-xs font-semibold text-[#6E3B41]">Dung lượng IndexedDB đã dùng</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold text-[#C93B4B] tabular-nums">
            {formatBytes(storageBytes)}
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">
            Tệp nặng có thể lưu trên Google Drive
          </p>
        </div>

        <div
          data-testid="stat-total-folders"
          className="rounded-[20px] bg-[#FFF7F7] border border-[#F2D2D2] px-5 py-4"
        >
          <p className="text-xs font-semibold text-[#6E3B41]">Số thư mục chuyên đề</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold text-[#1A1A1A] tabular-nums">
            {folders.length}
          </p>
          <p className="mt-1 text-xs text-[#6E3B41]">Phân loại theo Khóa học & Part</p>
        </div>
      </section>

      {/* Format Filters + Sort + Grid/Table View Switcher */}
      <section
        aria-label="Bộ lọc và chế độ hiển thị"
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-[#FCE4E4]"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo định dạng">
          {FORMAT_FILTER_OPTIONS.map((fmt) => {
            const active = formatFilter === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => onFormatFilterChange(fmt)}
                aria-pressed={active}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C93B4B] text-white'
                    : 'bg-[#FFF7F7] text-[#6E3B41] border border-[#F2C6C6] hover:border-[#F28482] hover:text-[#1A1A1A]'
                }`}
              >
                {FORMAT_LABELS[fmt]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5 w-full xl:w-auto shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <label htmlFor="sort-materials-select" className="text-xs font-semibold text-[#6E3B41] whitespace-nowrap">
              Sắp xếp:
            </label>
            <select
              id="sort-materials-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="rounded-full bg-[#FFF7F7] border border-[#F2C6C6] px-3 py-1.5 text-xs font-medium text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B] cursor-pointer max-w-[155px] sm:max-w-none"
            >
              <option value="newest">Mới nhất</option>
              <option value="id_asc">Theo Mã ID (A–Z)</option>
              <option value="title_asc">Theo Tiêu đề (A–Z)</option>
              <option value="size_desc">Dung lượng giảm dần</option>
            </select>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] shrink-0"
            role="group"
            aria-label="Chuyển đổi giao diện hiển thị"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Hiển thị dạng Lưới Card"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#C93B4B] text-white'
                  : 'text-[#6E3B41] hover:text-[#1A1A1A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lưới</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              aria-label="Hiển thị dạng Bảng Table"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#C93B4B] text-white'
                  : 'text-[#6E3B41] hover:text-[#1A1A1A]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bảng</span>
            </button>
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredMaterials.length === 0 ? (
        <section className="rounded-[20px] border-2 border-dashed border-[#F28482] bg-[#FFF7F7] py-14 px-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCE4E4] text-[#C93B4B] flex items-center justify-center mb-4">
            <FolderOpen className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#1A1A1A]">
            {hasActiveFilter ? 'Không tìm thấy tài liệu phù hợp' : 'Thư mục này chưa có tài liệu'}
          </h2>
          <p className="text-sm text-[#6E3B41] mt-1.5 max-w-md mx-auto">
            {hasActiveFilter
              ? 'Thử xóa từ khóa tìm kiếm hoặc chuyển bộ lọc định dạng về Tất cả.'
              : 'Kéo thả tệp HTML, PDF, Audio, Video hoặc dán đường link bài tập để bắt đầu xây dựng kho học liệu.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-5 py-2.5 rounded-full bg-white border border-[#F28482] text-[#6B1D26] font-semibold text-sm hover:bg-[#FCE4E4] transition-colors cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tải tài liệu lên</span>
            </button>
          </div>
        </section>
      ) : viewMode === 'grid' ? (
        /* Grid Card View */
        <section
          aria-label="Danh sách tài liệu dạng lưới"
          data-testid="materials-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          {filteredMaterials.map((item) => {
            const folderName = folderNameMap.get(item.folderId) ?? 'Chưa phân loại';
            const idCopied = copiedKey === `id-${item.uid}`;
            const linkCopied = copiedKey === `link-${item.uid}`;

            return (
              <article
                key={item.uid}
                className="rounded-[20px] bg-white border border-[#F2D2D2] shadow-soft-red hover:shadow-card-hover hover:border-[#F28482] transition-all p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  {/* Top Row: Format Icon + ID Code & Extension */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${getFormatAccentClasses(
                          item.format,
                        )}`}
                      >
                        <FormatIcon format={item.format} extension={item.extension} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#C93B4B]">{item.id}</span>
                          <span aria-hidden="true" className="text-[#F28482]">·</span>
                          <span className="font-mono font-semibold text-[#6E3B41]">
                            {getExtensionLabel(item.extension)}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E3B41] truncate mt-0.5">{folderName}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onCopyText(`id-${item.uid}`, item.id, `Đã sao chép mã ${item.id}`)}
                      aria-label={`Sao chép mã ID ${item.id}`}
                      title="Sao chép mã ID"
                      className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] hover:text-[#C93B4B] transition-colors shrink-0 cursor-pointer"
                    >
                      {idCopied ? (
                        <Check className="w-4 h-4 text-[#15803D]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Material Title */}
                  <h2 className="mt-3.5 font-display text-base font-bold text-[#1A1A1A] leading-snug line-clamp-2">
                    {item.title}
                  </h2>

                  {/* Quiet Unboxed Metadata Line */}
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E3B41]">
                    <span className="font-medium text-[#6B1D26]">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#C93B4B]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>Khóa Key</span>
                    </span>
                    {item.sourceKind === 'drive' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                          <Cloud className="w-3 h-3" aria-hidden="true" />
                          <span>Drive</span>
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {item.sourceKind === 'link'
                        ? detectExternalPlatform(item.externalUrl ?? '')
                        : formatBytes(item.fileSize)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDateVi(item.createdAt)}</span>
                  </div>

                  {item.notes && (
                    <p className="mt-2.5 text-xs text-[#6E3B41] line-clamp-2 leading-relaxed">
                      {item.notes}
                    </p>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-3.5 border-t border-[#FCE4E4] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onPreview(item)}
                    aria-label={`Xem trước ${item.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FCE4E4] hover:bg-[#C93B4B] text-[#6B1D26] hover:text-white font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Xem trước</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {item.sourceKind === 'link' && item.externalUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          onCopyText(
                            `link-${item.uid}`,
                            item.externalUrl ?? '',
                            `Đã sao chép đường link ${item.id}`,
                          )
                        }
                        aria-label={`Sao chép liên kết ${item.id}`}
                        title="Sao chép đường link"
                        className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] hover:text-[#C93B4B] transition-colors cursor-pointer"
                      >
                        {linkCopied ? (
                          <Check className="w-4 h-4 text-[#15803D]" />
                        ) : (
                          <Link2 className="w-4 h-4" />
                        )}
                      </button>
                    ) : downloadsLocked ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        aria-label={`Đã khóa tải xuống ${item.id}`}
                        title="Chức năng tải tài liệu xuống đã bị khóa"
                        className="p-2 rounded-full text-[#6E3B41]/45 cursor-not-allowed"
                      >
                        <span className="relative inline-flex items-center justify-center">
                          <Download className="w-4 h-4 opacity-50" />
                          <Lock className="w-2.5 h-2.5 absolute -bottom-0.5 -right-0.5 text-[#B81D24]" />
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => (item.accessKey ? onPreview(item) : onDownload(item))}
                        aria-label={`Tải về ${item.id}`}
                        title={
                          item.accessKey
                            ? 'Nhập Key mở khóa để tải file gốc'
                            : 'Tải file gốc về máy'
                        }
                        className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] hover:text-[#C93B4B] transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={`Sửa ${item.id}`}
                      title="Sửa thông tin tài liệu"
                      className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FFF7F7] hover:text-[#C93B4B] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onRequestDelete(item)}
                      aria-label={`Xóa ${item.id}`}
                      title="Xóa tài liệu"
                      className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FEE2E2] hover:text-[#B81D24] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        /* Table View */
        <section
          aria-label="Danh sách tài liệu dạng bảng"
          data-testid="materials-table"
          className="rounded-[20px] border border-[#F2D2D2] bg-white shadow-soft-red overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF7F7] border-b border-[#FCE4E4] text-xs font-bold text-[#6B1D26]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Mã ID</th>
                  <th className="py-3.5 px-4">Tên tài liệu</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Thư mục</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Định dạng</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Phân loại</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Dung lượng</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FCE4E4] text-sm">
                {filteredMaterials.map((item) => {
                  const folderName = folderNameMap.get(item.folderId) ?? 'Chưa phân loại';
                  const idCopied = copiedKey === `id-${item.uid}`;

                  return (
                    <tr
                      key={item.uid}
                      className="hover:bg-[#FFF7F7]/75 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onCopyText(`id-${item.uid}`, item.id, `Đã sao chép mã ${item.id}`)
                          }
                          title="Nhấn để sao chép Mã ID"
                          className="inline-flex items-center gap-1.5 font-mono font-bold text-xs text-[#C93B4B] hover:underline cursor-pointer"
                        >
                          <span>{item.id}</span>
                          {idCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#15803D]" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60" />
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-[#1A1A1A] truncate">{item.title}</div>
                        {item.notes && (
                          <div className="text-xs text-[#6E3B41] truncate mt-0.5">{item.notes}</div>
                        )}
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

                      <td className="py-3.5 px-4 text-xs font-medium text-[#6B1D26] whitespace-nowrap">
                        {CATEGORY_LABELS[item.category]}
                      </td>

                      <td className="py-3.5 px-4 text-right text-xs font-mono tabular-nums text-[#6E3B41] whitespace-nowrap">
                        {item.sourceKind === 'link'
                          ? 'Link'
                          : item.sourceKind === 'drive'
                            ? `Drive · ${formatBytes(item.fileSize)}`
                            : formatBytes(item.fileSize)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPreview(item)}
                            aria-label={`Xem trước ${item.id}`}
                            title="Xem trước trực tiếp"
                            className="p-2 rounded-full text-[#C93B4B] hover:bg-[#FCE4E4] transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {item.sourceKind === 'link' && item.externalUrl ? (
                            item.accessKey ? (
                              <button
                                type="button"
                                onClick={() => onPreview(item)}
                                aria-label={`Mở liên kết ${item.id}`}
                                title="Nhập Key mở khóa để xem liên kết"
                                className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] hover:text-[#C93B4B] transition-colors cursor-pointer"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                            ) : (
                              <a
                                href={item.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Mở liên kết ${item.id}`}
                                title="Mở liên kết ngoài"
                                className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] hover:text-[#C93B4B] transition-colors"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )
                          ) : downloadsLocked ? (
                            <button
                              type="button"
                              disabled
                              aria-disabled="true"
                              aria-label={`Đã khóa tải xuống ${item.id}`}
                              title="Chức năng tải tài liệu xuống đã bị khóa"
                              className="p-2 rounded-full text-[#6E3B41]/45 cursor-not-allowed"
                            >
                              <span className="relative inline-flex items-center justify-center">
                                <Download className="w-4 h-4 opacity-50" />
                                <Lock className="w-2.5 h-2.5 absolute -bottom-0.5 -right-0.5 text-[#B81D24]" />
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => (item.accessKey ? onPreview(item) : onDownload(item))}
                              aria-label={`Tải về ${item.id}`}
                              title={
                                item.accessKey
                                  ? 'Nhập Key mở khóa để tải file gốc'
                                  : 'Tải file gốc'
                              }
                              className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] hover:text-[#C93B4B] transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Sửa ${item.id}`}
                            title="Sửa tài liệu"
                            className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FCE4E4] hover:text-[#C93B4B] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onRequestDelete(item)}
                            aria-label={`Xóa ${item.id}`}
                            title="Xóa tài liệu"
                            className="p-2 rounded-full text-[#6E3B41] hover:bg-[#FEE2E2] hover:text-[#B81D24] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
