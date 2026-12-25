export function formatCount(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return String(n);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function formatTimeAgo(ts: number): string {
  const diff = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  if (diff < 2592000) return `${Math.floor(diff / 604800)}w ago`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}mo ago`;
  return `${Math.floor(diff / 31536000)}y ago`;
}

export function makeSvgThumb(title: string, subtitle: string, c1: string, c2: string, w = 640, h = 360): string {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const isPortrait = h > w;
  const titleSize = isPortrait ? Math.round(w * 0.095) : Math.round(h * 0.11);
  const subSize = isPortrait ? Math.round(w * 0.052) : Math.round(h * 0.064);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <circle cx="${w * 0.85}" cy="${h * 0.22}" r="${Math.min(w, h) * 0.35}" fill="rgba(255,255,255,0.08)"/>
    <circle cx="${w * 0.14}" cy="${h * 0.82}" r="${Math.min(w, h) * 0.28}" fill="rgba(0,0,0,0.18)"/>
    <text x="${w * 0.5}" y="${h * 0.46}" text-anchor="middle" fill="#ffffff" font-family="Roboto,Arial,sans-serif" font-size="${titleSize}" font-weight="700">${esc(title.slice(0, isPortrait ? 16 : 26))}</text>
    <text x="${w * 0.5}" y="${h * (isPortrait ? 0.53 : 0.60)}" text-anchor="middle" fill="rgba(255,255,255,0.84)" font-family="Roboto,Arial,sans-serif" font-size="${subSize}" font-weight="500">${esc(subtitle.slice(0, isPortrait ? 24 : 38))}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function makeAvatarSvg(initials: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="48" fill="${bg}"/>
    <text x="48" y="57" text-anchor="middle" fill="#ffffff" font-family="Roboto,Arial,sans-serif" font-size="34" font-weight="700">${initials.slice(0, 2).toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
