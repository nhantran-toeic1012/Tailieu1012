import { FolderItem, MaterialItem, TeacherSettings } from '../types/portal';
import { buildSeedBundle, createMinimalValidPdfBlob } from './seedData';
import { defaultAccessKeyForMaterial } from '../utils/portalLogic';

const FOLDERS_KEY = 'toeic1012_folders_v1';
const MATERIALS_KEY = 'toeic1012_materials_v1';
const SETTINGS_KEY = 'toeic1012_settings_v1';
const SEEDED_KEY = 'toeic1012_seeded_v1';
const KEY_MIGRATED_KEY = 'toeic1012_per_file_keys_v2';
const SESSION_UNLOCK_KEY = 'toeic1012_student_unlocked_session_v2';
const PERSIST_UNLOCK_KEY = 'toeic1012_student_unlocked_persist_v2';

const IDB_NAME = 'toeic1012_teacher_blobs_db';
const IDB_STORE = 'material_blobs';
const IDB_VERSION = 1;

export const DEFAULT_TEACHER_SETTINGS: TeacherSettings = {
  pin: '1012',
  studentAccessCodes: ['HV1012'],
  rememberSession: true,
  defaultExportBaseUrl: 'https://toeic1012.github.io/materials',
  lockDownloads: true,
};

/**
 * Storage Adapter Interface
 * Cleanly decoupled so TOEIC 1012 Teacher Portal can later swap
 * BrowserStorageAdapter for Firebase Storage, Supabase Storage, or Cloudflare R2
 * without modifying UI components.
 */
export interface IStorageAdapter {
  initialize(): Promise<{
    folders: FolderItem[];
    materials: MaterialItem[];
    settings: TeacherSettings;
  }>;
  getFolders(): FolderItem[];
  saveFolders(folders: FolderItem[]): void;
  getMaterials(): MaterialItem[];
  saveMaterials(materials: MaterialItem[]): void;
  getSettings(): TeacherSettings;
  saveSettings(settings: TeacherSettings): void;
  saveFileBlob(uid: string, blob: Blob): Promise<void>;
  getFileBlob(uid: string): Promise<Blob | null>;
  deleteFileBlob(uid: string): Promise<void>;
  getStorageUsageBytes(): Promise<number>;
  isSessionUnlocked(): boolean;
  setSessionUnlocked(unlocked: boolean, remember: boolean): void;
}

class IndexedDbBlobStore {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private memoryFallback = new Map<string, Blob>();

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB unavailable'));
    }

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });

    return this.dbPromise;
  }

  async put(key: string, blob: Blob): Promise<void> {
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(blob, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.memoryFallback.set(key, blob);
    }
  }

  async get(key: string): Promise<Blob | null> {
    try {
      const db = await this.open();
      return await new Promise<Blob | null>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return this.memoryFallback.get(key) ?? null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.memoryFallback.delete(key);
    }
  }

  async getTotalBytes(): Promise<number> {
    try {
      const db = await this.open();
      return await new Promise<number>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        let total = 0;
        const cursorReq = store.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor) {
            const val = cursor.value;
            if (val instanceof Blob) {
              total += val.size;
            }
            cursor.continue();
          } else {
            resolve(total);
          }
        };
        cursorReq.onerror = () => reject(cursorReq.error);
      });
    } catch {
      let total = 0;
      for (const blob of this.memoryFallback.values()) {
        total += blob.size;
      }
      return total;
    }
  }
}

export class BrowserStorageAdapter implements IStorageAdapter {
  private blobStore = new IndexedDbBlobStore();

