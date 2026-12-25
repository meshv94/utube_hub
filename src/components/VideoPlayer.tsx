import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  Volume2,
  Volume1,
  VolumeX,
  Subtitles,
  Settings,
  RectangleHorizontal,
  Maximize,
  Minimize,
  PictureInPicture2,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import type { Video } from '../types';
import { useApp } from '../context/AppContext';
import { formatTime } from '../utils/format';

interface VideoPlayerProps {
  video: Video;
  nextVideo?: Video;
  theater: boolean;
  onToggleTheater: () => void;
  onOpenChapters: () => void;
  onPlayNext: () => void;
  onMinimize: (currentTime: number, paused: boolean) => void;
  seekRequest?: { sec: number; seq: number } | null;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  nextVideo,
  theater,
  onToggleTheater,
  onOpenChapters,
  onPlayNext,
  onMinimize,
  seekRequest,
}) => {
  const {
    autoplay,
    toggleAutoplay,
    ambientMode,
    toggleAmbientMode,
    recordHistory,
    incrementView,
    resolveMediaUrl,
    resolveDownloadUrl,
    resolveThumbUrl,
    showToast,
    theme,
  } = useApp();
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekWrapRef = useRef<HTMLDivElement>(null);
  const viewedRef = useRef<string | null>(null);
  const mediaSrc = resolveMediaUrl(video);
  const downloadSrc = resolveDownloadUrl(video);
  const posterSrc = resolveThumbUrl(video);
  const [codecError, setCodecError] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSec || 0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(Boolean(video.captions?.length));
  const [playbackRate, setPlaybackRate] = useState(1);
  const [quality, setQuality] = useState('1080p HD');
  const [loop, setLoop] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [feedbackIcon, setFeedbackIcon] = useState<'play' | 'pause' | null>(null);
  const [hoverSec, setHoverSec] = useState<number | null>(null);
  const [hoverPct, setHoverPct] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  const hideTimer = useRef<number | null>(null);

  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 2800);
  }, []);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setCountdown(null);
    setSettingsOpen(false);
    setCodecError(false);
    setCaptionsOn(Boolean(video.captions?.length));
    const el = videoRef.current;
    if (el) {
      el.currentTime = 0;
      el.playbackRate = playbackRate;
      el.volume = volume;
      el.muted = muted;
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
    recordHistory(video.id, 0);
    if (viewedRef.current !== video.id) {
      viewedRef.current = video.id;
      incrementView(video.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, mediaSrc]);

  useEffect(() => {
    if (seekRequest && videoRef.current) {
      videoRef.current.currentTime = seekRequest.sec;
      setCurrentTime(seekRequest.sec);
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPlaying(true);
      }
      bumpControls();
    }
  }, [seekRequest, bumpControls]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      onPlayNext();
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, onPlayNext]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    setCountdown(null);
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
      setFeedbackIcon('play');
    } else {
      el.pause();
      setPlaying(false);
      setFeedbackIcon('pause');
    }
    window.setTimeout(() => setFeedbackIcon(null), 420);
    bumpControls();
  }, [bumpControls]);

  const toggleMute = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    const next = !muted;
    el.muted = next;
    setMuted(next);
  }, [muted]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      stageRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Keyboard shortcuts matching real YouTube
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const active = document.activeElement as HTMLElement | null;
      const isTyping = (el: HTMLElement | null) =>
        Boolean(
          el &&
            (['input', 'textarea', 'select'].includes(el.tagName?.toLowerCase()) ||
              el.isContentEditable ||
              el.getAttribute('role') === 'textbox')
        );
      if (isTyping(target) || isTyping(active)) return;
      const el = videoRef.current;
      if (!el) return;

      const k = e.key.toLowerCase();
      if (k === 'k' || e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (k === 'm') {
        toggleMute();
      } else if (k === 'j') {
        el.currentTime = Math.max(0, el.currentTime - 10);
        bumpControls();
      } else if (k === 'l') {
        el.currentTime = Math.min(el.duration || duration, el.currentTime + 10);
        bumpControls();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - 5);
        bumpControls();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        el.currentTime = Math.min(el.duration || duration, el.currentTime + 5);
        bumpControls();
      } else if (k === 'c') {
        setCaptionsOn((v) => !v);
      } else if (k === 't') {
        onToggleTheater();
      } else if (k === 'f') {
        toggleFullscreen();
      } else if (k === 'i') {
        onMinimize(el.currentTime, el.paused);
      } else if (e.key >= '0' && e.key <= '9') {
        el.currentTime = ((el.duration || duration) * Number(e.key)) / 10;
        bumpControls();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, toggleMute, toggleFullscreen, onToggleTheater, onMinimize, duration, bumpControls]);

  const chapters = useMemo(() => {
    if (video.chapters?.length) return video.chapters;
    return [{ title: video.title.slice(0, 26), startSec: 0 }];
  }, [video.chapters, video.title]);

  const totalDur = duration || video.durationSec || 1;
  const segments = useMemo(() => {
    return chapters.map((ch, i) => {
      const end = i < chapters.length - 1 ? chapters[i + 1].startSec : totalDur;
      const startPct = (ch.startSec / totalDur) * 100;
      const widthPct = Math.max(1, ((end - ch.startSec) / totalDur) * 100);
      return { ...ch, endSec: end, startPct, widthPct };
    });
  }, [chapters, totalDur]);

  const activeChapter = useMemo(() => {
    let cur = chapters[0];
    for (const ch of chapters) {
      if (currentTime >= ch.startSec) cur = ch;
    }
    return cur;
  }, [chapters, currentTime]);

  const activeCaption = useMemo(() => {
    if (!captionsOn || !video.captions?.length) return null;
    return video.captions.find((c) => currentTime >= c.startSec && currentTime <= c.endSec)?.text ?? null;
  }, [captionsOn, video.captions, currentTime]);

  const hoveredChapter = useMemo(() => {
    if (hoverSec === null) return null;
    let cur = chapters[0];
    for (const ch of chapters) {
      if (hoverSec >= ch.startSec) cur = ch;
    }
    return cur.title;
  }, [hoverSec, chapters]);

  const seekFromClientX = useCallback(
    (clientX: number, commit: boolean) => {
      const rect = seekWrapRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const sec = pct * totalDur;
      setHoverPct(pct * 100);
      setHoverSec(sec);
      if (commit && videoRef.current) {
        videoRef.current.currentTime = sec;
        setCurrentTime(sec);
      }
    },
    [totalDur]
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => seekFromClientX(e.clientX, true);
    const onUp = () => setDragging(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragging, seekFromClientX]);

  const progressPct = Math.min(100, (currentTime / totalDur) * 100);
  const ambientBg =
    video.ambientColors && theme === 'dark' && ambientMode
      ? `radial-gradient(circle at 25% 40%, ${video.ambientColors[0]}, transparent 55%), radial-gradient(circle at 75% 60%, ${video.ambientColors[1]}, transparent 55%)`
      : 'none';

  return (
    <div className="yt-player-ambient">
      {theme === 'dark' && ambientMode && !theater && (
        <div className="yt-ambient-glow" style={{ background: ambientBg }} aria-hidden="true" />
      )}

      <div
        ref={stageRef}
        className={`yt-player-stage ${controlsVisible || !playing ? 'controls-visible' : ''} ${isFullscreen ? 'fullscreen' : ''}`}
        onMouseMove={bumpControls}
        onMouseLeave={() => setControlsVisible(false)}
      >
        <video
          ref={videoRef}
          className="yt-player-video"
          src={mediaSrc}
          poster={posterSrc}
          playsInline
          loop={loop}
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || video.durationSec || 0)}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentTime(el.currentTime);
            if (el.buffered.length > 0) setBufferedEnd(el.buffered.end(el.buffered.length - 1));
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            if (mediaSrc) setCodecError(true);
          }}
          onEnded={() => {
            setPlaying(false);
            if (autoplay && nextVideo && !loop) setCountdown(5);
          }}
        />

        {(codecError || video.transcoding) && (
          <div className="yt-autoplay-overlay" style={{ background: 'rgba(0,0,0,0.88)' }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>
              {video.transcoding
                ? 'Converting video format on your PC server…'
                : `Format (${video.originalFormat || 'codec'}) cannot be decoded directly by this browser`}
            </div>
            <p style={{ fontSize: 13, color: '#bbb', maxWidth: 440 }}>
              {video.transcoding
                ? 'FFmpeg is transcoding this file to MP4 (H.264/AAC) for universal browser streaming. It will refresh automatically once ready.'
                : 'Install FFmpeg on the PC server to auto-transcode MKV/AVI/FLV/WMV/MOV into streamable MP4, or download the original file to watch in VLC.'}
            </p>
            {downloadSrc && (
              <a href={downloadSrc} className="yt-pill-btn primary" download>
                Download original {video.originalFormat ? `(.${video.originalFormat.toLowerCase()})` : 'file'}
              </a>
            )}
          </div>
        )}

        {feedbackIcon && (
          <div className="yt-player-big-feedback" key={`${feedbackIcon}-${Date.now()}`}>
            {feedbackIcon === 'play' ? <Play size={30} fill="#fff" /> : <Pause size={30} fill="#fff" />}
          </div>
        )}

        {activeCaption && <div className="yt-captions-overlay">{activeCaption}</div>}

        {countdown !== null && nextVideo && (
          <div className="yt-autoplay-overlay">
            <div style={{ fontSize: 14, color: '#bbb' }}>Up next in {countdown}s</div>
            <img
              src={resolveThumbUrl(nextVideo)}
              alt=""
              style={{ width: 220, aspectRatio: '16/9', borderRadius: 10, objectFit: 'cover' }}
            />
            <div style={{ fontSize: 16, fontWeight: 700, maxWidth: 340 }}>{nextVideo.title}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="yt-pill-btn" onClick={() => setCountdown(null)}>
                Cancel
              </button>
              <button className="yt-pill-btn primary" onClick={onPlayNext}>
                Play now
              </button>
            </div>
          </div>
        )}

        <div className="yt-player-gradient" />

        {/* 2025/2026 YouTube "Delhi" Frosted-Pill Player Controls */}
        <div className="yt-player-controls" onClick={(e) => e.stopPropagation()}>
          {/* Segmented Chapter Seek Bar */}
          <div
            ref={seekWrapRef}
            className={`yt-seek-wrap ${dragging ? 'dragging' : ''}`}
            role="slider"
            aria-label="Seek slider"
            aria-valuemin={0}
            aria-valuemax={Math.round(totalDur)}
            aria-valuenow={Math.round(currentTime)}
            onPointerMove={(e) => seekFromClientX(e.clientX, false)}
            onPointerLeave={() => setHoverSec(null)}
            onPointerDown={(e) => {
              setDragging(true);
              seekFromClientX(e.clientX, true);
            }}
          >
            <div className="yt-seek-track">
              {segments.map((seg) => {
                const segLen = Math.max(1, seg.endSec - seg.startSec);
                const fillPct = Math.max(0, Math.min(100, ((currentTime - seg.startSec) / segLen) * 100));
                const bufPct = Math.max(0, Math.min(100, ((bufferedEnd - seg.startSec) / segLen) * 100));
                return (
                  <div key={seg.startSec} className="yt-seek-seg" style={{ width: `${seg.widthPct}%` }}>
                    <div className="yt-seek-seg-buf" style={{ width: `${bufPct}%` }} />
                    <div className="yt-seek-seg-fill" style={{ width: `${fillPct}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="yt-seek-thumb" style={{ left: `${progressPct}%` }} />
            {hoverSec !== null && (
              <div className="yt-seek-tooltip" style={{ left: `${Math.max(8, Math.min(92, hoverPct))}%` }}>
                {video.chapters?.length && hoveredChapter && (
                  <div style={{ fontSize: 11, opacity: 0.85, marginBottom: 2 }}>{hoveredChapter}</div>
                )}
                <div>{formatTime(hoverSec)}</div>
              </div>
            )}
          </div>

          <div className="yt-delhi-row">
            {/* Left Frosted Pills */}
            <div className="yt-delhi-group">
              <div className="yt-delhi-pill">
                <button
                  className="yt-delhi-btn"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause (k)' : 'Play (k)'}
                  title={playing ? 'Pause (k)' : 'Play (k)'}
                >
                  {playing ? <Pause size={20} fill="#fff" /> : <Play size={20} fill="#fff" />}
                </button>
                {nextVideo && (
                  <button
                    className="yt-delhi-btn"
                    onClick={onPlayNext}
                    aria-label="Next video"
                    title="Next video"
                  >
                    <SkipForward size={18} fill="#fff" />
                  </button>
                )}
                <div className="yt-vol-wrap">
                  <button
                    className="yt-delhi-btn"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute (m)' : 'Mute (m)'}
                    title={muted ? 'Unmute (m)' : 'Mute (m)'}
                  >
                    {muted || volume === 0 ? (
                      <VolumeX size={19} />
                    ) : volume < 0.5 ? (
                      <Volume1 size={19} />
                    ) : (
                      <Volume2 size={19} />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    aria-label="Volume"
                    className="yt-vol-slider"
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      setMuted(val === 0);
                      if (videoRef.current) {
                        videoRef.current.volume = val;
                        videoRef.current.muted = val === 0;
                      }
                    }}
                  />
                </div>
              </div>

              <div className="yt-delhi-pill">
                <span className="yt-delhi-time">
                  {video.isLive ? (
                    <span className="yt-row" style={{ gap: 6 }}>
                      <span className="yt-live-dot-sm" /> Live
                    </span>
                  ) : (
                    `${formatTime(currentTime)} / ${formatTime(totalDur)}`
                  )}
                </span>
              </div>

              {video.chapters?.length ? (
                <button className="yt-delhi-chapter-btn" onClick={onOpenChapters} title="View chapters">
                  <span>{activeChapter.title}</span>
                  <ChevronRight size={15} />
                </button>
              ) : null}
            </div>

            {/* Right Frosted Pills */}
            <div className="yt-delhi-group">
              <div className="yt-delhi-pill">
                <button
                  className="yt-delhi-btn"
                  style={{ width: 'auto', padding: '0 4px' }}
                  onClick={toggleAutoplay}
                  aria-label={autoplay ? 'Autoplay is on' : 'Autoplay is off'}
                  title={autoplay ? 'Autoplay is on' : 'Autoplay is off'}
                >
                  <span className={`yt-autoplay-switch ${autoplay ? 'on' : ''}`} />
                </button>
                <button
                  className={`yt-delhi-btn ${captionsOn ? 'pressed' : ''}`}
                  aria-pressed={captionsOn}
                  aria-label="Subtitles/closed captions (c)"
                  title="Subtitles/closed captions (c)"
                  onClick={() => {
                    setCaptionsOn((v) => !v);
                    showToast(!captionsOn ? 'Captions turned on' : 'Captions turned off');
                  }}
                >
                  <Subtitles size={19} />
                </button>
                <button
                  className="yt-delhi-btn"
                  aria-label="Settings"
                  title="Settings"
                  onClick={() => setSettingsOpen((v) => !v)}
                >
                  <Settings size={19} />
                </button>
                <button
                  className="yt-delhi-btn"
                  aria-label="Miniplayer (i)"
                  title="Miniplayer (i)"
                  onClick={() => onMinimize(currentTime, !playing)}
                >
                  <PictureInPicture2 size={18} />
                </button>
                <button
                  className="yt-delhi-btn"
                  aria-label="Theater mode (t)"
                  title="Theater mode (t)"
                  onClick={onToggleTheater}
                >
                  <RectangleHorizontal size={19} />
                </button>
                <button
                  className="yt-delhi-btn"
                  aria-label="Full screen (f)"
                  title="Full screen (f)"
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Popover */}
        {settingsOpen && (
          <div className="yt-player-settings-pop" onClick={(e) => e.stopPropagation()}>
            <button className="yt-player-settings-row" onClick={toggleAmbientMode}>
              <span>Ambient mode</span>
              <span style={{ color: ambientMode ? '#3ea6ff' : '#aaa' }}>{ambientMode ? 'On' : 'Off'}</span>
            </button>
            <button
              className="yt-player-settings-row"
              onClick={() => setLoop((v) => !v)}
            >
              <span className="yt-row"><RotateCcw size={14} /> Loop video</span>
              <span style={{ color: loop ? '#3ea6ff' : '#aaa' }}>{loop ? 'On' : 'Off'}</span>
            </button>
            <div style={{ height: 1, background: 'rgba(255,255,255,0.12)', margin: '4px 0' }} />
            <div style={{ padding: '4px 14px', fontSize: 11, color: '#aaa' }}>Playback speed</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 12px 8px' }}>
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setPlaybackRate(r);
                    if (videoRef.current) videoRef.current.playbackRate = r;
                  }}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    background: playbackRate === r ? '#fff' : 'rgba(255,255,255,0.12)',
                    color: playbackRate === r ? '#0f0f0f' : '#fff',
                    fontWeight: 600,
                  }}
                >
                  {r === 1 ? 'Normal' : `${r}x`}
                </button>
              ))}
            </div>
            <div style={{ padding: '4px 14px', fontSize: 11, color: '#aaa' }}>Quality</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 12px 8px' }}>
              {['Auto', '4K', '1080p HD', '720p', '480p'].map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setQuality(q);
                    showToast(`Quality set to ${q}`);
                    setSettingsOpen(false);
                  }}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    background: quality === q ? '#fff' : 'rgba(255,255,255,0.12)',
                    color: quality === q ? '#0f0f0f' : '#fff',
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
