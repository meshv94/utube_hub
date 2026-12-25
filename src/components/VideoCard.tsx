import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  MoreVertical,
  Clock,
  ListPlus,
  Share2,
  Radio,
  ListVideo,
  Bookmark,
  Trash2,
} from 'lucide-react';
import type { Video } from '../types';
import { useApp } from '../context/AppContext';
import { makeSvgThumb } from '../utils/format';

interface VideoCardProps {
  video: Video;
  variant?: 'grid' | 'compact' | 'search';
  hideAvatar?: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, variant = 'grid', hideAvatar = false }) => {
  const {
    getChannel,
    toggleSaveToPlaylist,
    setSaveModalVideoId,
    setShareModalVideo,
    addToQueue,
    deleteVideo,
    resolveThumbUrl,
    resolveChannelAvatar,
  } = useApp();
  const channel = getChannel(video.channelId);
  const [hovered, setHovered] = useState(false);
  const [previewPct, setPreviewPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const resolvedThumb = resolveThumbUrl(video);
  const [imgSrc, setImgSrc] = useState(resolvedThumb);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgSrc(resolvedThumb);
  }, [resolvedThumb]);

  useEffect(() => {
    if (!hovered) {
      setPreviewPct(0);
      return;
    }
    const id = window.setInterval(() => {
      setPreviewPct((p) => (p >= 100 ? 0 : p + 4));
    }, 120);
    return () => window.clearInterval(id);
  }, [hovered]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  const watchUrl = video.isShort ? `/shorts/${video.id}` : `/watch?v=${video.id}`;
  const fallbackThumb = () =>
    setImgSrc(
      makeSvgThumb(
        video.title,
        channel?.name ?? video.category,
        video.ambientColors?.[0] ?? '#1e293b',
        video.ambientColors?.[1] ?? '#0f172a'
      )
    );

  const thumbNode = (
    <Link to={watchUrl} className={`yt-thumb-box ${variant !== 'grid' ? 'compact' : ''}`}>
      <img src={imgSrc} alt={video.title} className="yt-thumb-img" loading="lazy" onError={fallbackThumb} />
      {video.isNew && !video.isLive && <span className="yt-thumb-badge-new">New</span>}
      {video.isLive ? (
        <span className="yt-thumb-badge live">
          <Radio size={12} /> LIVE
        </span>
      ) : video.courseLessons ? (
        <span className="yt-thumb-badge">
          <ListVideo size={12} /> {video.courseLessons} lessons
        </span>
      ) : (
        <span className="yt-thumb-badge">{video.durationText}</span>
      )}
      <div className="yt-thumb-hover-pills">
        <button
          type="button"
          className="yt-thumb-action-btn"
          title="Watch later"
          onClick={(e) => {
            e.preventDefault();
            toggleSaveToPlaylist('WL', video.id);
          }}
        >
          <Clock size={15} />
        </button>
        <button
          type="button"
          className="yt-thumb-action-btn"
          title="Add to queue"
          onClick={(e) => {
            e.preventDefault();
            addToQueue(video.id);
          }}
        >
          <ListPlus size={15} />
        </button>
      </div>
      {hovered && !video.isLive && (
        <div className="yt-thumb-preview-bar">
          <div className="yt-thumb-preview-fill" style={{ width: `${previewPct}%` }} />
        </div>
      )}
    </Link>
  );

  const menuNode = (
    <div className="yt-menu-wrap" ref={menuRef}>
      <button
        className={`yt-card-menu-btn ${menuOpen ? 'open' : ''}`}
        aria-label="More actions"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMenuOpen((v) => !v);
        }}
      >
        <MoreVertical size={18} />
      </button>
      {menuOpen && (
        <div className="yt-popover" style={{ minWidth: 210 }}>
          <button
            className="yt-popover-item"
            onClick={() => {
              setMenuOpen(false);
              addToQueue(video.id);
            }}
          >
            <ListPlus size={17} /> Add to queue
          </button>
          <button
            className="yt-popover-item"
            onClick={() => {
              setMenuOpen(false);
              toggleSaveToPlaylist('WL', video.id);
            }}
          >
            <Clock size={17} /> Save to Watch later
          </button>
          <button
            className="yt-popover-item"
            onClick={() => {
              setMenuOpen(false);
              setSaveModalVideoId(video.id);
            }}
          >
            <Bookmark size={17} /> Save to playlist
          </button>
          <button
            className="yt-popover-item"
            onClick={() => {
              setMenuOpen(false);
              setShareModalVideo(video);
            }}
          >
            <Share2 size={17} /> Share
          </button>
          <div className="yt-popover-divider" />
          <button
            className="yt-popover-item"
            style={{ color: '#ff5577' }}
            onClick={() => {
              setMenuOpen(false);
              if (window.confirm(`Delete "${video.title}"?`)) {
                deleteVideo(video.id);
              }
            }}
          >
            <Trash2 size={17} /> Delete video
          </button>
        </div>
      )}
    </div>
  );

  if (variant === 'compact') {
    return (
      <article
        className="yt-compact-card"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {video.courseLessons ? <div className="yt-thumb-stack-wrap">{thumbNode}</div> : thumbNode}
        <div className="yt-compact-meta">
          <Link to={watchUrl} className="yt-compact-title" title={video.title}>
            {video.title}
          </Link>
          {channel && (
            <Link to={`/@${channel.handle}`} className="yt-compact-sub">
              <span>{channel.name}</span>
              {channel.verified && <CheckCircle2 size={12} className="yt-verified-icon" />}
            </Link>
          )}
          <div className="yt-compact-sub">
            {video.viewsText} • {video.publishedAt}
          </div>
          {video.courseLessons && (
            <Link
              to={`/playlist?list=${video.playlistId ?? 'pl-sigma'}`}
              style={{ fontSize: 12, color: 'var(--yt-text-secondary)', fontWeight: 500, marginTop: 2, display: 'block' }}
            >
              View full course
            </Link>
          )}
        </div>
        {menuNode}
      </article>
    );
  }

  if (variant === 'search') {
    return (
      <article
        className="yt-search-card"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {video.courseLessons ? <div className="yt-thumb-stack-wrap">{thumbNode}</div> : thumbNode}
        <div style={{ minWidth: 0 }}>
          <Link to={watchUrl} style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.35, display: 'block' }}>
            {video.title}
          </Link>
          <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginTop: 4 }}>
            {video.viewsText} • {video.publishedAt}
          </div>
          {channel && (
            <Link
              to={`/@${channel.handle}`}
              className="yt-row"
              style={{ marginTop: 12, fontSize: 13, color: 'var(--yt-text-secondary)' }}
            >
              <img src={resolveChannelAvatar(channel)} alt="" style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} />
              <span>{channel.name}</span>
              {channel.verified && <CheckCircle2 size={13} />}
            </Link>
          )}
          <p
            style={{
              fontSize: 13,
              color: 'var(--yt-text-secondary)',
              marginTop: 10,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {video.description}
          </p>
          <div className="yt-search-badges">
            {video.isNew && <span className="yt-inline-badge">New</span>}
            {video.is4K && <span className="yt-inline-badge">4K</span>}
            {video.hasCC && <span className="yt-inline-badge">CC</span>}
            {video.courseLessons && <span className="yt-inline-badge">Course</span>}
          </div>
        </div>
        {menuNode}
      </article>
    );
  }

  return (
    <article
      className="yt-card"
      style={
        video.ambientColors
          ? ({ '--card-hover-tint': `${video.ambientColors[0]}24` } as React.CSSProperties)
          : undefined
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {video.courseLessons ? <div className="yt-thumb-stack-wrap">{thumbNode}</div> : thumbNode}
      <div className="yt-card-body">
        {!hideAvatar && channel && (
          <Link to={`/@${channel.handle}`} aria-label={channel.name}>
            <img src={resolveChannelAvatar(channel)} alt={channel.name} className="yt-card-avatar" />
          </Link>
        )}
        <div className="yt-card-meta">
          <Link to={watchUrl} className="yt-card-title" title={video.title}>
            {video.title}
          </Link>
          {channel && (
            <div className="yt-card-sub">
              <Link to={`/@${channel.handle}`} className="yt-card-sub-link">
                {channel.name}
              </Link>
              {channel.verified && <CheckCircle2 size={13} className="yt-verified-icon" />}
            </div>
          )}
          <div className="yt-card-sub">
            {video.viewsText} • {video.publishedAt}
          </div>
        </div>
        {menuNode}
      </div>
    </article>
  );
};
