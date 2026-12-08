import {
  CATEGORY_LABELS,
  FolderItem,
  MaterialCategory,
  MaterialExtension,
  MaterialFormat,
  MaterialItem,
  PortalBackupPayload,
  SortOption,
  SyncExportItem,
} from '../types/portal';

export const ACCEPTED_FILE_EXTENSIONS = [
  '.html',
  '.htm',
  '.pdf',
  '.docx',
  '.xlsx',
  '.tex',
  '.mp3',
  '.wav',
  '.m4a',
  '.mp4',
] as const;

export interface DetectedFileInfo {
  supported: boolean;
  format: MaterialFormat;
  extension: MaterialExtension;
  mimeType: string;
}

export function detectFileFormat(fileName: string, mimeType = ''): DetectedFileInfo {
  const lower = fileName.trim().toLowerCase();
  const dotIdx = lower.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lower.slice(dotIdx + 1) : '';

  switch (ext) {
    case 'html':
    case 'htm':
      return {
        supported: true,
        format: 'html',
        extension: 'html',
        mimeType: mimeType || 'text/html',
      };
    case 'pdf':
      return {
        supported: true,
        format: 'pdf',
        extension: 'pdf',
        mimeType: mimeType || 'application/pdf',
      };
    case 'docx':
      return {
        supported: true,
        format: 'document',
        extension: 'docx',
        mimeType:
          mimeType ||
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      };
    case 'xlsx':
      return {
        supported: true,
        format: 'document',
        extension: 'xlsx',
        mimeType:
          mimeType ||
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    case 'tex':
      return {
        supported: true,
        format: 'document',
        extension: 'tex',
        mimeType: mimeType || 'application/x-tex',
      };
    case 'mp3':
      return {
        supported: true,
        format: 'audio',
        extension: 'mp3',
        mimeType: mimeType || 'audio/mpeg',
      };
    case 'wav':
      return {
        supported: true,
        format: 'audio',
        extension: 'wav',
        mimeType: mimeType || 'audio/wav',
      };
    case 'm4a':
      return {
        supported: true,
        format: 'audio',
        extension: 'm4a',
        mimeType: mimeType || 'audio/mp4',
      };
    case 'mp4':
      return {
        supported: true,
        format: 'video',
        extension: 'mp4',
        mimeType: mimeType || 'video/mp4',
      };
    default:
      return {
        supported: false,
        format: 'document',
        extension: 'docx',
        mimeType: mimeType || 'application/octet-stream',
      };
  }
}

export function parseTitleFromFilename(fileName: string): string {
  const trimmed = fileName.trim();
  if (!trimmed) return '';
  const withoutExt = trimmed.replace(/\.[^/.]+$/, '');
  const normalized = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized || trimmed;
}

export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function derivePrefixFromFolderName(name: string): string {
  const clean = normalizeVietnamese(name)
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
  if (!clean) return 'TL';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase().padEnd(2, 'X');
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  const safePrefix = (prefix || 'TL')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'TL';

  const normalizedSet = new Set(existingIds.map((id) => id.trim().toUpperCase()));
  const regex = new RegExp(`^${safePrefix}_(\\d+)$`, 'i');

  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.trim().match(regex);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  let candidateNum = maxNum + 1;
  let candidate = `${safePrefix}_${String(candidateNum).padStart(2, '0')}`;
  while (normalizedSet.has(candidate.toUpperCase())) {
    candidateNum += 1;
    candidate = `${safePrefix}_${String(candidateNum).padStart(2, '0')}`;
  }
  return candidate;
}

export function assignBatchIds(
  count: number,
  prefix: string,
  existingIds: string[],
): string[] {
  const result: string[] = [];
  const running = [...existingIds];
  for (let i = 0; i < count; i += 1) {
    const nextId = generateNextId(prefix, running);
    result.push(nextId);
    running.push(nextId);
  }
  return result;
}

export function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function detectExternalPlatform(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('github.io') || lower.includes('github.com')) {
    return 'GitHub Pages';
  }
  if (lower.includes('drive.google.com') || lower.includes('docs.google.com')) {
    return 'Google Drive';
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'YouTube';
  }
  if (lower.includes('quizlet.com')) {
    return 'Quizlet';
  }
  return 'Liên kết ngoài';
}

