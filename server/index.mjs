import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  R2_ENABLED,
  R2_PUBLIC_BASE,
  R2_BUCKET,
  createPresignedPutUrl,
  createPresignedGetUrl,
  getPublicObjectUrl,
  putBufferToR2,
  deleteR2Object,
  loadDbFromR2,
  saveDbToR2,
} from './r2.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const STORAGE_DIR = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.join(__dirname, 'storage');
const VIDEOS_DIR = path.join(STORAGE_DIR, 'videos');
const MEDIA_DIR = path.join(STORAGE_DIR, 'media');
const DB_PATH = path.join(STORAGE_DIR, 'db.json');

const PORT = Number(process.env.PORT || 4000);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB per file

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(MEDIA_DIR, { recursive: true });

// ---- Detect optional ffmpeg / ffprobe for universal format transcoding ----
function checkCommand(cmd) {
  return new Promise((resolve) => {
    execFile(cmd, ['-version'], { timeout: 4000 }, (err) => resolve(!err));
  });
}

let HAS_FFMPEG = false;
let HAS_FFPROBE = false;

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.flv': 'video/x-flv',
  '.wmv': 'video/x-ms-wmv',
  '.3gp': 'video/3gpp',
  '.ts': 'video/mp2t',
  '.mpg': 'video/mpeg',
  '.mpeg': 'video/mpeg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

const BROWSER_NATIVE_EXTS = new Set(['.mp4', '.m4v', '.webm', '.ogg', '.ogv']);

