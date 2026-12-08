import { PortalBackupPayload } from '../types/portal';
import { validateBackupPayload } from '../utils/portalLogic';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export const DRIVE_APP_FOLDER_NAME = 'TOEIC 1012 - Teacher Portal';
export const DRIVE_CATALOG_FILENAME = 'toeic1012-catalog.json';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'Phiên kết nối Google Drive đã hết hạn. Vui lòng đăng nhập lại bằng Google.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

export interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  webViewLink?: string;
}

export interface DriveFolderInfo {
  id: string;
  name: string;
  webViewLink: string;
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) {
    throw new DriveAuthExpiredError();
  }
  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      detail = errJson.error?.message ? `: ${errJson.error.message}` : '';
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(`Lỗi Google Drive (${response.status})${detail}`);
  }
  return response;
}

export async function ensureAppFolder(accessToken: string): Promise<DriveFolderInfo> {
  const query = encodeURIComponent(
    `name = '${DRIVE_APP_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const listUrl = `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name,webViewLink)&pageSize=5`;
  const listRes = await driveFetch(listUrl, accessToken);
  const listData = (await listRes.json()) as {
    files?: Array<{ id: string; name: string; webViewLink?: string }>;
  };

  const existing = listData.files?.[0];
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      webViewLink:
        existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
    };
  }

  const createRes = await driveFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,webViewLink`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_APP_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
  );
  const created = (await createRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    name: created.name,
    webViewLink:
      created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

export async function listDriveFiles(
  accessToken: string,
  folderId: string,
): Promise<DriveFileEntry[]> {
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const url = `${DRIVE_API_BASE}/files?q=${query}&orderBy=modifiedTime desc&pageSize=100&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)`;
  const res = await driveFetch(url, accessToken);
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  };

  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    size: Number.parseInt(f.size ?? '0', 10) || 0,
    modifiedTime: f.modifiedTime ?? new Date().toISOString(),
    webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
  }));
}

export async function uploadFileToDrive(
  accessToken: string,
  blob: Blob,
  fileName: string,
  mimeType: string,
  folderId: string,
): Promise<DriveFileEntry> {
  const boundary = `toeic1012_boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metadata = {
    name: fileName,
    parents: [folderId],
    mimeType: mimeType || blob.type || 'application/octet-stream',
  };

  const multipartBody = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    JSON.stringify(metadata),
    `\r\n--${boundary}\r\nContent-Type: ${metadata.mimeType}\r\n\r\n`,
    blob,
    `\r\n--${boundary}--`,
  ]);

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    },
  );

  const created = (await res.json()) as {
    id: string;
    name: string;
    mimeType: string;
    size?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };

  return {
    id: created.id,
    name: created.name,
    mimeType: created.mimeType,
    size: Number.parseInt(created.size ?? String(blob.size), 10) || blob.size,
    modifiedTime: created.modifiedTime ?? new Date().toISOString(),
    webViewLink: created.webViewLink || `https://drive.google.com/file/d/${created.id}/view`,
  };
}

export async function downloadDriveFileBlob(
  accessToken: string,
  driveFileId: string,
): Promise<Blob> {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media`,
    accessToken,
  );
  return res.blob();
}

export async function deleteDriveFile(
  accessToken: string,
  driveFileId: string,
): Promise<void> {
  await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}

export async function findCatalogFileId(
  accessToken: string,
  folderId: string,
): Promise<string | null> {
  const query = encodeURIComponent(
    `'${folderId}' in parents and name = '${DRIVE_CATALOG_FILENAME}' and trashed = false`,
  );
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${query}&fields=files(id)&pageSize=1`,
    accessToken,
  );
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function saveCatalogToDrive(
  accessToken: string,
  payload: PortalBackupPayload,
  folderId: string,
): Promise<DriveFileEntry> {
  const jsonBlob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const existingId = await findCatalogFileId(accessToken, folderId);

  if (existingId) {
    const res = await driveFetch(
      `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(existingId)}?uploadType=media&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
      accessToken,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: jsonBlob,
      },
    );
    const updated = (await res.json()) as {
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
    };
    return {
      id: updated.id,
      name: updated.name,
      mimeType: updated.mimeType,
      size: Number.parseInt(updated.size ?? String(jsonBlob.size), 10) || jsonBlob.size,
      modifiedTime: updated.modifiedTime ?? new Date().toISOString(),
      webViewLink: updated.webViewLink || `https://drive.google.com/file/d/${updated.id}/view`,
    };
  }

  return uploadFileToDrive(
    accessToken,
    jsonBlob,
    DRIVE_CATALOG_FILENAME,
    'application/json',
    folderId,
  );
}

export async function loadCatalogFromDrive(
  accessToken: string,
  folderId: string,
): Promise<PortalBackupPayload | null> {
  const existingId = await findCatalogFileId(accessToken, folderId);
  if (!existingId) return null;

  const blob = await downloadDriveFileBlob(accessToken, existingId);
  const text = await blob.text();
  const parsed = JSON.parse(text) as unknown;
  const validation = validateBackupPayload(parsed);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  return validation.data;
}