export function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (parsed.pathname.startsWith('/embed/')) {
        return url;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  const decimals = unitIdx === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[unitIdx]}`;
}

export function formatDateVi(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export interface FilterMaterialsOptions {
  folderId: string;
  format: MaterialFormat | 'all';
  category?: MaterialCategory | 'all';
  searchQuery: string;
  sortBy: SortOption;
}

export function filterAndSortMaterials(
  materials: MaterialItem[],
  options: FilterMaterialsOptions,
): MaterialItem[] {
  const query = normalizeVietnamese(options.searchQuery.trim());

  const filtered = materials.filter((item) => {
    if (options.folderId !== 'all' && item.folderId !== options.folderId) {
      return false;
    }
    if (options.format !== 'all' && item.format !== options.format) {
      return false;
    }
    if (options.category && options.category !== 'all' && item.category !== options.category) {
      return false;
    }
    if (query) {
      const haystack = normalizeVietnamese(
        `${item.id} ${item.title} ${item.fileName ?? ''} ${item.notes} ${item.externalUrl ?? ''}`,
      );
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sortBy) {
    case 'id_asc':
      sorted.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      break;
    case 'title_asc':
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      break;
    case 'size_desc':
      sorted.sort((a, b) => b.fileSize - a.fileSize);
      break;
    case 'newest':
    default:
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      break;
  }

  return sorted;
}

export interface MaterialValidationInput {
  id: string;
  title: string;
  folderId: string;
  sourceKind: 'blob' | 'link' | 'drive';
  externalUrl?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateMaterialInput(
  input: MaterialValidationInput,
  existingMaterials: Pick<MaterialItem, 'uid' | 'id'>[],
  editingUid?: string,
): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedId = input.id.trim();
  const trimmedTitle = input.title.trim();

  if (!trimmedId) {
    errors.id = 'Vui lòng nhập Mã bài tập (ID).';
  } else if (!/^[A-Za-z0-9_-]{2,24}$/.test(trimmedId)) {
    errors.id = 'Mã ID chỉ gồm chữ cái, số, dấu gạch dưới (_) hoặc gạch ngang (-).';
  } else {
    const duplicate = existingMaterials.some(
      (item) =>
        item.uid !== editingUid &&
        item.id.trim().toUpperCase() === trimmedId.toUpperCase(),
    );
    if (duplicate) {
      errors.id = `Mã ID "${trimmedId}" đã tồn tại trong thư viện.`;
    }
  }

  if (!trimmedTitle) {
    errors.title = 'Vui lòng nhập tiêu đề tài liệu.';
  }

  if (!input.folderId.trim()) {
    errors.folderId = 'Vui lòng chọn thư mục lưu trữ.';
  }

  if (input.sourceKind === 'link') {
    if (!input.externalUrl || !isValidHttpUrl(input.externalUrl)) {
      errors.externalUrl = 'Vui lòng nhập đường dẫn hợp lệ (bắt đầu bằng http:// hoặc https://).';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface GenerateExportOptions {
  format: 'json' | 'js';
  baseUrl: string;
  studentOnly: boolean;
}

export function buildSyncExportItems(
  materials: MaterialItem[],
  folders: FolderItem[],
  options: Pick<GenerateExportOptions, 'baseUrl' | 'studentOnly'>,
): SyncExportItem[] {
  const folderMap = new Map(folders.map((f) => [f.id, f.name]));
  const cleanBase = options.baseUrl.trim().replace(/\/+$/, '');

  return materials
    .filter((m) => (options.studentOnly ? m.category === 'student' : true))
    .map((m) => {
      const folderName = folderMap.get(m.folderId) ?? 'Chưa phân loại';
      let resolvedUrl = m.externalUrl?.trim() ?? '';
      if (m.sourceKind === 'blob') {
        const safeFileName = encodeURIComponent(m.fileName || `${m.id}.${m.extension}`);
        resolvedUrl = cleanBase ? `${cleanBase}/${safeFileName}` : `./materials/${safeFileName}`;
      } else if (m.sourceKind === 'drive') {
        resolvedUrl =
          m.driveWebViewLink?.trim() ||
          (m.driveFileId
            ? `https://drive.google.com/file/d/${encodeURIComponent(m.driveFileId)}/view`
            : '');
      }
      return {
        folder: folderName,
        id: m.id,
        title: m.title,
        type: m.extension,
        url: resolvedUrl,
        category: CATEGORY_LABELS[m.category],
        locked: Boolean(m.accessKey && m.accessKey.trim().length > 0),
      };
    });
}