function formatCount(n) {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return String(n);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function makeAvatarSvg(initials, bg = '#0ea5e9') {
  const safe = String(initials || 'U').slice(0, 2).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'U';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${bg}"/><text x="48" y="57" text-anchor="middle" fill="#ffffff" font-family="Roboto,Arial,sans-serif" font-size="34" font-weight="700">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function makeDefaultDb() {
  const ch = {
    id: 'ch-mine',
    handle: 'community',
    name: 'Community Hub',
    avatar: makeAvatarSvg('CH', '#e11d48'),
    banner: '',
    verified: false,
    subscribers: 0,
    subscribersText: '0 subscribers',
    description: 'Shared community channel hosted on this PC storage server. Any video uploaded by any user appears here for everyone.',
    videoCount: 0,
    joinedDate: `Joined ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
    accentColor: '#e11d48',
    isMine: true,
  };
  return {
    videos: [],
    channels: [ch],
    comments: [],
    communityPosts: [],
    pollVotes: {},
    playlists: [
      {
        id: 'WL',
        title: 'Watch later',
        description: 'Videos saved to watch later.',
        videoIds: [],
        visibility: 'private',
        system: true,
        updatedAt: 'Empty',
      },
      {
        id: 'LL',
        title: 'Liked videos',
        description: 'Videos liked by viewers.',
        videoIds: [],
        visibility: 'private',
        system: true,
        updatedAt: 'Empty',
      },
    ],
  };
}

function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const def = makeDefaultDb();
      writeDb(def);
      return def;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return { ...makeDefaultDb(), ...JSON.parse(raw) };
  } catch {
    return makeDefaultDb();
  }
}

let r2SyncTimer = null;
function writeDb(nextDb) {
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(nextDb, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
  if (R2_ENABLED) {
    if (r2SyncTimer) clearTimeout(r2SyncTimer);
    r2SyncTimer = setTimeout(() => {
      saveDbToR2(nextDb).catch((err) => console.warn('[r2] Failed to sync meta/db.json:', err?.message));
    }, 350);
  }
}

let db = readDb();

function getStorageBytes(dir) {
  let total = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += getStorageBytes(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

function safeExt(filename) {
  const ext = path.extname(filename || '').toLowerCase();
  return ext && /^\.[a-z0-9]{1,8}$/.test(ext) ? ext : '.bin';
}

function getLanAddresses() {
  const out = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    }
  }
  return out;
}

function probeWithFfprobe(filePath) {
  return new Promise((resolve) => {
    if (!HAS_FFPROBE) return resolve({ durationSec: 0, width: 0, height: 0 });
    execFile(
      'ffprobe',
      [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height:format=duration',
        '-of', 'json',
        filePath,
      ],
      { timeout: 10_000 },
      (err, stdout) => {
        if (err) return resolve({ durationSec: 0, width: 0, height: 0 });
        try {
          const parsed = JSON.parse(stdout);
          const stream = parsed.streams?.[0] || {};
          const durationSec = Number(parsed.format?.duration || 0);
          resolve({
            durationSec: Number.isFinite(durationSec) ? durationSec : 0,
            width: Number(stream.width || 0),
            height: Number(stream.height || 0),
          });
        } catch {
          resolve({ durationSec: 0, width: 0, height: 0 });
        }
      }
    );
  });
}

function extractThumbnailWithFfmpeg(videoPath, outJpgPath, durationSec) {
  return new Promise((resolve) => {
    if (!HAS_FFMPEG) return resolve(false);
    const seek = durationSec > 2 ? String(Math.min(durationSec * 0.15, 5)) : '0.5';
    const proc = spawn('ffmpeg', [
      '-y', '-ss', seek, '-i', videoPath,
      '-vframes', '1', '-vf', 'scale=960:-2', '-q:v', '3',
      outJpgPath,
    ]);
    proc.on('close', (code) => resolve(code === 0 && fs.existsSync(outJpgPath)));
    proc.on('error', () => resolve(false));
  });
}

function transcodeToMp4InBackground(videoId, inputPath) {
  if (!HAS_FFMPEG) return;
  const outName = `${videoId}-web.mp4`;
  const outPath = path.join(VIDEOS_DIR, outName);

  const proc = spawn('ffmpeg', [
    '-y', '-i', inputPath,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart',
    outPath,
  ]);

  proc.on('close', (code) => {
    if (code === 0 && fs.existsSync(outPath)) {
      const idx = db.videos.findIndex((v) => v.id === videoId);
      if (idx !== -1) {
        const oldPath = db.videos[idx].storedFile ? path.join(VIDEOS_DIR, db.videos[idx].storedFile) : null;
        db.videos[idx].storedFile = outName;
        db.videos[idx].transcoding = false;
        db.videos[idx].videoMime = 'video/mp4';
        db.videos[idx].fileSizeBytes = fs.statSync(outPath).size;
        writeDb(db);
        // Keep original? Remove only if different file to save disk space
        if (oldPath && oldPath !== outPath && fs.existsSync(oldPath)) {
          fs.unlink(oldPath, () => {});
        }
        console.log(`[ffmpeg] Transcoded ${videoId} -> ${outName}`);
      }
    } else {
      const idx = db.videos.findIndex((v) => v.id === videoId);
      if (idx !== -1) {
        db.videos[idx].transcoding = false;
        writeDb(db);
      }
      console.warn(`[ffmpeg] Transcode failed for ${videoId}, serving original file.`);
    }
  });
  proc.on('error', () => {
    const idx = db.videos.findIndex((v) => v.id === videoId);
    if (idx !== -1) {
      db.videos[idx].transcoding = false;
      writeDb(db);
    }
  });
}

// ---- Multer disk storage (accepts ANY file format up to 5GB) ----
const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    cb(null, file.fieldname === 'video' ? VIDEOS_DIR : MEDIA_DIR);
  },
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    cb(null, `${file.fieldname}-${unique}${safeExt(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const app = express();

// Enable CORS for Render / Vercel / Cloudflare Tunnel / localhost
app.use(
  cors({
    origin: true,
    credentials: false,
    exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length', 'Content-Type'],
  })
);
app.use(express.json({ limit: '5mb' }));

// Allow Cloudflare / ngrok interstitial header bypass harmlessly
app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});

// ---- Health & Status ----
app.get('/api/health', (_req, res) => {
  const usedBytes = R2_ENABLED
    ? db.videos.reduce((sum, v) => sum + Number(v.fileSizeBytes || 0), 0)
    : getStorageBytes(STORAGE_DIR);
  res.json({
    ok: true,
    mode: R2_ENABLED ? 'cloudflare-r2' : 'local-disk',
    r2Enabled: R2_ENABLED,
    r2Bucket: R2_ENABLED ? R2_BUCKET : null,
    r2PublicUrlConfigured: Boolean(R2_PUBLIC_BASE),
    storageDir: R2_ENABLED ? `r2://${R2_BUCKET}` : STORAGE_DIR,
    videoCount: db.videos.length,
    channelCount: db.channels.length,
    usedBytes,
    ffmpeg: HAS_FFMPEG,
    ffprobe: HAS_FFPROBE,
    maxUploadBytes: MAX_UPLOAD_BYTES,
    timestamp: Date.now(),
  });
});

// ---- Direct Browser -> Cloudflare R2 Presigned PUT URL (0 bytes through Render!) ----
app.post('/api/r2/presign', async (req, res) => {
  if (!R2_ENABLED) {
    return res.status(400).json({ error: 'Cloudflare R2 is not configured on the server.' });
  }
  try {
    const filename = String(req.body?.filename || 'upload.bin');
    const kind = req.body?.kind === 'media' ? 'media' : 'videos';
    const contentType = String(
      req.body?.contentType || MIME_BY_EXT[safeExt(filename)] || 'application/octet-stream'
    );
    const ext = safeExt(filename);
    const key = `${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const uploadUrl = await createPresignedPutUrl(key, contentType, 3600);
    res.json({
      key,
      uploadUrl,
      contentType,
      publicUrl: getPublicObjectUrl(key),
    });
  } catch (err) {
    console.error('[r2] presign failed:', err);
    res.status(500).json({ error: err?.message || 'Failed to generate upload URL' });
  }
});

// ---- Shared Global State ----
app.get('/api/state', (_req, res) => {
  res.json({
    videos: db.videos.map((v) => ({
      ...v,
      videoUrl: v.r2Key
        ? getPublicObjectUrl(v.r2Key) || `/api/stream/${v.id}`
        : v.storedFile
          ? `/api/stream/${v.id}`
          : v.videoUrl,
      thumbnail: v.r2ThumbKey
        ? getPublicObjectUrl(v.r2ThumbKey) || `/api/media-r2/${encodeURIComponent(v.r2ThumbKey)}`
        : v.storedThumb
          ? `/api/media/${v.storedThumb}`
          : v.thumbnail,
    })),
    channels: db.channels.map((ch) => ({
      ...ch,
      avatar: ch.r2AvatarKey
        ? getPublicObjectUrl(ch.r2AvatarKey) || `/api/media-r2/${encodeURIComponent(ch.r2AvatarKey)}`
        : ch.storedAvatar
          ? `/api/media/${ch.storedAvatar}`
          : ch.avatar,
      banner: ch.r2BannerKey
        ? getPublicObjectUrl(ch.r2BannerKey) || `/api/media-r2/${encodeURIComponent(ch.r2BannerKey)}`
        : ch.storedBanner
          ? `/api/media/${ch.storedBanner}`
          : ch.banner,
    })),
    comments: db.comments,
    communityPosts: db.communityPosts,
    pollVotes: db.pollVotes,
    playlists: db.playlists,
  });
});

// ---- Redirect helper for private R2 images (when R2_PUBLIC_URL isn't set) ----
app.get('/api/media-r2/:encodedKey', async (req, res) => {
  if (!R2_ENABLED) return res.status(404).end();
  try {
    const key = decodeURIComponent(req.params.encodedKey);
    const url = await createPresignedGetUrl(key, 3600);
    res.redirect(302, url);
  } catch {
    res.status(404).end();
  }
});

// ---- Upload Video (ANY format!) + Optional Thumbnail ----
app.post(
  '/api/videos',
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const files = req.files || {};
      const videoFile = files.video?.[0];
      const thumbFile = files.thumbnail?.[0];
      const body = req.body || {};

      const title = String(body.title || (videoFile ? path.parse(videoFile.originalname).name : '')).trim();
      if (!title) {
        return res.status(400).json({ error: 'Title is required.' });
      }
      const r2Key = body.r2Key ? String(body.r2Key).trim() : undefined;
      const r2ThumbKey = body.r2ThumbKey ? String(body.r2ThumbKey).trim() : undefined;
      if (!videoFile && !body.videoUrl && !r2Key) {
        return res.status(400).json({ error: 'Provide a video file, R2 upload key, or a direct video URL.' });
      }

      const id = `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let storedFile = videoFile ? videoFile.filename : undefined;
      let storedThumb = thumbFile ? thumbFile.filename : undefined;
      let originalName = videoFile?.originalname || (body.fileName ? String(body.fileName) : '');
      let ext = originalName ? safeExt(originalName) : '';
      let durationSec = Number(body.durationSec || 0);
      let isShort = String(body.isShort) === 'true';
      let transcoding = false;

      if (videoFile) {
        const fullPath = path.join(VIDEOS_DIR, videoFile.filename);
        const probed = await probeWithFfprobe(fullPath);
        if (probed.durationSec > 0) durationSec = probed.durationSec;
        if (body.isShort === undefined && probed.height > probed.width && probed.width > 0) {
          isShort = true;
        }
        if (!storedThumb && HAS_FFMPEG) {
          const jpgName = `thumb-${id}.jpg`;
          const jpgPath = path.join(MEDIA_DIR, jpgName);
          const ok = await extractThumbnailWithFfmpeg(fullPath, jpgPath, durationSec);
          if (ok) storedThumb = jpgName;
        }
        if (!BROWSER_NATIVE_EXTS.has(ext) && HAS_FFMPEG) {
          transcoding = true;
        }
      }

      // Ensure owner channel exists
      let ownerId = String(body.channelId || db.channels[0]?.id || 'ch-mine');
      if (!db.channels.some((c) => c.id === ownerId)) {
        const uploaderName = String(body.uploaderName || 'Community User').trim();
        const uploaderHandle = uploaderName.toLowerCase().replace(/[^a-z0-9]/g, '') || `user${Date.now().toString().slice(-4)}`;
        db.channels.push({
          id: ownerId,
          handle: uploaderHandle,
          name: uploaderName,
          avatar: makeAvatarSvg(uploaderName.slice(0, 2), '#2563eb'),
          banner: '',
          verified: false,
          subscribers: 0,
          subscribersText: '0 subscribers',
          description: '',
          videoCount: 0,
          joinedDate: `Joined ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
          accentColor: '#2563eb',
        });
      }

      let chapters;
      if (body.chapters) {
        try {
          chapters = typeof body.chapters === 'string' ? JSON.parse(body.chapters) : body.chapters;
        } catch {
          chapters = undefined;
        }
      }

      let tags = [];
      if (body.tags) {
        try {
          const raw = typeof body.tags === 'string' ? JSON.parse(body.tags) : body.tags;
          tags = Array.isArray(raw) ? raw : [];
        } catch {
          tags = String(body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
        }
      }

      const videoRecord = {
        id,
        title,
        channelId: ownerId,
        thumbnail: r2ThumbKey
          ? getPublicObjectUrl(r2ThumbKey) || `/api/media-r2/${encodeURIComponent(r2ThumbKey)}`
          : storedThumb
            ? `/api/media/${storedThumb}`
            : '',
        storedThumb,
        r2ThumbKey,
        videoUrl: r2Key
          ? getPublicObjectUrl(r2Key) || `/api/stream/${id}`
          : storedFile
            ? `/api/stream/${id}`
            : String(body.videoUrl || '').trim(),
        storedFile,
        r2Key,
        videoMime: videoFile
          ? MIME_BY_EXT[ext] || videoFile.mimetype || 'application/octet-stream'
          : body.videoMime
            ? String(body.videoMime)
            : ext
              ? MIME_BY_EXT[ext]
              : undefined,
        originalFormat: ext ? ext.replace('.', '').toUpperCase() : undefined,
        fileName: originalName || undefined,
        fileSizeBytes: videoFile?.size ?? (body.fileSizeBytes ? Number(body.fileSizeBytes) : undefined),
        durationSec,
        durationText: durationSec > 0 ? formatTime(durationSec) : isShort ? 'Short' : 'Video',
        views: 0,
        viewsText: '0 views',
        publishedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        publishedTimestamp: Date.now(),
        uploadDate: 'today',
        category: String(body.category || 'Education'),
        description: String(body.description || '').trim(),
        tags: tags.map((t) => (t.startsWith('#') ? t : `#${t}`)),
        likes: 0,
        isNew: true,
        isShort,
        isLocalUpload: Boolean(videoFile || r2Key),
        transcoding,
        chapters: Array.isArray(chapters) && chapters.length ? chapters : undefined,
        ambientColors: ['#be123c', '#0f172a'],
      };

      db.videos.unshift(videoRecord);
      db.channels = db.channels.map((ch) =>
        ch.id === ownerId ? { ...ch, videoCount: (ch.videoCount || 0) + 1 } : ch
      );
      writeDb(db);

      if (transcoding && videoFile) {
        transcodeToMp4InBackground(id, path.join(VIDEOS_DIR, videoFile.filename));
      }

      res.status(201).json(videoRecord);
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: err?.message || 'Upload failed' });
    }
  }
);

// ---- HTTP Range Video Streaming (Cloudflare R2 redirect OR local disk 206 Partial Content) ----
app.get('/api/stream/:id', async (req, res) => {
  const video = db.videos.find((v) => v.id === req.params.id);
  if (!video) return res.status(404).json({ error: 'Video not found' });

  if (video.r2Key && R2_ENABLED) {
    const pub = getPublicObjectUrl(video.r2Key);
    if (pub) return res.redirect(302, pub);
    try {
      const signed = await createPresignedGetUrl(video.r2Key, 3600);
      return res.redirect(302, signed);
    } catch {
      return res.status(502).json({ error: 'Failed to sign R2 stream URL' });
    }
  }

  if (!video.storedFile) {
    return res.status(404).json({ error: 'Video file not found' });
  }
  const filePath = path.join(VIDEOS_DIR, path.basename(video.storedFile));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Stored video missing on disk' });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || video.videoMime || 'application/octet-stream';
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=3600');

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (!match) return res.status(416).end();
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
    if (start >= fileSize || start > end) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).end();
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Content-Length': chunkSize,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Length': fileSize });
    fs.createReadStream(filePath).pipe(res);
  }
});

