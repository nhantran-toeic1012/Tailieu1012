export type MaterialFormat = 'html' | 'pdf' | 'audio' | 'video' | 'document' | 'link';

export type MaterialExtension =
  | 'html'
  | 'pdf'
  | 'docx'
  | 'xlsx'
  | 'tex'
  | 'mp3'
  | 'wav'
  | 'm4a'
  | 'mp4'
  | 'url';

export type MaterialCategory = 'student' | 'teacher_key' | 'password_locked';

export type SortOption = 'newest' | 'id_asc' | 'title_asc' | 'size_desc';

export type ViewMode = 'grid' | 'table';

export interface FolderItem {
  id: string;
  name: string;
  prefix: string;
  description?: string;
  createdAt: string;
}

export interface MaterialItem {
  uid: string;
  id: string;
  title: string;
  folderId: string;
  format: MaterialFormat;
  extension: MaterialExtension;
  mimeType: string;
  fileName?: string;
  fileSize: number;
  externalUrl?: string;
  driveFileId?: string;
  driveWebViewLink?: string;
  sourceKind: 'blob' | 'link' | 'drive';
  category: MaterialCategory;
  accessKey?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherSettings {
  pin: string;
  studentAccessCodes: string[];
  rememberSession: boolean;
  defaultExportBaseUrl: string;
  lockDownloads: boolean;
}

export interface PortalBackupPayload {
  version: 1;
  exportedAt: string;
  folders: FolderItem[];
  materials: MaterialItem[];
}

export interface SyncExportItem {
  folder: string;
  id: string;
  title: string;
  type: MaterialExtension;
  url: string;
  category: string;
  locked: boolean;
}

export const CATEGORY_LABELS: Record<MaterialCategory, string> = {
  student: 'Bản học viên',
  teacher_key: 'Có đáp án GV',
  password_locked: 'Khóa mật khẩu',
};

export const FORMAT_LABELS: Record<MaterialFormat | 'all', string> = {
  all: 'Tất cả',
  html: 'HTML Tương tác',
  pdf: 'PDF',
  audio: 'Audio',
  video: 'Video',
  document: 'Tài liệu (.docx/.xlsx/.tex)',
  link: 'Link ngoài',
};