export interface StorageBreakdown {
  localCount: number;
  localBytes: number;
  driveCount: number;
  driveBytes: number;
  linkCount: number;
}

export function countMaterialsByStorage(materials: MaterialItem[]): StorageBreakdown {
  let localCount = 0;
  let localBytes = 0;
  let driveCount = 0;
  let driveBytes = 0;
  let linkCount = 0;

  for (const m of materials) {
    if (m.sourceKind === 'drive') {
      driveCount += 1;
      driveBytes += m.fileSize || 0;
    } else if (m.sourceKind === 'link') {
      linkCount += 1;
    } else {
      localCount += 1;
      localBytes += m.fileSize || 0;
    }
  }

  return { localCount, localBytes, driveCount, driveBytes, linkCount };
}

export function defaultAccessKeyForMaterial(materialId: string): string {
  const clean = materialId.toUpperCase().replace(/[^A-Z0-9]/g, '') || 'FILE';
  return `${clean}-2026`;
}

export function generateRandomFileKey(materialId: string): string {
  const clean = materialId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'DOC';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${clean}-${suffix}`;
}

export function verifyTeacherMasterKey(
  inputKey: string,
  expectedTeacherKey: string,
): boolean {
  return inputKey.trim().length > 0 && inputKey.trim() === expectedTeacherKey.trim();
}

export function verifyFileAccessKey(
  inputKey: string,
  fileAccessKey?: string,
): boolean {
  const expected = fileAccessKey?.trim() ?? '';
  if (!expected) return true;
  return inputKey.trim() === expected;
}

export interface FileKeyChangeInput {
  teacherKeyInput: string;
  expectedTeacherKey: string;
  newFileKey: string;
}

export function generateRandomStudentCode(prefix = 'HV'): string {
  const cleanPrefix =
    prefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6) || 'HV';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${cleanPrefix}-${suffix}`;
}

export function generateBatchStudentCodes(
  count: number,
  existingCodes: string[] = [],
  prefix = 'HV',
): string[] {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count) || 1));
  const used = new Set(existingCodes.map((c) => c.trim()));
  const created: string[] = [];
  let guard = 0;
  while (created.length < safeCount && guard < safeCount * 20) {
    guard += 1;
    const candidate = generateRandomStudentCode(prefix);
    if (!used.has(candidate)) {
      used.add(candidate);
      created.push(candidate);
    }
  }
  return created;
}