// ---- Download Original Video File ----
app.get('/api/download/:id', async (req, res) => {
  const video = db.videos.find((v) => v.id === req.params.id);
  if (!video) return res.status(404).json({ error: 'Not found' });
  if (video.r2Key && R2_ENABLED) {
    try {
      const signed = await createPresignedGetUrl(video.r2Key, 3600, video.fileName || path.basename(video.r2Key));
      return res.redirect(302, signed);
    } catch {
      return res.status(502).json({ error: 'Failed to sign download URL' });
    }
  }
  if (!video.storedFile) return res.status(404).json({ error: 'Not found' });
  const filePath = path.join(VIDEOS_DIR, path.basename(video.storedFile));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Missing on disk' });
  res.download(filePath, video.fileName || video.storedFile);
});

// ---- Serve Uploaded Media Images (thumbnails / avatars / banners) ----
app.get('/api/media/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(MEDIA_DIR, safeName);
  if (!fs.existsSync(filePath)) return res.status(404).end();
  const ext = path.extname(safeName).toLowerCase();
  res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  fs.createReadStream(filePath).pipe(res);
});

// ---- Delete Video ----
app.delete('/api/videos/:id', async (req, res) => {
  const idx = db.videos.findIndex((v) => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Video not found' });
  const [target] = db.videos.splice(idx, 1);
  if (target.r2Key && R2_ENABLED) await deleteR2Object(target.r2Key);
  if (target.r2ThumbKey && R2_ENABLED) await deleteR2Object(target.r2ThumbKey);
  if (target.storedFile) {
    const p = path.join(VIDEOS_DIR, path.basename(target.storedFile));
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  if (target.storedThumb) {
    const t = path.join(MEDIA_DIR, path.basename(target.storedThumb));
    if (fs.existsSync(t)) fs.unlinkSync(t);
  }
  db.comments = db.comments.filter((c) => c.videoId !== target.id);
  db.playlists = db.playlists.map((pl) => ({
    ...pl,
    videoIds: pl.videoIds.filter((vid) => vid !== target.id),
  }));
  db.channels = db.channels.map((ch) =>
    ch.id === target.channelId ? { ...ch, videoCount: Math.max(0, (ch.videoCount || 0) - 1) } : ch
  );
  writeDb(db);
  res.json({ ok: true });
});

// ---- Views & Likes ----
app.post('/api/videos/:id/view', (req, res) => {
  const v = db.videos.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found' });
  v.views = (v.views || 0) + 1;
  v.viewsText = `${formatCount(v.views)} ${v.views === 1 ? 'view' : 'views'}`;
  writeDb(db);
  res.json({ views: v.views, viewsText: v.viewsText });
});

app.post('/api/videos/:id/like', (req, res) => {
  const v = db.videos.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ error: 'Not found' });
  const delta = req.body?.delta === -1 ? -1 : 1;
  v.likes = Math.max(0, (v.likes || 0) + delta);
  writeDb(db);
  res.json({ likes: v.likes });
});

