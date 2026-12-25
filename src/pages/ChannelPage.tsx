import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Bell, ThumbsUp, MessageSquare, Pencil, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoCard } from '../components/VideoCard';
import { formatCount } from '../utils/format';

type ChannelTab = 'Home' | 'Videos' | 'Shorts' | 'Playlists' | 'Community';

export const ChannelPage: React.FC = () => {
  const { handle = '' } = useParams();
  const cleanHandle = handle.replace(/^@/, '').toLowerCase();
  const {
    channels,
    videos,
    playlists,
    communityPosts,
    addCommunityPost,
    subscriptions,
    toggleSubscribe,
    pollVotes,
    votePoll,
    resolveThumbUrl,
    resolveChannelAvatar,
    resolveChannelBanner,
    setProfileModalOpen,
    setCreateModalOpen,
    user,
  } = useApp();

  const channel = channels.find((c) => c.handle.toLowerCase() === cleanHandle) ?? channels[0];
  const [tab, setTab] = useState<ChannelTab>('Home');
  const [sort, setSort] = useState<'latest' | 'popular' | 'oldest'>('latest');
  const [postText, setPostText] = useState('');
  const [pollA, setPollA] = useState('');
  const [pollB, setPollB] = useState('');

  const chVideos = useMemo(() => {
    if (!channel) return [];
    const list = videos.filter((v) => v.channelId === channel.id && !v.isShort);
    if (sort === 'popular') return [...list].sort((a, b) => b.views - a.views);
    if (sort === 'oldest') return [...list].sort((a, b) => a.publishedTimestamp - b.publishedTimestamp);
    return [...list].sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
  }, [videos, channel, sort]);

  const chShorts = useMemo(
    () => (channel ? videos.filter((v) => v.channelId === channel.id && v.isShort) : []),
    [videos, channel]
  );

  const chPlaylists = useMemo(
    () => (channel ? playlists.filter((p) => p.ownerChannelId === channel.id || (!p.system && p.videoIds.some((vid) => chVideos.some((cv) => cv.id === vid)))) : []),
    [playlists, channel, chVideos]
  );

  if (!channel) {
    return (
      <div className="yt-empty-state" style={{ paddingTop: 100 }}>
        <h3>Channel not found</h3>
      </div>
    );
  }

  const posts = communityPosts.filter((p) => p.channelId === channel.id);
  const sub = subscriptions.includes(channel.id);
  const isOwner = channel.id === user.channelId || Boolean(channel.isMine);

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '16px 24px 64px' }}>
      <div className="yt-channel-banner">
        <img src={resolveChannelBanner(channel)} alt={channel.name} />
      </div>

      <div className="yt-channel-header">
        <img src={resolveChannelAvatar(channel)} alt={channel.name} className="yt-channel-avatar-lg" />
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 className="yt-channel-name">
            {channel.name}
            {channel.verified && <CheckCircle2 size={22} className="yt-verified-icon" />}
          </h1>
          <div className="yt-channel-meta-line">
            @{channel.handle} • {formatCount(channel.subscribers + (sub ? 1 : 0))} subscribers • {channel.videoCount.toLocaleString()} videos
          </div>
          <p style={{ fontSize: 14, color: 'var(--yt-text-secondary)', maxWidth: 680, marginBottom: 14 }}>
            {channel.description}
          </p>
          <div className="yt-row" style={{ flexWrap: 'wrap' }}>
            {isOwner ? (
              <>
                <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>
                  <Upload size={16} /> Upload video
                </button>
                <button className="yt-pill-btn" onClick={() => setProfileModalOpen(true)}>
                  <Pencil size={15} /> Edit channel
                </button>
              </>
            ) : (
              <button
                className={`yt-pill-btn ${sub ? '' : 'primary'}`}
                onClick={() => toggleSubscribe(channel.id)}
              >
                {sub && <Bell size={16} />}
                {sub ? 'Subscribed' : 'Subscribe'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="yt-tabs-bar" role="tablist">
        {(['Home', 'Videos', 'Shorts', 'Playlists', 'Community'] as ChannelTab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={`yt-tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Home' && (
        <div>
          {chVideos.length === 0 && chShorts.length === 0 ? (
            <div className="yt-empty-state">
              <h3>No content uploaded yet</h3>
              <p style={{ marginBottom: 16 }}>Upload your first real video or Short to populate your channel.</p>
              <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>
                <Upload size={16} /> Upload video
              </button>
            </div>
          ) : (
            <>
              {chVideos.length > 0 && (
                <>
                  <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Videos</h2>
                  <div className="yt-rich-grid">
                    {chVideos.slice(0, 6).map((v) => (
                      <VideoCard key={v.id} video={v} hideAvatar />
                    ))}
                  </div>
                </>
              )}
              {chShorts.length > 0 && (
                <div style={{ marginTop: 36 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Shorts</h2>
                  <div className="yt-shorts-shelf-grid">
                    {chShorts.map((s) => (
                      <Link key={s.id} to={`/shorts/${s.id}`} className="yt-short-shelf-card">
                        <div className="yt-short-shelf-thumb">
                          <img src={resolveThumbUrl(s)} alt={s.title} />
                        </div>
                        <div className="yt-short-shelf-title">{s.title}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'Videos' && (
        chVideos.length === 0 ? (
          <div className="yt-empty-state"><h3>No videos uploaded yet</h3></div>
        ) : (
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {(['latest', 'popular', 'oldest'] as const).map((s) => (
                <button key={s} className={`yt-chip ${sort === s ? 'active' : ''}`} onClick={() => setSort(s)}>
                  {s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="yt-rich-grid">
              {chVideos.map((v) => (
                <VideoCard key={v.id} video={v} hideAvatar />
              ))}
            </div>
          </div>
        )
      )}

      {tab === 'Shorts' && (
        chShorts.length === 0 ? (
          <div className="yt-empty-state"><h3>No Shorts yet</h3></div>
        ) : (
          <div className="yt-shorts-shelf-grid">
            {chShorts.map((s) => (
              <Link key={s.id} to={`/shorts/${s.id}`} className="yt-short-shelf-card">
                <div className="yt-short-shelf-thumb"><img src={resolveThumbUrl(s)} alt={s.title} /></div>
                <div className="yt-short-shelf-title">{s.title}</div>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === 'Playlists' && (
        chPlaylists.length === 0 ? (
          <div className="yt-empty-state"><h3>No playlists yet</h3></div>
        ) : (
          <div className="yt-rich-grid">
            {chPlaylists.map((pl) => {
              const firstVid = videos.find((v) => v.id === pl.videoIds[0]);
              return (
                <Link key={pl.id} to={`/playlist?list=${pl.id}`} className="yt-card">
                  <div className="yt-thumb-stack-wrap">
                    <div className="yt-thumb-box">
                      {firstVid && <img src={resolveThumbUrl(firstVid)} alt={pl.title} className="yt-thumb-img" />}
                      <span className="yt-thumb-badge">{pl.videoIds.length} videos</span>
                    </div>
                  </div>
                  <div>
                    <div className="yt-card-title">{pl.title}</div>
                    <div className="yt-card-sub">{pl.updatedAt}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      )}

      {tab === 'Community' && (
        <div>
          {isOwner && (
            <form
              className="yt-community-card"
              onSubmit={(e) => {
                e.preventDefault();
                if (!postText.trim()) return;
                addCommunityPost(channel.id, postText, [pollA, pollB]);
                setPostText('');
                setPollA('');
                setPollB('');
              }}
            >
              <textarea
                className="yt-textarea"
                rows={2}
                placeholder="Share an update with your channel…"
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                style={{ marginBottom: 10 }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                <input
                  className="yt-input"
                  placeholder="Optional poll option 1"
                  value={pollA}
                  onChange={(e) => setPollA(e.target.value)}
                />
                <input
                  className="yt-input"
                  placeholder="Optional poll option 2"
                  value={pollB}
                  onChange={(e) => setPollB(e.target.value)}
                />
              </div>
              <button type="submit" className="yt-pill-btn primary">Post</button>
            </form>
          )}

          {posts.length === 0 ? (
            <div className="yt-empty-state"><h3>No community posts yet</h3></div>
          ) : (
            posts.map((post) => {
              const myVote = pollVotes[post.id];
              const totalVotes = (post.pollOptions ?? []).reduce(
                (acc, o) => acc + o.votes + (myVote === o.id ? 1 : 0),
                0
              );
              return (
                <div key={post.id} className="yt-community-card">
                  <div className="yt-row" style={{ gap: 12, marginBottom: 12 }}>
                    <img src={resolveChannelAvatar(channel)} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                    <div>
                      <div style={{ fontWeight: 700 }}>{channel.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)' }}>{post.publishedAt}</div>
                    </div>
                  </div>
                  <p style={{ fontSize: 15, marginBottom: 12 }}>{post.text}</p>
                  {post.pollOptions && (
                    <div style={{ marginBottom: 14 }}>
                      {post.pollOptions.map((opt) => {
                        const votes = opt.votes + (myVote === opt.id ? 1 : 0);
                        const pct = totalVotes ? Math.round((votes / totalVotes) * 100) : 0;
                        return (
                          <button
                            key={opt.id}
                            className="yt-poll-opt"
                            onClick={() => votePoll(post.id, opt.id)}
                            style={{ borderColor: myVote === opt.id ? 'var(--yt-link-color)' : undefined }}
                          >
                            {myVote && <span className="yt-poll-bar" style={{ width: `${pct}%` }} />}
                            <span style={{ position: 'relative', fontWeight: myVote === opt.id ? 700 : 400 }}>{opt.label}</span>
                            {myVote && <span style={{ position: 'relative', fontWeight: 600 }}>{pct}%</span>}
                          </button>
                        );
                      })}
                      <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginTop: 8 }}>
                        {formatCount(totalVotes)} votes
                      </div>
                    </div>
                  )}
                  <div className="yt-row" style={{ gap: 16, fontSize: 13, color: 'var(--yt-text-secondary)' }}>
                    <span className="yt-row"><ThumbsUp size={16} /> {formatCount(post.likes)}</span>
                    <span className="yt-row"><MessageSquare size={16} /> {formatCount(post.comments)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
