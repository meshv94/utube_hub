import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Heart,
  Bookmark,
  MessageSquare,
  Share2,
  Repeat2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  X,
  Music2,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCount } from '../utils/format';

export const ShortsPage: React.FC = () => {
  const { id } = useParams();
  const {
    videos,
    getChannel,
    subscriptions,
    toggleSubscribe,
    likedVideos,
    toggleLikeVideo,
    setSaveModalVideoId,
    comments,
    addComment,
    setShareModalVideo,
    setCreateModalOpen,
    resolveMediaUrl,
    resolveThumbUrl,
    resolveChannelAvatar,
    showToast,
    user,
  } = useApp();

  const shorts = useMemo(() => {
    const all = videos.filter((v) => v.isShort);
    if (!id) return all;
    const idx = all.findIndex((s) => s.id === id);
    if (idx <= 0) return all;
    return [all[idx], ...all.slice(0, idx), ...all.slice(idx + 1)];
  }, [videos, id]);

  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(shorts.length - 1, nextIdx));
    setActiveIdx(clamped);
    const slide = containerRef.current?.children[clamped] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName?.toLowerCase() === 'input') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goTo(activeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goTo(activeIdx - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, shorts.length]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const h = el.clientHeight || 1;
    const idx = Math.round(el.scrollTop / h);
    if (idx !== activeIdx && idx >= 0 && idx < shorts.length) {
      setActiveIdx(idx);
    }
  };

  const activeComments = comments.filter((c) => c.videoId === commentsFor);

  if (shorts.length === 0) {
    return (
      <div className="yt-empty-state" style={{ paddingTop: 120 }}>
        <h3>No Shorts uploaded yet</h3>
        <p style={{ marginBottom: 18 }}>Upload a vertical video (portrait 9:16) and it will appear right here.</p>
        <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>
          Upload Short
        </button>
      </div>
    );
  }

  return (
    <div className="yt-shorts-page" ref={containerRef} onScroll={handleScroll}>
      {shorts.map((s, idx) => {
        const ch = getChannel(s.channelId);
        const sub = ch ? subscriptions.includes(ch.id) : false;
        const liked = likedVideos.includes(s.id);
        const paused = Boolean(pausedMap[s.id]);
        const isActive = idx === activeIdx;

        return (
          <section key={s.id} className="yt-short-slide">
            {/* 2026 3-Zone Desktop Left Metadata Column */}
            <div className="yt-short-meta-side">
              <Link
                to={`/results?search_query=${encodeURIComponent(s.category)}`}
                className="yt-chip yt-row"
                style={{ alignSelf: 'flex-start', gap: 6, height: 32 }}
              >
                <Search size={14} /> Search “{s.category}”
              </Link>
              {ch && (
                <div className="yt-short-channel-row" style={{ marginBottom: 0 }}>
                  <Link to={`/@${ch.handle}`} className="yt-row">
                    <img src={resolveChannelAvatar(ch)} alt={ch.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }} />
                    <span style={{ fontWeight: 700, fontSize: 14 }}>@{ch.handle}</span>
                  </Link>
                  <button
                    className={`yt-pill-btn ${sub ? '' : 'primary'}`}
                    style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => toggleSubscribe(ch.id)}
                  >
                    {sub ? 'Subscribed' : 'Subscribe'}
                  </button>
                </div>
              )}
              <div className="yt-short-caption" style={{ fontSize: 15 }}>{s.title}</div>
              <div className="yt-row" style={{ fontSize: 12, color: 'var(--yt-text-secondary)' }}>
                <Music2 size={13} />
                <span>Original audio • {ch?.name}</span>
              </div>
            </div>

            <div
              className="yt-short-frame"
              onClick={(e) => {
                const vid = (e.currentTarget.querySelector('video') as HTMLVideoElement | null);
                if (!vid) return;
                if (vid.paused) {
                  vid.play().catch(() => {});
                  setPausedMap((m) => ({ ...m, [s.id]: false }));
                } else {
                  vid.pause();
                  setPausedMap((m) => ({ ...m, [s.id]: true }));
                }
              }}
            >
              <video
                className="yt-short-video"
                src={resolveMediaUrl(s)}
                poster={resolveThumbUrl(s)}
                loop
                playsInline
                muted={muted}
                autoPlay={isActive && !paused}
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.duration) {
                    setProgressMap((m) => ({ ...m, [s.id]: (el.currentTime / el.duration) * 100 }));
                  }
                }}
              />

              <div className="yt-short-top-controls" onClick={(e) => e.stopPropagation()}>
                <button
                  className="yt-short-round-ctrl"
                  aria-label={paused ? 'Play' : 'Pause'}
                  onClick={() => setPausedMap((m) => ({ ...m, [s.id]: !paused }))}
                >
                  {paused ? <Play size={18} fill="#fff" /> : <Pause size={18} fill="#fff" />}
                </button>
                <button
                  className="yt-short-round-ctrl"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  onClick={() => setMuted((v) => !v)}
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
              </div>

              <div className="yt-short-bottom-overlay" onClick={(e) => e.stopPropagation()}>
                {ch && (
                  <div className="yt-short-channel-row">
                    <Link to={`/@${ch.handle}`} className="yt-row">
                      <img src={ch.avatar} alt={ch.name} style={{ width: 34, height: 34, borderRadius: '50%' }} />
                      <span style={{ fontWeight: 700, fontSize: 14 }}>@{ch.handle}</span>
                    </Link>
                    <button
                      className="yt-pill-btn primary"
                      style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                      onClick={() => toggleSubscribe(ch.id)}
                    >
                      {sub ? 'Subscribed' : 'Subscribe'}
                    </button>
                  </div>
                )}
                <div className="yt-short-caption">{s.title}</div>
                <div className="yt-row" style={{ marginTop: 8, fontSize: 12, opacity: 0.9 }}>
                  <Music2 size={13} />
                  <span>Original audio • {ch?.name}</span>
                </div>
              </div>

              <div className="yt-short-progress">
                <div className="yt-short-progress-fill" style={{ width: `${progressMap[s.id] ?? 0}%` }} />
              </div>
            </div>

            {/* Right Action Rail (2026 Heart Like + Comment + Save + Share + Remix) */}
            <div className="yt-short-rail">
              <div className="yt-short-rail-item">
                <button
                  className={`yt-short-rail-btn ${liked ? 'active' : ''}`}
                  style={liked ? { color: '#FF0033', background: 'rgba(255,0,51,0.16)' } : undefined}
                  aria-label="Like Short"
                  onClick={() => toggleLikeVideo(s.id)}
                >
                  <Heart size={22} fill={liked ? '#FF0033' : 'none'} />
                </button>
                <span>{formatCount(s.likes + (liked ? 1 : 0))}</span>
              </div>
              <div className="yt-short-rail-item">
                <button
                  className="yt-short-rail-btn"
                  aria-label="Comments"
                  onClick={() => setCommentsFor(commentsFor === s.id ? null : s.id)}
                >
                  <MessageSquare size={22} />
                </button>
                <span>{comments.filter((c) => c.videoId === s.id).length}</span>
              </div>
              <div className="yt-short-rail-item">
                <button
                  className="yt-short-rail-btn"
                  aria-label="Save Short"
                  onClick={() => setSaveModalVideoId(s.id)}
                >
                  <Bookmark size={21} />
                </button>
                <span>Save</span>
              </div>
              <div className="yt-short-rail-item">
                <button className="yt-short-rail-btn" aria-label="Share" onClick={() => setShareModalVideo(s)}>
                  <Share2 size={21} />
                </button>
                <span>Share</span>
              </div>
              <div className="yt-short-rail-item">
                <button
                  className="yt-short-rail-btn"
                  aria-label="Remix"
                  onClick={() => showToast('Remix studio opened (demo)')}
                >
                  <Repeat2 size={21} />
                </button>
                <span>Remix</span>
              </div>
            </div>

            {/* Slide-over Comments Drawer */}
            {commentsFor === s.id && (
              <div className="yt-shorts-drawer">
                <div className="yt-engagement-header">
                  <span>Comments ({activeComments.length})</span>
                  <button className="yt-icon-btn" onClick={() => setCommentsFor(null)}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
                  {activeComments.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--yt-text-secondary)', padding: 24 }}>
                      Be the first to comment on this Short!
                    </div>
                  ) : (
                    activeComments.map((c) => (
                      <div key={c.id} className="yt-comment-item">
                        <img src={c.avatar} alt="" style={{ width: 32, height: 32, borderRadius: '50%' }} />
                        <div>
                          <div className="yt-comment-meta">
                            <span className="yt-comment-author">{c.handle}</span>
                            <span className="yt-comment-time">{c.publishedAt}</span>
                          </div>
                          <div className="yt-comment-text">{c.text}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form
                  style={{ padding: 12, borderTop: '1px solid var(--yt-border)', display: 'flex', gap: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!commentInput.trim()) return;
                    addComment(s.id, commentInput);
                    setCommentInput('');
                  }}
                >
                  <img src={user.avatar} alt="" style={{ width: 30, height: 30, borderRadius: '50%' }} />
                  <input
                    className="yt-input"
                    placeholder="Add a comment…"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                  />
                  <button type="submit" className="yt-pill-btn primary">Post</button>
                </form>
              </div>
            )}
          </section>
        );
      })}

      {/* Floating Vertical Navigation Arrows */}
      {!commentsFor && (
      <div className="yt-shorts-nav-arrows">
        <button
          className="yt-short-rail-btn"
          aria-label="Previous Short"
          disabled={activeIdx === 0}
          style={{ opacity: activeIdx === 0 ? 0.35 : 1 }}
          onClick={() => goTo(activeIdx - 1)}
        >
          <ChevronUp size={24} />
        </button>
        <button
          className="yt-short-rail-btn"
          aria-label="Next Short"
          disabled={activeIdx >= shorts.length - 1}
          style={{ opacity: activeIdx >= shorts.length - 1 ? 0.35 : 1 }}
          onClick={() => goTo(activeIdx + 1)}
        >
          <ChevronDown size={24} />
        </button>
      </div>
      )}
    </div>
  );
};
