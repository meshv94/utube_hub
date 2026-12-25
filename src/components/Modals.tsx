import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Copy,
  Check,
  Plus,
  Lock,
  Globe,
  Link2,
  Upload,
  Film,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/seed';
import type { Chapter } from '../types';

function parseChaptersText(raw: string): Chapter[] {
  const lines = raw.split(/\r?\n/);
  const result: Chapter[] = [];
  for (const line of lines) {
    const m = line.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(.+)$/);
    if (!m) continue;
    const sec = m[3] !== undefined ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[1]) * 60 + Number(m[2]);
    result.push({ startSec: sec, title: m[4].trim() });
  }
  return result.sort((a, b) => a.startSec - b.startSec);
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const GlobalModals: React.FC = () => {
  const {
    shareModalVideo,
    setShareModalVideo,
    saveModalVideoId,
    setSaveModalVideoId,
    createModalOpen,
    setCreateModalOpen,
    profileModalOpen,
    setProfileModalOpen,
    playlists,
    toggleSaveToPlaylist,
    createPlaylist,
    uploadVideo,
    channels,
    user,
    updateChannelProfile,
    resetAllData,
    resolveChannelAvatar,
    resolveChannelBanner,
    showToast,
    toasts,
  } = useApp();

  const navigate = useNavigate();

  // Share modal state
  const [startAt, setStartAt] = useState(false);
  const [copied, setCopied] = useState(false);

  // Save playlist modal state
  const [newPlOpen, setNewPlOpen] = useState(false);
  const [plTitle, setPlTitle] = useState('');
  const [plVis, setPlVis] = useState<'public' | 'unlisted' | 'private'>('private');

  // Real Upload Studio modal state
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [dragOver, setDragOver] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState('');
  const [upUrl, setUpUrl] = useState('');
  const [upTitle, setUpTitle] = useState('');
  const [upDesc, setUpDesc] = useState('');
  const [upTags, setUpTags] = useState('');
  const [upChapters, setUpChapters] = useState('');
  const [upCat, setUpCat] = useState('Education');
  const [upShort, setUpShort] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  // Edit Channel / Profile state
  const myChannel = channels.find((c) => c.id === user.channelId) ?? channels[0];
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chBio, setChBio] = useState('');
  const [chAvatarFile, setChAvatarFile] = useState<File | null>(null);
  const [chAvatarPreview, setChAvatarPreview] = useState('');
  const [chBannerFile, setChBannerFile] = useState<File | null>(null);
  const [chBannerPreview, setChBannerPreview] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (profileModalOpen && myChannel) {
      setChName(myChannel.name);
      setChHandle(myChannel.handle);
      setChBio(myChannel.description);
      setChAvatarFile(null);
      setChBannerFile(null);
      setChAvatarPreview(resolveChannelAvatar(myChannel));
      setChBannerPreview(resolveChannelBanner(myChannel));
    }
  }, [profileModalOpen, myChannel, resolveChannelAvatar, resolveChannelBanner]);

  const clearUploadForm = () => {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    if (thumbPreviewUrl) URL.revokeObjectURL(thumbPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl('');
    setThumbFile(null);
    setThumbPreviewUrl('');
    setUpUrl('');
    setUpTitle('');
    setUpDesc('');
    setUpTags('');
    setUpChapters('');
    setUpShort(false);
    setUploadError('');
    setUploadPct(0);
    setPublishing(false);
  };

  const handleSelectVideoFile = (file: File | null | undefined) => {
    if (!file) return;
    // Allow ANY video format (including .mkv, .avi, .flv, .wmv, .ts whose browser MIME can be empty)
    const allowedExt = /\.(mp4|m4v|webm|ogg|ogv|mov|mkv|avi|flv|wmv|3gp|ts|mpg|mpeg)$/i;
    if (!file.type.startsWith('video/') && !allowedExt.test(file.name)) {
      setUploadError('Please choose a video file (MP4, MKV, AVI, MOV, WebM, FLV, WMV, 3GP, TS, etc.).');
      return;
    }
    setUploadError('');
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const preview = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoPreviewUrl(preview);
    if (!upTitle.trim()) {
      setUpTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
    // Auto-detect portrait ratio for Shorts
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = preview;
    probe.onloadedmetadata = () => {
      if (probe.videoHeight > probe.videoWidth) setUpShort(true);
    };
  };

  const handleSelectThumbFile = (file: File | null | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    if (thumbPreviewUrl) URL.revokeObjectURL(thumbPreviewUrl);
    setThumbFile(file);
    setThumbPreviewUrl(URL.createObjectURL(file));
  };

  const shareUrl = shareModalVideo
    ? `${window.location.origin}/watch?v=${shareModalVideo.id}${startAt ? '&t=30' : ''}`
    : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore
    }
    setCopied(true);
    showToast('Link copied to clipboard');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      {/* Share Modal */}
      {shareModalVideo && (
        <div className="yt-modal-backdrop" onClick={() => setShareModalVideo(null)}>
          <div className="yt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="yt-modal-head">
              <h3>Share</h3>
              <button className="yt-icon-btn" onClick={() => setShareModalVideo(null)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid var(--yt-border-strong)',
                background: 'var(--yt-bg-input)',
              }}
            >
              <input
                type="text"
                readOnly
                value={shareUrl}
                style={{ flex: 1, fontSize: 13, outline: 'none', minWidth: 0 }}
              />
              <button className="yt-pill-btn primary" onClick={copyLink}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={startAt} onChange={(e) => setStartAt(e.target.checked)} />
              Start at 0:30
            </label>
          </div>
        </div>
      )}

      {/* Save to Playlist Modal */}
      {saveModalVideoId && (
        <div className="yt-modal-backdrop" onClick={() => { setSaveModalVideoId(null); setNewPlOpen(false); }}>
          <div className="yt-modal" style={{ maxWidth: 340 }} onClick={(e) => e.stopPropagation()}>
            <div className="yt-modal-head">
              <h3>Save video to…</h3>
              <button className="yt-icon-btn" onClick={() => setSaveModalVideoId(null)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              {playlists.map((pl) => {
                const checked = pl.videoIds.includes(saveModalVideoId);
                return (
                  <label
                    key={pl.id}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', padding: '4px 0' }}
                  >
                    <span className="yt-row" style={{ gap: 12 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSaveToPlaylist(pl.id, saveModalVideoId)}
                      />
                      <span>{pl.title}</span>
                    </span>
                    {pl.visibility === 'private' ? (
                      <Lock size={14} color="var(--yt-text-secondary)" />
                    ) : pl.visibility === 'unlisted' ? (
                      <Link2 size={14} color="var(--yt-text-secondary)" />
                    ) : (
                      <Globe size={14} color="var(--yt-text-secondary)" />
                    )}
                  </label>
                );
              })}
            </div>
            {!newPlOpen ? (
              <button className="yt-pill-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setNewPlOpen(true)}>
                <Plus size={18} /> Create new playlist
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!plTitle.trim()) return;
                  createPlaylist(plTitle, '', plVis, saveModalVideoId);
                  setPlTitle('');
                  setNewPlOpen(false);
                }}
              >
                <div className="yt-field">
                  <label>Name</label>
                  <input
                    className="yt-input"
                    placeholder="Enter playlist name…"
                    value={plTitle}
                    onChange={(e) => setPlTitle(e.target.value)}
                    autoFocus
                  />
                </div>
                <div className="yt-field">
                  <label>Privacy</label>
                  <select className="yt-select" value={plVis} onChange={(e) => setPlVis(e.target.value as 'public' | 'unlisted' | 'private')}>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="public">Public</option>
                  </select>
                </div>
                <button type="submit" className="yt-pill-btn primary" style={{ width: '100%', justifyContent: 'center' }}>
                  Create
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Real Video Upload Studio Modal */}
      {createModalOpen && (
        <div
          className="yt-modal-backdrop"
          onClick={() => {
            if (!publishing) {
              clearUploadForm();
              setCreateModalOpen(false);
            }
          }}
        >
          <div className="yt-modal yt-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="yt-modal-head">
              <h3>Upload real video</h3>
              <button
                className="yt-icon-btn"
                disabled={publishing}
                onClick={() => {
                  clearUploadForm();
                  setCreateModalOpen(false);
                }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <button
                type="button"
                className={`yt-chip ${sourceMode === 'file' ? 'active' : ''}`}
                onClick={() => setSourceMode('file')}
              >
                Upload video file
              </button>
              <button
                type="button"
                className={`yt-chip ${sourceMode === 'url' ? 'active' : ''}`}
                onClick={() => setSourceMode('url')}
              >
                Direct video URL
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!upTitle.trim()) {
                  setUploadError('Please enter a video title.');
                  return;
                }
                if (sourceMode === 'file' && !videoFile) {
                  setUploadError('Please choose a video file from your computer.');
                  return;
                }
                if (sourceMode === 'url' && !upUrl.trim()) {
                  setUploadError('Please paste a direct MP4/WebM video URL.');
                  return;
                }
                setUploadError('');
                setPublishing(true);
                try {
                  const created = await uploadVideo({
                    title: upTitle,
                    description: upDesc,
                    category: upCat,
                    tags: upTags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    isShort: upShort,
                    videoFile: sourceMode === 'file' ? videoFile : null,
                    videoUrl: sourceMode === 'url' ? upUrl.trim() : undefined,
                    thumbnailFile: thumbFile,
                    chapters: parseChaptersText(upChapters),
                    onProgress: setUploadPct,
                  });
                  clearUploadForm();
                  setCreateModalOpen(false);
                  navigate(created.isShort ? `/shorts/${created.id}` : `/watch?v=${created.id}`);
                } catch (err) {
                  setUploadError(
                    err instanceof Error ? err.message : 'Upload failed. Please try again.'
                  );
                  setPublishing(false);
                }
              }}
            >
              {sourceMode === 'file' ? (
                <div className="yt-field">
                  <div
                    className={`yt-dropzone ${dragOver ? 'over' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      handleSelectVideoFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => videoInputRef.current?.click()}
                  >
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/*,.mkv,.avi,.mov,.flv,.wmv,.m4v,.3gp,.ts,.mpg,.mpeg,.ogv"
                      hidden
                      onChange={(e) => handleSelectVideoFile(e.target.files?.[0])}
                    />
                    {videoFile ? (
                      <div style={{ width: '100%' }}>
                        <video
                          src={videoPreviewUrl}
                          controls
                          onClick={(e) => e.stopPropagation()}
                          style={{ width: '100%', maxHeight: 200, borderRadius: 10, background: '#000', marginBottom: 8 }}
                        />
                        <div className="yt-row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                          <span className="yt-row" style={{ gap: 6, minWidth: 0 }}>
                            <Film size={16} />
                            <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {videoFile.name}
                            </strong>
                          </span>
                          <span style={{ color: 'var(--yt-text-secondary)', flexShrink: 0 }}>
                            {formatBytes(videoFile.size)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="yt-dropzone-icon">
                          <Upload size={28} />
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 15 }}>Drag and drop video file to upload</div>
                        <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginTop: 4 }}>
                          Any format (MP4, MKV, AVI, MOV, WebM, FLV, WMV) • Shared with all viewers
                        </div>
                        <button type="button" className="yt-pill-btn primary" style={{ marginTop: 14 }}>
                          Select file
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="yt-field">
                  <label>Direct video URL (MP4 / WebM / OGG)</label>
                  <input
                    className="yt-input"
                    type="url"
                    placeholder="https://example.com/my-video.mp4"
                    value={upUrl}
                    onChange={(e) => setUpUrl(e.target.value)}
                  />
                </div>
              )}

              <div className="yt-field">
                <label>Title (required)</label>
                <input
                  className="yt-input"
                  placeholder="Add a title that describes your video"
                  value={upTitle}
                  onChange={(e) => setUpTitle(e.target.value)}
                  required
                />
              </div>

              <div className="yt-field">
                <label>Description</label>
                <textarea
                  className="yt-textarea"
                  rows={3}
                  placeholder="Tell viewers about your video"
                  value={upDesc}
                  onChange={(e) => setUpDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="yt-field">
                  <label>Category</label>
                  <select className="yt-select" value={upCat} onChange={(e) => setUpCat(e.target.value)}>
                    {CATEGORIES.filter((c) => c !== 'All' && c !== 'Recently uploaded' && c !== 'New to you').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="yt-field">
                  <label>Tags (comma-separated)</label>
                  <input
                    className="yt-input"
                    placeholder="tutorial, vlog, music"
                    value={upTags}
                    onChange={(e) => setUpTags(e.target.value)}
                  />
                </div>
              </div>

              <div className="yt-field">
                <label>Thumbnail (optional — auto-captured from video frame if empty)</label>
                <div className="yt-row" style={{ gap: 12 }}>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handleSelectThumbFile(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    className="yt-pill-btn"
                    onClick={() => thumbInputRef.current?.click()}
                  >
                    <ImageIcon size={16} />
                    {thumbFile ? 'Change thumbnail' : 'Upload thumbnail image'}
                  </button>
                  {thumbPreviewUrl && (
                    <img
                      src={thumbPreviewUrl}
                      alt="Thumbnail preview"
                      style={{ height: 42, aspectRatio: '16/9', objectFit: 'cover', borderRadius: 6 }}
                    />
                  )}
                </div>
              </div>

              <div className="yt-field">
                <label>Chapters (optional — one per line, e.g. “0:00 Intro”)</label>
                <textarea
                  className="yt-textarea"
                  rows={2}
                  placeholder={'0:00 Introduction\n1:15 Main Topic'}
                  value={upChapters}
                  onChange={(e) => setUpChapters(e.target.value)}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={upShort} onChange={(e) => setUpShort(e.target.checked)} />
                Publish as a vertical Short (auto-checked for portrait videos)
              </label>

              {uploadError && (
                <div style={{ color: '#ff5577', fontSize: 13, marginBottom: 12 }}>{uploadError}</div>
              )}

              {publishing && (
                <div style={{ marginBottom: 14 }}>
                  <div className="yt-row" style={{ justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span>Uploading video…</span>
                    <strong>{uploadPct}%</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--yt-bg-surface)', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${uploadPct}%`,
                        background: '#FF0033',
                        transition: 'width 150ms ease',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="yt-pill-btn"
                  disabled={publishing}
                  onClick={() => {
                    clearUploadForm();
                    setCreateModalOpen(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="yt-pill-btn primary" disabled={publishing}>
                  {publishing ? 'Saving video…' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Real Channel / Profile Modal */}
      {profileModalOpen && myChannel && (
        <div className="yt-modal-backdrop" onClick={() => setProfileModalOpen(false)}>
          <div className="yt-modal yt-modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="yt-modal-head">
              <h3>Edit channel profile</h3>
              <button className="yt-icon-btn" onClick={() => setProfileModalOpen(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingProfile(true);
                await updateChannelProfile({
                  channelId: myChannel.id,
                  name: chName,
                  handle: chHandle,
                  description: chBio,
                  avatarFile: chAvatarFile,
                  bannerFile: chBannerFile,
                });
                setSavingProfile(false);
                setProfileModalOpen(false);
              }}
            >
              <div className="yt-field">
                <label>Channel banner</label>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: 110,
                    borderRadius: 12,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: 'var(--yt-bg-surface)',
                  }}
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {chBannerPreview && (
                    <img src={chBannerPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(0,0,0,0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <span
                      style={{
                        background: 'rgba(15,15,15,0.82)',
                        backdropFilter: 'blur(8px)',
                        color: '#fff',
                        padding: '8px 14px',
                        borderRadius: 999,
                        fontSize: 13,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        border: '1px solid rgba(255,255,255,0.18)',
                      }}
                    >
                      <ImageIcon size={16} /> Click to upload banner image
                    </span>
                  </div>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setChBannerFile(f);
                      setChBannerPreview(URL.createObjectURL(f));
                    }}
                  />
                </div>
              </div>

              <div className="yt-row" style={{ gap: 16, marginBottom: 16 }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    position: 'relative',
                    flexShrink: 0,
                  }}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {chAvatarPreview && (
                    <img src={chAvatarPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setChAvatarFile(f);
                      setChAvatarPreview(URL.createObjectURL(f));
                    }}
                  />
                </div>
                <button type="button" className="yt-pill-btn" onClick={() => avatarInputRef.current?.click()}>
                  <ImageIcon size={16} /> Upload avatar photo
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="yt-field">
                  <label>Channel name</label>
                  <input className="yt-input" value={chName} onChange={(e) => setChName(e.target.value)} required />
                </div>
                <div className="yt-field">
                  <label>Handle (without @)</label>
                  <input className="yt-input" value={chHandle} onChange={(e) => setChHandle(e.target.value)} required />
                </div>
              </div>

              <div className="yt-field">
                <label>Channel description</label>
                <textarea className="yt-textarea" rows={3} value={chBio} onChange={(e) => setChBio(e.target.value)} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }}>
                <button
                  type="button"
                  className="yt-pill-btn"
                  style={{ color: '#ff5577' }}
                  onClick={async () => {
                    if (window.confirm('Delete ALL uploaded videos, images, comments, playlists, and history from this browser?')) {
                      await resetAllData();
                      setProfileModalOpen(false);
                      navigate('/');
                    }
                  }}
                >
                  <Trash2 size={15} /> Reset all data
                </button>
                <div className="yt-row">
                  <button type="button" className="yt-pill-btn" onClick={() => setProfileModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="yt-pill-btn primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="yt-toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="yt-toast">
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
};
