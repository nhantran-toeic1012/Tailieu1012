import React, { useEffect, useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  FolderItem,
  MaterialCategory,
  MaterialItem,
} from '../types/portal';
import { validateMaterialInput } from '../utils/portalLogic';

interface EditMaterialModalProps {
  material: MaterialItem | null;
  folders: FolderItem[];
  existingMaterials: MaterialItem[];
  onClose: () => void;
  onSave: (updated: MaterialItem) => void;
  onGoToKeySection: () => void;
}

export function EditMaterialModal({
  material,
  folders,
  existingMaterials,
  onClose,
  onSave,
  onGoToKeySection,
}: EditMaterialModalProps) {
  const [id, setId] = useState('');
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('student');
  const [notes, setNotes] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!material) return;
    setId(material.id);
    setTitle(material.title);
    setFolderId(material.folderId);
    setCategory(material.category);
    setNotes(material.notes);
    setExternalUrl(material.externalUrl ?? '');
    setErrors({});
  }, [material]);

  if (!material) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateMaterialInput(
      {
        id,
        title,
        folderId,
        sourceKind: material.sourceKind,
        externalUrl: material.sourceKind === 'link' ? externalUrl : undefined,
      },
      existingMaterials,
      material.uid,
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    onSave({
      ...material,
      id: id.trim(),
      title: title.trim(),
      folderId,
      category,
      notes: notes.trim(),
      externalUrl: material.sourceKind === 'link' ? externalUrl.trim() : material.externalUrl,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-material-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1A1A]/45 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-lg bg-white rounded-[20px] border border-[#F2C6C6] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#FCE4E4] border-b-[3px] border-[#6B1D26] flex items-center justify-between">
          <h2 id="edit-material-title" className="font-display text-base font-bold text-[#1A1A1A]">
            Chỉnh sửa thông tin tài liệu
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ chỉnh sửa"
            className="p-1.5 rounded-full text-[#6B1D26] hover:bg-white/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-4">
              <label htmlFor="edit-mat-id" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Mã bài tập (ID)
              </label>
              <input
                id="edit-mat-id"
                type="text"
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  if (errors.id) setErrors((prev) => ({ ...prev, id: '' }));
                }}
                className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-sm font-mono font-semibold text-[#C93B4B] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              />
              {errors.id && <p role="alert" className="mt-1 text-xs text-[#B81D24]">{errors.id}</p>}
            </div>

            <div className="sm:col-span-8">
              <label htmlFor="edit-mat-title" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Tiêu đề hiển thị
              </label>
              <input
                id="edit-mat-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                }}
                className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-xs text-[#B81D24]">{errors.title}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="edit-mat-folder" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Thư mục / Khóa học
              </label>
              <select
                id="edit-mat-folder"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full rounded-[14px] border border-[#F2C6C6] bg-white px-3.5 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="edit-mat-category" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Phân loại
              </label>
              <select
                id="edit-mat-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="w-full rounded-[14px] border border-[#F2C6C6] bg-white px-3.5 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              >
                {(Object.keys(CATEGORY_LABELS) as MaterialCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {material.sourceKind === 'link' && (
            <div>
              <label htmlFor="edit-mat-url" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
                Đường dẫn liên kết (URL)
              </label>
              <input
                id="edit-mat-url"
                type="url"
                value={externalUrl}
                onChange={(e) => {
                  setExternalUrl(e.target.value);
                  if (errors.externalUrl) setErrors((prev) => ({ ...prev, externalUrl: '' }));
                }}
                className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
              />
              {errors.externalUrl && (
                <p role="alert" className="mt-1 text-xs text-[#B81D24]">{errors.externalUrl}</p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="edit-mat-notes" className="block text-xs font-semibold text-[#1A1A1A] mb-1.5">
              Ghi chú nội bộ
            </label>
            <textarea
              id="edit-mat-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-[14px] border border-[#F2C6C6] px-3.5 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#C93B4B]"
            />
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#FFF7F7] border border-[#F2D2D2] flex items-center justify-between gap-3">
            <span className="text-xs text-[#6E3B41]">
              Mã Key tài liệu được quản lý riêng và chỉ đổi khi nhập <strong>Key Giáo viên</strong>.
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToKeySection();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#F28482] hover:bg-[#FCE4E4] text-[#6B1D26] font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#C93B4B]" aria-hidden="true" />
              <span>Mục Mã Key</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[#FCE4E4] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-[#FFF7F7] border border-[#F2C6C6] text-[#6E3B41] font-semibold text-xs cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-[#C93B4B] hover:bg-[#B32E3D] text-white font-display font-semibold text-xs cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
