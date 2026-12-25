import { PDFDocument } from 'pdf-lib';

export interface StoredExhibitFileMeta {
  exhibitId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
  sha256?: string;
  detectedPageCount?: number;
}

export interface StoredExhibitFileRecord extends StoredExhibitFileMeta {
  blob: Blob;
}

const DB_NAME = 'court_buddy_evidence_files_v1';
const STORE_NAME = 'exhibit_files';
const DB_VERSION = 1;

export async function computeBytesSha256(bytes: Uint8Array): Promise<string | undefined> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return undefined;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await subtle.digest('SHA-256', copy.buffer);
    const hashArray = Array.from(new Uint8Array(digest));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return undefined;
  }
}

export async function detectFilePageCount(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string
): Promise<number | undefined> {
  const isPdf =
    mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
  if (isPdf) {
    try {
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const count = pdfDoc.getPageCount();
      return count > 0 ? count : undefined;
    } catch {
      return undefined;
    }
  }
  if (mimeType.startsWith('image/')) {
    return 1;
  }
  return undefined;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'exhibitId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open local evidence vault.'));
  });
}

export async function saveExhibitFile(
  exhibitId: string,
  file: File
): Promise<StoredExhibitFileMeta> {
  const mimeType = file.type || 'application/octet-stream';
  let sha256: string | undefined;
  let detectedPageCount: number | undefined;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    [sha256, detectedPageCount] = await Promise.all([
      computeBytesSha256(bytes),
      detectFilePageCount(bytes, mimeType, file.name),
    ]);
  } catch {
    // Non-fatal: still persist the file even if hashing/page inspection fails
  }

  const db = await openVaultDb();
  const record: StoredExhibitFileRecord = {
    exhibitId,
    fileName: file.name,
    mimeType,
    sizeBytes: file.size,
    updatedAt: new Date().toISOString(),
    sha256,
    detectedPageCount,
    blob: file,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve({
        exhibitId: record.exhibitId,
        fileName: record.fileName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        updatedAt: record.updatedAt,
        sha256: record.sha256,
        detectedPageCount: record.detectedPageCount,
      });
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to store exhibit file locally.'));
    };
  });
}

export async function getExhibitFile(exhibitId: string): Promise<StoredExhibitFileRecord | null> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(exhibitId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredExhibitFileRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read exhibit file.'));
    };
  });
}

export async function verifyExhibitFileIntegrity(
  exhibitId: string
): Promise<{ status: 'verified' | 'unsealed' | 'mismatch' | 'missing'; currentHash?: string; storedHash?: string }> {
  const rec = await getExhibitFile(exhibitId);
  if (!rec) return { status: 'missing' };
  const bytes = new Uint8Array(await rec.blob.arrayBuffer());
  const currentHash = await computeBytesSha256(bytes);
  if (!rec.sha256) {
    return { status: 'unsealed', currentHash };
  }
  if (!currentHash || currentHash !== rec.sha256) {
    return { status: 'mismatch', currentHash, storedHash: rec.sha256 };
  }
  return { status: 'verified', currentHash, storedHash: rec.sha256 };
}

export async function deleteExhibitFile(exhibitId: string): Promise<void> {
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(exhibitId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete exhibit file.'));
    };
  });
}

export async function listExhibitFileMeta(): Promise<Record<string, StoredExhibitFileMeta>> {
  try {
    const db = await openVaultDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const records = (req.result as StoredExhibitFileRecord[] | undefined) ?? [];
        const map: Record<string, StoredExhibitFileMeta> = {};
        for (const rec of records) {
          map[rec.exhibitId] = {
            exhibitId: rec.exhibitId,
            fileName: rec.fileName,
            mimeType: rec.mimeType,
            sizeBytes: rec.sizeBytes,
            updatedAt: rec.updatedAt,
            sha256: rec.sha256,
            detectedPageCount: rec.detectedPageCount,
          };
        }
        resolve(map);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to list exhibit files.'));
      };
    });
  } catch {
    return {};
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortSha256(hash?: string): string {
  if (!hash) return '';
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}
