import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, Pause, X, Maximize2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Miniplayer: React.FC = () => {
  const { miniplayer, closeMiniplayer, getVideo, getChannel, resolveMediaUrl, resolveThumbUrl } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  const isWatch = location.pathname.startsWith('/watch');
  const video = miniplayer ? getVideo(miniplayer.videoId) : undefined;
  const channel = video ? getChannel(video.channelId) : undefined;

  useEffect(() => {
    if (!miniplayer || !videoRef.current || isWatch) return;
    videoRef.current.currentTime = miniplayer.currentTime || 0;
    if (!miniplayer.paused) {
      videoRef.current.play().catch(() => setPaused(true));
    } else {
      setPaused(true);
    }
  }, [miniplayer, isWatch]);

  if (!miniplayer || !video || isWatch) return null;

  const toggle = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  };

  return (
    <div className="yt-miniplayer" role="region" aria-label="Miniplayer">
      <div className="yt-miniplayer-video-wrap">
        <video
          ref={videoRef}
          src={resolveMediaUrl(video)}
          poster={resolveThumbUrl(video)}
          playsInline
          onClick={toggle}
        />
        <div className="yt-miniplayer-overlay">
          <button
            className="yt-icon-btn"
            style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}
            onClick={toggle}
            aria-label={paused ? 'Play' : 'Pause'}
          >
            {paused ? <Play size={20} fill="#fff" /> : <Pause size={20} fill="#fff" />}
          </button>
          <button
            className="yt-icon-btn"
            style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}
            onClick={() => {
              closeMiniplayer();
              navigate(`/watch?v=${video.id}`);
            }}
            aria-label="Expand player"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>
      <div className="yt-miniplayer-bar">
        <div style={{ minWidth: 0, cursor: 'pointer' }} onClick={() => { closeMiniplayer(); navigate(`/watch?v=${video.id}`); }}>
          <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {video.title}
          </div>
          <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)' }}>{channel?.name}</div>
        </div>
        <button className="yt-icon-btn" onClick={closeMiniplayer} aria-label="Close miniplayer">
          <X size={18} />
        </button>
      </div>
    </div>
  );
};
