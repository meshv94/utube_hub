// Smart API client that talks to the user's PC Storage & Streaming Server
// (same-origin, local proxy, Cloudflare Tunnel URL, or custom VITE_API_URL).

const SERVER_KEY = 'yt_rea_server_url_v1';

export interface ServerHealth {
  ok: boolean;
  mode: string;
  storageDir: string;
  videoCount: number;
  channelCount: number;
  usedBytes: number;
  ffmpeg: boolean;
  ffprobe: boolean;
  maxUploadBytes: number;
  timestamp: number;
}

export function getSavedServerUrl(): string {
  try {
    // Allow sharing a 1-click link like: https://utube-hub.onrender.com/?server=https://xxx.trycloudflare.com
    const params = new URLSearchParams(window.location.search);
    const paramUrl = params.get('server');
    if (paramUrl) {
      const clean = paramUrl.trim().replace(/\/+$/, '');
      if (clean.startsWith('http://') || clean.startsWith('https://')) {
        localStorage.setItem(SERVER_KEY, clean);
        return clean;
      }
    }
    const stored = localStorage.getItem(SERVER_KEY);
    if (stored) return stored.replace(/\/+$/, '');
  } catch {
    // ignore
  }
  const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  // If served directly from localhost:5173 (Vite proxy) or localhost:4000 / Cloudflare tunnel (Express static),
  // empty base means same-origin `/api/*`!
  return '';
}

export function setSavedServerUrl(url: string): string {
  const clean = url.trim().replace(/\/+$/, '');
  try {
    if (!clean) localStorage.removeItem(SERVER_KEY);
    else localStorage.setItem(SERVER_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
}

export function apiUrl(base: string, path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  if (!base) return path;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function checkServerHealth(base: string, timeoutMs = 4000): Promise<ServerHealth | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(apiUrl(base, '/api/health'), {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = (await res.json()) as ServerHealth;
    return data?.ok ? data : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function uploadWithProgress<T = unknown>(
  url: string,
  formData: FormData,
  onProgress?: (pct: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data as T);
        else reject(new Error(data?.error || `Upload failed (${xhr.status})`));
      } catch {
        if (xhr.status >= 200 && xhr.status < 300) resolve({} as T);
        else reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading to server.'));
    xhr.send(formData);
  });
}
