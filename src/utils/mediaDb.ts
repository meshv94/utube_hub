// IndexedDB storage for real user-uploaded media (videos, thumbnails, avatars, banners)
// Survives page reloads without hitting localStorage's ~5MB quota.

const DB_NAME = 'yt_rea_real_media_db';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putMediaBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlob(key: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllMediaBlobs(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Extracts duration, natural dimensions, and a crisp JPEG poster frame from a real video File/Blob.
 */
export async function probeVideoFile(file: Blob): Promise<{
  durationSec: number;
  width: number;
  height: number;
  posterBlob: Blob | null;
}> {
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read video metadata'));
      window.setTimeout(() => resolve(), 5000);
    });

    const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    // Seek briefly to capture a non-black thumbnail frame
    const seekTarget = durationSec > 2 ? Math.min(durationSec * 0.15, 3) : 0.1;
    try {
      video.currentTime = seekTarget;
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
        window.setTimeout(() => resolve(), 2500);
      });
    } catch {
      // ignore seek errors
    }

    let posterBlob: Blob | null = null;
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        posterBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.86));
      }
    }

    return { durationSec, width, height, posterBlob };
  } finally {
    URL.revokeObjectURL(url);
  }
}