export function parseBatchStudentCodesInput(raw: string): string[] {
  const tokens = raw
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

export function verifyStudentAccessCode(
  inputCode: string,
  expectedStudentCodes: string[] | string,
): boolean {
  const trimmed = inputCode.trim();
  if (!trimmed) return false;
  const list = Array.isArray(expectedStudentCodes)
    ? expectedStudentCodes
    : [expectedStudentCodes];
  return list.some((code) => {
    const expected = code.trim();
    return expected.length > 0 && trimmed === expected;
  });
}

export interface StudentCodeChangeInput {
  teacherCodeInput: string;
  expectedTeacherCode: string;
  newStudentCode: string;
}

export function validateStudentCodeChange(input: StudentCodeChangeInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!verifyTeacherMasterKey(input.teacherCodeInput, input.expectedTeacherCode)) {
    errors.teacherCode =
      'Mã giáo viên không chính xác. Chỉ giáo viên mới có quyền cấp hoặc đổi mã xác thực học viên.';
  }

  const trimmedNewCode = input.newStudentCode.trim();
  if (!trimmedNewCode) {
    errors.newStudentCode = 'Vui lòng nhập mã xác thực học viên.';
  } else if (trimmedNewCode.length < 4) {
    errors.newStudentCode = 'Mã xác thực học viên cần có ít nhất 4 ký tự.';
  } else if (/\s/.test(trimmedNewCode)) {
    errors.newStudentCode = 'Mã xác thực học viên không được chứa khoảng trắng.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface BatchStudentCodeValidationInput {
  teacherCodeInput: string;
  expectedTeacherCode: string;
  codesToAdd: string[];
}

export function validateBatchStudentCodeIssue(
  input: BatchStudentCodeValidationInput,
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!verifyTeacherMasterKey(input.teacherCodeInput, input.expectedTeacherCode)) {
    errors.teacherCode =
      'Mã giáo viên không chính xác. Chỉ giáo viên mới có quyền cấp hoặc đổi mã xác thực học viên.';
  }

  if (input.codesToAdd.length === 0) {
    errors.codes = 'Vui lòng nhập hoặc tạo ít nhất 1 mã xác thực học viên.';
  } else {
    const invalid = input.codesToAdd.find((c) => {
      const t = c.trim();
      return t.length < 4 || /\s/.test(t);
    });
    if (invalid) {
      errors.codes = `Mã "${invalid}" không hợp lệ (tối thiểu 4 ký tự, không chứa khoảng trắng).`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateFileKeyChange(input: FileKeyChangeInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!verifyTeacherMasterKey(input.teacherKeyInput, input.expectedTeacherKey)) {
    errors.teacherKey =
      'Key giáo viên không chính xác. Chỉ người có Key giáo viên mới được thay đổi mã key tài liệu.';
  }

  const trimmedNewKey = input.newFileKey.trim();
  if (!trimmedNewKey) {
    errors.newFileKey = 'Vui lòng nhập mã key riêng cho tài liệu này.';
  } else if (trimmedNewKey.length < 4) {
    errors.newFileKey = 'Mã key tài liệu cần có ít nhất 4 ký tự để đảm bảo bảo mật.';
  } else if (/\s/.test(trimmedNewKey)) {
    errors.newFileKey = 'Mã key tài liệu không được chứa khoảng trắng.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateMaterialsExport(
  materials: MaterialItem[],
  folders: FolderItem[],
  options: GenerateExportOptions,
): string {
  const items = buildSyncExportItems(materials, folders, options);
  const jsonText = JSON.stringify(items, null, 2);

  if (options.format === 'js') {
    return `// TOEIC 1012 — Dữ liệu đồng bộ Portal Học viên\n// Xuất lúc: ${new Date().toISOString()}\nconst MATERIALS_DATA = ${jsonText};\n`;
  }
  return jsonText;
}

export function validateBackupPayload(
  raw: unknown,
): { valid: true; data: PortalBackupPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Tệp sao lưu không đúng định dạng JSON.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.folders) || !Array.isArray(obj.materials)) {
    return {
      valid: false,
      error: 'Tệp sao lưu thiếu danh sách thư mục (folders) hoặc tài liệu (materials).',
    };
  }

  for (const folder of obj.folders) {
    if (
      !folder ||
      typeof folder !== 'object' ||
      typeof (folder as FolderItem).id !== 'string' ||
      typeof (folder as FolderItem).name !== 'string'
    ) {
      return { valid: false, error: 'Dữ liệu thư mục trong tệp sao lưu không hợp lệ.' };
    }
  }

  for (const mat of obj.materials) {
    if (
      !mat ||
      typeof mat !== 'object' ||
      typeof (mat as MaterialItem).uid !== 'string' ||
      typeof (mat as MaterialItem).id !== 'string' ||
      typeof (mat as MaterialItem).title !== 'string'
    ) {
      return { valid: false, error: 'Dữ liệu tài liệu trong tệp sao lưu không hợp lệ.' };
    }
  }

  return {
    valid: true,
    data: {
      version: 1,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      folders: obj.folders as FolderItem[],
      materials: obj.materials as MaterialItem[],
    },
  };
}