  async initialize(): Promise<{
    folders: FolderItem[];
    materials: MaterialItem[];
    settings: TeacherSettings;
  }> {
    const settings = this.getSettings();
    const isSeeded = localStorage.getItem(SEEDED_KEY) === '1';

    if (!isSeeded) {
      const bundle = buildSeedBundle();
      this.saveFolders(bundle.folders);
      this.saveMaterials(bundle.materials);
      await Promise.all(
        Object.entries(bundle.blobs).map(([uid, blob]) => this.saveFileBlob(uid, blob)),
      );
      localStorage.setItem(SEEDED_KEY, '1');
      localStorage.setItem(KEY_MIGRATED_KEY, '1');
      return {
        folders: bundle.folders,
        materials: bundle.materials,
        settings,
      };
    }

    let materials = this.getMaterials();
    const needsMigration = localStorage.getItem(KEY_MIGRATED_KEY) !== '1';
    if (needsMigration) {
      let changed = false;
      materials = materials.map((m) => {
        if (!m.accessKey || !m.accessKey.trim()) {
          changed = true;
          return { ...m, accessKey: defaultAccessKeyForMaterial(m.id) };
        }
        return m;
      });
      if (changed) {
        this.saveMaterials(materials);
      }
      // Refresh seed PDF blob so pdf.js renders cleanly with accurate xref offsets
      const hasSeedPdf = materials.some((m) => m.uid === 'seed-mr-01');
      if (hasSeedPdf) {
        const freshPdf = createMinimalValidPdfBlob();
        await this.saveFileBlob('seed-mr-01', freshPdf);
        materials = materials.map((m) =>
          m.uid === 'seed-mr-01' ? { ...m, fileSize: freshPdf.size } : m,
        );
        this.saveMaterials(materials);
      }
      localStorage.setItem(KEY_MIGRATED_KEY, '1');
    }

    return {
      folders: this.getFolders(),
      materials,
      settings,
    };
  }

  getFolders(): FolderItem[] {
    try {
      const raw = localStorage.getItem(FOLDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as FolderItem[]) : [];
    } catch {
      return [];
    }
  }

  saveFolders(folders: FolderItem[]): void {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
  }

  getMaterials(): MaterialItem[] {
    try {
      const raw = localStorage.getItem(MATERIALS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as MaterialItem[]) : [];
    } catch {
      return [];
    }
  }

  saveMaterials(materials: MaterialItem[]): void {
    localStorage.setItem(MATERIALS_KEY, JSON.stringify(materials));
  }

  getSettings(): TeacherSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_TEACHER_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<TeacherSettings> & {
        studentAccessCode?: string;
      };
      let studentAccessCodes: string[] = DEFAULT_TEACHER_SETTINGS.studentAccessCodes;
      if (Array.isArray(parsed.studentAccessCodes)) {
        const cleaned = Array.from(
          new Set(
            parsed.studentAccessCodes
              .filter((c): c is string => typeof c === 'string')
              .map((c) => c.trim())
              .filter(Boolean),
          ),
        );
        studentAccessCodes = cleaned;
      } else if (
        typeof parsed.studentAccessCode === 'string' &&
        parsed.studentAccessCode.trim()
      ) {
        studentAccessCodes = [parsed.studentAccessCode.trim()];
      }
      return {
        pin: typeof parsed.pin === 'string' && parsed.pin.trim() ? parsed.pin : DEFAULT_TEACHER_SETTINGS.pin,
        studentAccessCodes,
        rememberSession:
          typeof parsed.rememberSession === 'boolean'
            ? parsed.rememberSession
            : DEFAULT_TEACHER_SETTINGS.rememberSession,
        defaultExportBaseUrl:
          typeof parsed.defaultExportBaseUrl === 'string'
            ? parsed.defaultExportBaseUrl
            : DEFAULT_TEACHER_SETTINGS.defaultExportBaseUrl,
        lockDownloads:
          typeof parsed.lockDownloads === 'boolean'
            ? parsed.lockDownloads
            : DEFAULT_TEACHER_SETTINGS.lockDownloads,
      };
    } catch {
      return { ...DEFAULT_TEACHER_SETTINGS };
    }
  }

  saveSettings(settings: TeacherSettings): void {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  async saveFileBlob(uid: string, blob: Blob): Promise<void> {
    await this.blobStore.put(uid, blob);
  }

  async getFileBlob(uid: string): Promise<Blob | null> {
    return this.blobStore.get(uid);
  }

  async deleteFileBlob(uid: string): Promise<void> {
    await this.blobStore.delete(uid);
  }

  async getStorageUsageBytes(): Promise<number> {
    return this.blobStore.getTotalBytes();
  }

  isSessionUnlocked(): boolean {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return (
      sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1' ||
      localStorage.getItem(PERSIST_UNLOCK_KEY) === '1'
    );
  }

  setSessionUnlocked(unlocked: boolean, remember: boolean): void {
    if (unlocked) {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      if (remember) {
        localStorage.setItem(PERSIST_UNLOCK_KEY, '1');
      } else {
        localStorage.removeItem(PERSIST_UNLOCK_KEY);
      }
    } else {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
      localStorage.removeItem(PERSIST_UNLOCK_KEY);
    }
  }
}

export const storageService: IStorageAdapter = new BrowserStorageAdapter();