// ---- Comments & Replies ----
app.post('/api/videos/:id/comments', (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Comment text required' });
  const author = String(req.body?.author || 'Viewer').trim();
  const handle = String(req.body?.handle || '@viewer').trim();
  const avatar = String(req.body?.avatar || makeAvatarSvg(author.slice(0, 2), '#0ea5e9'));
  const comment = {
    id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    videoId: req.params.id,
    author,
    handle,
    avatar,
    text,
    publishedAt: 'Just now',
    timestamp: Date.now(),
    likes: 0,
    replies: [],
  };
  db.comments.unshift(comment);
  writeDb(db);
  res.status(201).json(comment);
});

app.delete('/api/comments/:id', (req, res) => {
  db.comments = db.comments.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.post('/api/comments/:id/replies', (req, res) => {
  const c = db.comments.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Comment not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Reply text required' });
  const author = String(req.body?.author || 'Viewer').trim();
  const reply = {
    id: `r-${Date.now()}`,
    author,
    handle: String(req.body?.handle || '@viewer'),
    avatar: String(req.body?.avatar || makeAvatarSvg(author.slice(0, 2), '#2563eb')),
    text,
    publishedAt: 'Just now',
    likes: 0,
  };
  c.replies.push(reply);
  writeDb(db);
  res.status(201).json(reply);
});

// ---- Channel Update (supports real avatar & banner image uploads!) ----
app.put(
  '/api/channels/:id',
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  (req, res, next) => {
    Promise.resolve(
      (async () => {
        const ch = db.channels.find((c) => c.id === req.params.id);
        if (!ch) return res.status(404).json({ error: 'Channel not found' });
        const files = req.files || {};
        const body = req.body || {};

        if (body.name) ch.name = String(body.name).trim();
        if (body.handle) ch.handle = String(body.handle).trim().replace(/^@/, '').toLowerCase();
        if (body.description !== undefined) ch.description = String(body.description).trim();

        if (files.avatar?.[0]) {
      if (R2_ENABLED) {
        const key = `media/avatar-${ch.id}-${Date.now()}${safeExt(files.avatar[0].originalname)}`;
        const buf = fs.readFileSync(files.avatar[0].path);
        await putBufferToR2(key, buf, files.avatar[0].mimetype);
        fs.unlink(files.avatar[0].path, () => {});
        if (ch.r2AvatarKey) await deleteR2Object(ch.r2AvatarKey);
        ch.r2AvatarKey = key;
        ch.avatar = getPublicObjectUrl(key) || `/api/media-r2/${encodeURIComponent(key)}`;
      } else {
        if (ch.storedAvatar) {
          const old = path.join(MEDIA_DIR, path.basename(ch.storedAvatar));
          if (fs.existsSync(old)) fs.unlink(old, () => {});
        }
        ch.storedAvatar = files.avatar[0].filename;
        ch.avatar = `/api/media/${ch.storedAvatar}`;
      }
    }
    if (files.banner?.[0]) {
      if (R2_ENABLED) {
        const key = `media/banner-${ch.id}-${Date.now()}${safeExt(files.banner[0].originalname)}`;
        const buf = fs.readFileSync(files.banner[0].path);
        await putBufferToR2(key, buf, files.banner[0].mimetype);
        fs.unlink(files.banner[0].path, () => {});
        if (ch.r2BannerKey) await deleteR2Object(ch.r2BannerKey);
        ch.r2BannerKey = key;
        ch.banner = getPublicObjectUrl(key) || `/api/media-r2/${encodeURIComponent(key)}`;
      } else {
        if (ch.storedBanner) {
          const old = path.join(MEDIA_DIR, path.basename(ch.storedBanner));
          if (fs.existsSync(old)) fs.unlink(old, () => {});
        }
        ch.storedBanner = files.banner[0].filename;
        ch.banner = `/api/media/${ch.storedBanner}`;
      }
    }
    writeDb(db);
    res.json(ch);
      })()
    ).catch(next);
  }
);

// ---- Community Posts & Polls ----
app.post('/api/channels/:id/posts', (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Text required' });
  const rawOpts = Array.isArray(req.body?.pollOptions) ? req.body.pollOptions : [];
  const pollOptions = rawOpts
    .map((o) => String(o).trim())
    .filter(Boolean)
    .map((label, i) => ({ id: `opt-${Date.now()}-${i}`, label, votes: 0 }));

  const post = {
    id: `cp-${Date.now()}`,
    channelId: req.params.id,
    publishedAt: 'Just now',
    text,
    likes: 0,
    comments: 0,
    pollOptions: pollOptions.length >= 2 ? pollOptions : undefined,
  };
  db.communityPosts.unshift(post);
  writeDb(db);
  res.status(201).json(post);
});

app.post('/api/posts/:id/vote', (req, res) => {
  const post = db.communityPosts.find((p) => p.id === req.params.id);
  const opt = post?.pollOptions?.find((o) => o.id === req.body?.optionId);
  if (!opt) return res.status(404).json({ error: 'Poll option not found' });
  opt.votes = (opt.votes || 0) + 1;
  writeDb(db);
  res.json(post);
});

// ---- Serve Built React SPA (so ONE Cloudflare Tunnel URL serves EVERYTHING!) ----
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// ---- Boot Server ----
(async () => {
  HAS_FFMPEG = await checkCommand('ffmpeg');
  HAS_FFPROBE = await checkCommand('ffprobe');

  if (R2_ENABLED) {
    const r2Db = await loadDbFromR2();
    if (r2Db) {
      db = { ...makeDefaultDb(), ...r2Db };
      console.log(`[r2] Hydrated meta/db.json (${db.videos.length} videos, ${db.channels.length} channels)`);
    } else {
      await saveDbToR2(db).catch(() => {});
      console.log('[r2] Initialized new meta/db.json in Cloudflare R2');
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    const lans = getLanAddresses();
    console.log('\n========================================================');
    console.log('  utube-hub — Unified Video Platform Server LIVE');
    console.log('========================================================');
    console.log(`  URL          : http://localhost:${PORT}`);
    if (lans.length > 0) console.log(`  Wi-Fi / LAN  : http://${lans[0]}:${PORT}`);
    console.log(`  Storage Mode : ${R2_ENABLED ? `Cloudflare R2 (bucket: ${R2_BUCKET})` : `Local Disk (${STORAGE_DIR})`}`);
    console.log(`  Public CDN   : ${R2_PUBLIC_BASE || 'Presigned redirect mode'}`);
    console.log(`  Videos Saved : ${db.videos.length}`);
    console.log(`  FFmpeg       : ${HAS_FFMPEG ? 'YES' : 'Not installed'}`);
    console.log('========================================================\n');
  });
})();
