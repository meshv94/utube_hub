import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Bell,
  ThumbsUp,
  ThumbsDown,
  Share2,
  Download,
  Bookmark,
  MoreHorizontal,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Pin,
  Heart,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoPlayer } from '../components/VideoPlayer';
import { VideoCard } from '../components/VideoCard';
import { formatCount, formatTime } from '../utils/format';

export const WatchPage: React.FC = () => {
  const {
    videos,
    getVideo,
    getChannel,
    subscriptions,
    toggleSubscribe,
    likedVideos,
    dislikedVideos,
    toggleLikeVideo,
    toggleDislikeVideo,
    comments,
    addComment,
    deleteComment,
    addReply,
    likedComments,
    dislikedComments,
    toggleLikeComment,
    toggleDislikeComment,
    user,
    setShareModalVideo,
    setSaveModalVideoId,
    setCreateModalOpen,
    deleteVideo,
    resolveThumbUrl,
    resolveDownloadUrl,
    resolveChannelAvatar,
    openMiniplayer,
    showToast,
  } = useApp();

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const vidId = params.get('v') ?? '';
  const video = getVideo(vidId) ?? videos.find((v) => !v.isShort);
  const channel = video ? getChannel(video.channelId) : undefined;

  const [theater, setTheater] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [chaptersPanelOpen, setChaptersPanelOpen] = useState(false);
  const [sidebarChip, setSidebarChip] = useState<'All' | 'Channel' | 'Related'>('All');
  const [commentText, setCommentText] = useState('');
  const [commentFocused, setCommentFocused] = useState(false);
  const [commentSort, setCommentSort] = useState<'top' | 'new'>('top');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [seekReq, setSeekReq] = useState<{ sec: number; seq: number } | null>(null);

  const relatedVideos = useMemo(() => {
    if (!video) return [];
    const others = videos.filter((v) => v.id !== video.id && !v.isShort);
    if (sidebarChip === 'Channel') return others.filter((v) => v.channelId === video.channelId);
    if (sidebarChip === 'Related') return others.filter((v) => v.category === video.category);
    return others;
  }, [videos, video, sidebarChip]);

  const videoComments = useMemo(() => {
    if (!video) return [];
    const list = comments.filter((c) => c.videoId === video.id);
    if (commentSort === 'new') return [...list].sort((a, b) => b.timestamp - a.timestamp);
    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.likes - a.likes);
  }, [comments, video, commentSort]);

  if (!video) {
    return (
      <div className="yt-empty-state" style={{ paddingTop: 110 }}>
        <h3>No video selected</h3>
        <p style={{ marginBottom: 18 }}>Upload a real video from your device to start watching.</p>
        <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>
          Upload video
        </button>
      </div>
    );
  }

  const subscribed = channel ? subscriptions.includes(channel.id) : false;
  const liked = likedVideos.includes(video.id);
  const disliked = dislikedVideos.includes(video.id);

  const nextVideo = relatedVideos[0] ?? videos.find((v) => v.id !== video.id && !v.isShort);

  const seekTo = (sec: number) => {
    setSeekReq({ sec, seq: Date.now() });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`yt-watch-page ${theater ? 'theater' : ''}`}>
      {/* Theater Mode player spans both columns when toggled */}
      {theater && (
        <VideoPlayer
          video={video}
          nextVideo={nextVideo}
          theater={theater}
          onToggleTheater={() => setTheater((t) => !t)}
          onOpenChapters={() => setChaptersPanelOpen(true)}
          onPlayNext={() => nextVideo && navigate(`/watch?v=${nextVideo.id}`)}
          onMinimize={(sec, paused) => {
            openMiniplayer(video.id, sec, paused);
            navigate('/');
          }}
          seekRequest={seekReq}
        />
      )}

      <div className="yt-watch-primary">
        {!theater && (
          <VideoPlayer
            video={video}
            nextVideo={nextVideo}
            theater={theater}
            onToggleTheater={() => setTheater((t) => !t)}
            onOpenChapters={() => setChaptersPanelOpen(true)}
            onPlayNext={() => nextVideo && navigate(`/watch?v=${nextVideo.id}`)}
            onMinimize={(sec, paused) => {
              openMiniplayer(video.id, sec, paused);
              navigate('/');
            }}
            seekRequest={seekReq}
          />
        )}

        <h1 className="yt-watch-title">{video.title}</h1>

        {/* Channel Owner + Action Pills */}
        <div className="yt-watch-actions-row">
          <div className="yt-watch-owner">
            {channel && (
              <>
                <Link to={`/@${channel.handle}`}>
                  <img src={resolveChannelAvatar(channel)} alt={channel.name} className="yt-watch-owner-avatar" />
                </Link>
                <div className="yt-watch-owner-info">
                  <Link to={`/@${channel.handle}`} className="yt-watch-owner-name">
                    {channel.name}
                    {channel.verified && <CheckCircle2 size={14} className="yt-verified-icon" />}
                  </Link>
                  <span className="yt-watch-owner-subs">
                    {formatCount(channel.subscribers + (subscribed ? 1 : 0))} subscribers
                  </span>
                </div>
                <button
                  className="yt-pill-btn"
                  style={{ marginLeft: 8 }}
                  onClick={() => showToast(`Membership options for ${channel.name}`)}
                >
                  Join
                </button>
                <button
                  className={`yt-pill-btn ${subscribed ? '' : 'primary'}`}
                  onClick={() => toggleSubscribe(channel.id)}
                >
                  {subscribed && <Bell size={16} />}
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </>
            )}
          </div>

          <div className="yt-watch-btns">
            <div className="yt-segmented-pill">
              <button
                onClick={() => toggleLikeVideo(video.id)}
                aria-label="Like this video"
                aria-pressed={liked}
              >
                <ThumbsUp size={18} fill={liked ? 'currentColor' : 'none'} />
                <span>{formatCount(video.likes + (liked ? 1 : 0))}</span>
              </button>
              <span className="yt-seg-div" />
              <button
                onClick={() => toggleDislikeVideo(video.id)}
                aria-label="Dislike this video"
                aria-pressed={disliked}
              >
                <ThumbsDown size={18} fill={disliked ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button className="yt-pill-btn" onClick={() => setShareModalVideo(video)}>
              <Share2 size={18} /> Share
            </button>
            {resolveDownloadUrl(video) ? (
              <a className="yt-pill-btn" href={resolveDownloadUrl(video)!} download>
                <Download size={18} /> Download
              </a>
            ) : (
              <button
                className="yt-pill-btn"
                onClick={() => showToast('Download available when hosted on PC server')}
              >
                <Download size={18} /> Download
              </button>
            )}
            <button className="yt-pill-btn" onClick={() => setSaveModalVideoId(video.id)}>
              <Bookmark size={18} /> Save
            </button>
            <button
              className="yt-pill-btn"
              style={{ color: '#ff5577' }}
              onClick={async () => {
                if (window.confirm(`Delete "${video.title}"?`)) {
                  await deleteVideo(video.id);
                  navigate('/');
                }
              }}
              title="Delete video"
            >
              <Trash2 size={16} /> Delete
            </button>
            <button
              className="yt-icon-btn"
              style={{ background: 'var(--yt-bg-surface)', width: 36, height: 36 }}
              aria-label="More actions"
              onClick={() => setChaptersPanelOpen((v) => !v)}
              title="Toggle chapters"
            >
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>

        {/* Expandable Description Box */}
        <div
          className={`yt-desc-box ${descExpanded ? '' : 'collapsed'}`}
          onClick={() => {
            if (!descExpanded) setDescExpanded(true);
          }}
        >
          <div className="yt-desc-stats">
            <span>{video.viewsText}</span>
            <span>{video.publishedAt}</span>
            {video.tags.map((t) => (
              <span key={t} className="yt-desc-tag">{t}</span>
            ))}
          </div>
          <div
            className="yt-desc-body"
            style={
              descExpanded
                ? undefined
                : {
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }
            }
          >
            {video.description}
          </div>

          {descExpanded && video.chapters?.length ? (
            <div className="yt-desc-chapters">
              {video.chapters.map((ch) => (
                <button
                  key={ch.startSec}
                  className="yt-desc-chapter-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekTo(ch.startSec);
                  }}
                >
                  <span className="yt-chapter-time">{formatTime(ch.startSec)}</span>
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{ch.title}</span>
                </button>
              ))}
            </div>
          ) : null}

          <button
            style={{ fontWeight: 700, marginTop: 8, fontSize: 14 }}
            onClick={(e) => {
              e.stopPropagation();
              setDescExpanded((v) => !v);
            }}
          >
            {descExpanded ? 'Show less' : '…more'}
          </button>
        </div>

        {/* Comments Section */}
        <section className="yt-comments-section" aria-label="Comments">
          <div className="yt-comments-head">
            <span className="yt-comments-count">
              {videoComments.length} {videoComments.length === 1 ? 'Comment' : 'Comments'}
            </span>
            <button
              className="yt-row"
              style={{ fontWeight: 500, fontSize: 14 }}
              onClick={() => setCommentSort((s) => (s === 'top' ? 'new' : 'top'))}
            >
              <SlidersHorizontal size={18} />
              Sort by: {commentSort === 'top' ? 'Top comments' : 'Newest first'}
            </button>
          </div>

          <div className="yt-comment-composer">
            <img src={user.avatar} alt={user.name} className="yt-card-avatar" />
            <form
              className="yt-comment-input-wrap"
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentText.trim()) return;
                addComment(video.id, commentText);
                setCommentText('');
                setCommentFocused(false);
              }}
            >
              <input
                type="text"
                className="yt-comment-input"
                placeholder="Add a comment…"
                value={commentText}
                onFocus={() => setCommentFocused(true)}
                onChange={(e) => setCommentText(e.target.value)}
              />
              {commentFocused && (
                <div className="yt-comment-composer-actions">
                  <button
                    type="button"
                    className="yt-pill-btn"
                    onClick={() => {
                      setCommentText('');
                      setCommentFocused(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="yt-pill-btn primary"
                    disabled={!commentText.trim()}
                    style={{ opacity: commentText.trim() ? 1 : 0.45 }}
                  >
                    Comment
                  </button>
                </div>
              )}
            </form>
          </div>

          {videoComments.map((c) => {
            const cLiked = likedComments.includes(c.id);
            const cDisliked = dislikedComments.includes(c.id);
            const showReplies = Boolean(expandedThreads[c.id]);
            return (
              <div key={c.id} className="yt-comment-item">
                <img src={c.avatar} alt={c.author} className="yt-card-avatar" />
                <div className="yt-comment-body">
                  {c.pinned && (
                    <div className="yt-row" style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginBottom: 4 }}>
                      <Pin size={12} /> Pinned by {channel?.name}
                    </div>
                  )}
                  <div className="yt-comment-meta">
                    <span className={`yt-comment-author ${c.isChannelOwner ? 'owner' : ''}`}>
                      {c.handle}
                    </span>
                    <span className="yt-comment-time">{c.publishedAt}</span>
                  </div>
                  <div className="yt-comment-text">{c.text}</div>
                  <div className="yt-comment-actions">
                    <button
                      className="yt-comment-action-btn"
                      onClick={() => toggleLikeComment(c.id)}
                    >
                      <ThumbsUp size={15} fill={cLiked ? 'currentColor' : 'none'} />
                      {c.likes + (cLiked ? 1 : 0) > 0 && <span>{formatCount(c.likes + (cLiked ? 1 : 0))}</span>}
                    </button>
                    <button
                      className="yt-comment-action-btn"
                      onClick={() => toggleDislikeComment(c.id)}
                    >
                      <ThumbsDown size={15} fill={cDisliked ? 'currentColor' : 'none'} />
                    </button>
                    {c.hearted && (
                      <span title="Hearted by creator" style={{ display: 'inline-flex', padding: '0 4px' }}>
                        <Heart size={14} color="#FF0033" fill="#FF0033" />
                      </span>
                    )}
                    <button
                      className="yt-comment-action-btn"
                      style={{ fontWeight: 500, color: 'var(--yt-text-primary)' }}
                      onClick={() => setReplyOpenId(replyOpenId === c.id ? null : c.id)}
                    >
                      Reply
                    </button>
                    {c.isMine && (
                      <button
                        className="yt-comment-action-btn"
                        title="Delete comment"
                        onClick={() => deleteComment(c.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {replyOpenId === c.id && (
                    <form
                      style={{ display: 'flex', gap: 10, marginTop: 10, alignItems: 'center' }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!replyText.trim()) return;
                        addReply(c.id, replyText);
                        setReplyText('');
                        setReplyOpenId(null);
                        setExpandedThreads((m) => ({ ...m, [c.id]: true }));
                      }}
                    >
                      <img src={user.avatar} alt="" style={{ width: 26, height: 26, borderRadius: '50%' }} />
                      <input
                        className="yt-comment-input"
                        placeholder="Add a reply…"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        autoFocus
                      />
                      <button type="submit" className="yt-pill-btn primary" style={{ height: 30, fontSize: 12 }}>
                        Reply
                      </button>
                    </form>
                  )}

                  {c.replies.length > 0 && (
                    <>
                      <button
                        className="yt-replies-toggle"
                        onClick={() => setExpandedThreads((m) => ({ ...m, [c.id]: !m[c.id] }))}
                      >
                        {showReplies ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        {c.replies.length} {c.replies.length === 1 ? 'reply' : 'replies'}
                      </button>
                      {showReplies && (
                        <div className="yt-replies-list">
                          {c.replies.map((r) => (
                            <div key={r.id} style={{ display: 'flex', gap: 10 }}>
                              <img src={r.avatar} alt={r.author} style={{ width: 28, height: 28, borderRadius: '50%' }} />
                              <div>
                                <div className="yt-comment-meta">
                                  <span className="yt-comment-author">{r.handle}</span>
                                  <span className="yt-comment-time">{r.publishedAt}</span>
                                </div>
                                <div className="yt-comment-text">{r.text}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {/* Right Secondary Column (Chapters engagement panel + Up Next list) */}
      <aside className="yt-watch-secondary" aria-label="Up next">
        {chaptersPanelOpen && video.chapters?.length ? (
          <div className="yt-engagement-panel">
            <div className="yt-engagement-header">
              <span>Chapters</span>
              <button className="yt-icon-btn" onClick={() => setChaptersPanelOpen(false)} aria-label="Close chapters">
                <X size={18} />
              </button>
            </div>
            <div className="yt-engagement-list">
              {video.chapters.map((ch) => (
                <button key={ch.startSec} className="yt-macro-marker" onClick={() => seekTo(ch.startSec)}>
                  <img src={resolveThumbUrl(video)} alt="" className="yt-macro-thumb" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{ch.title}</div>
                    <span className="yt-chapter-time" style={{ display: 'inline-block', marginTop: 4 }}>
                      {formatTime(ch.startSec)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {(['All', 'Channel', 'Related'] as const).map((chip) => (
            <button
              key={chip}
              className={`yt-chip ${sidebarChip === chip ? 'active' : ''}`}
              onClick={() => setSidebarChip(chip)}
            >
              {chip === 'Channel' ? `From ${channel?.name ?? 'creator'}` : chip}
            </button>
          ))}
        </div>

        {relatedVideos.map((v) => (
          <VideoCard key={v.id} video={v} variant="compact" />
        ))}
      </aside>
    </div>
  );
};
