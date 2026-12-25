import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Play, Shuffle, Trash2, Pause, PlayCircle, Flame, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoCard } from '../components/VideoCard';
import { formatTimeAgo } from '../utils/format';

export const SubscriptionsPage: React.FC = () => {
  const { channels, videos, subscriptions } = useApp();
  const [selectedCh, setSelectedCh] = useState<string>('all');

  const subChannels = channels.filter((c) => subscriptions.includes(c.id));
  const subVideos = useMemo(() => {
    const ids = selectedCh === 'all' ? subscriptions : [selectedCh];
    return videos
      .filter((v) => !v.isShort && ids.includes(v.channelId))
      .sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
  }, [videos, subscriptions, selectedCh]);

  return (
    <div className="yt-feed-wrap">
      <div className="yt-you-section-head">
        <h2>Latest from your subscriptions</h2>
      </div>
      {subChannels.length > 0 && (
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginBottom: 20, paddingBottom: 4 }}>
          <button
            className={`yt-chip ${selectedCh === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedCh('all')}
          >
            All ({subChannels.length})
          </button>
          {subChannels.map((ch) => (
            <button
              key={ch.id}
              className={`yt-chip yt-row ${selectedCh === ch.id ? 'active' : ''}`}
              onClick={() => setSelectedCh(ch.id)}
              style={{ gap: 6, paddingLeft: 4 }}
            >
              <img src={ch.avatar} alt="" style={{ width: 22, height: 22, borderRadius: '50%' }} />
              {ch.name}
            </button>
          ))}
        </div>
      )}
      {subVideos.length === 0 ? (
        <div className="yt-empty-state">
          <h3>No subscription videos yet</h3>
          <p>Subscribe to channels on the Home feed or Watch page to see them here.</p>
        </div>
      ) : (
        <div className="yt-rich-grid">
          {subVideos.map((v) => <VideoCard key={v.id} video={v} />)}
        </div>
      )}
    </div>
  );
};

export const HistoryPage: React.FC = () => {
  const { history, videos, removeHistoryItem, clearHistory, historyPaused, toggleHistoryPaused } = useApp();
  const [filter, setFilter] = useState('');

  const items = useMemo(() => {
    const fl = filter.trim().toLowerCase();
    return history
      .map((h) => ({ entry: h, video: videos.find((v) => v.id === h.videoId) }))
      .filter((x): x is { entry: typeof history[number]; video: NonNullable<typeof x.video> } => Boolean(x.video))
      .filter((x) => !fl || x.video.title.toLowerCase().includes(fl));
  }, [history, videos, filter]);

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 24px 64px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 20 }}>Watch history</h1>
        {items.length === 0 ? (
          <div className="yt-empty-state">
            <h3>{historyPaused ? 'Watch history is paused' : 'This list has no videos'}</h3>
          </div>
        ) : (
          <div className="yt-search-list">
            {items.map(({ entry, video }) => (
              <div key={video.id} style={{ position: 'relative' }}>
                <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginBottom: 6 }}>
                  Watched {formatTimeAgo(entry.watchedAt)}
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <VideoCard video={video} variant="search" />
                  </div>
                  <button
                    className="yt-icon-btn"
                    title="Remove from watch history"
                    onClick={() => removeHistoryItem(video.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 48 }}>
        <input
          className="yt-comment-input"
          placeholder="Search watch history"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button className="yt-guide-entry" onClick={clearHistory}>
          <Trash2 size={18} /> Clear all watch history
        </button>
        <button className="yt-guide-entry" onClick={toggleHistoryPaused}>
          {historyPaused ? <PlayCircle size={18} /> : <Pause size={18} />}
          {historyPaused ? 'Turn on watch history' : 'Pause watch history'}
        </button>
      </aside>
    </div>
  );
};

export const YouPage: React.FC = () => {
  const { user, history, videos, playlists, createPlaylist, resolveThumbUrl, setProfileModalOpen, setCreateModalOpen } = useApp();
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const histVideos = history
    .map((h) => videos.find((v) => v.id === h.videoId))
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .slice(0, 4);

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 24px 64px' }}>
      <div className="yt-row" style={{ gap: 20, marginBottom: 32, flexWrap: 'wrap' }}>
        <img src={user.avatar} alt={user.name} style={{ width: 92, height: 92, borderRadius: '50%', objectFit: 'cover' }} />
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 30, fontWeight: 700 }}>{user.name}</h1>
          <div style={{ color: 'var(--yt-text-secondary)', marginTop: 4 }}>{user.handle}</div>
          <div className="yt-row" style={{ marginTop: 12 }}>
            <Link to={`/${user.handle}`} className="yt-pill-btn">View channel</Link>
            <button className="yt-pill-btn" onClick={() => setProfileModalOpen(true)}>Edit channel</button>
            <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>Upload video</button>
          </div>
        </div>
      </div>

      <section className="yt-you-section">
        <div className="yt-you-section-head">
          <h2>History</h2>
          <Link to="/feed/history" className="yt-pill-btn">View all</Link>
        </div>
        {histVideos.length === 0 ? (
          <p style={{ color: 'var(--yt-text-secondary)' }}>No watch history yet.</p>
        ) : (
          <div className="yt-rich-grid">{histVideos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
        )}
      </section>

      <section className="yt-you-section">
        <div className="yt-you-section-head">
          <h2>Playlists</h2>
          <button className="yt-pill-btn" onClick={() => setCreating((v) => !v)}>
            <Plus size={16} /> New playlist
          </button>
        </div>
        {creating && (
          <form
            style={{ display: 'flex', gap: 10, maxWidth: 420, marginBottom: 20 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              createPlaylist(newTitle, '', 'private');
              setNewTitle('');
              setCreating(false);
            }}
          >
            <input
              className="yt-input"
              placeholder="Playlist title…"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              autoFocus
            />
            <button type="submit" className="yt-pill-btn primary">Create</button>
          </form>
        )}
        <div className="yt-rich-grid">
          {playlists.map((pl) => {
            const first = videos.find((v) => v.id === pl.videoIds[0]);
            return (
              <Link key={pl.id} to={`/playlist?list=${pl.id}`} className="yt-card">
                <div className="yt-thumb-stack-wrap">
                  <div className="yt-thumb-box">
                    {first ? (
                      <img src={resolveThumbUrl(first)} alt={pl.title} className="yt-thumb-img" />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--yt-text-secondary)' }}>
                        Empty playlist
                      </div>
                    )}
                    <span className="yt-thumb-badge">{pl.videoIds.length} videos</span>
                  </div>
                </div>
                <div>
                  <div className="yt-card-title">{pl.title}</div>
                  <div className="yt-card-sub">{pl.visibility} • {pl.updatedAt}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const PlaylistPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { playlists, videos, getChannel, removeFromPlaylist, resolveThumbUrl } = useApp();
  const listId = params.get('list') ?? 'WL';
  const pl = playlists.find((p) => p.id === listId) ?? playlists[0];

  const items = pl.videoIds
    .map((id) => videos.find((v) => v.id === id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
  const cover = items[0];

  return (
    <div className="yt-playlist-layout">
      <aside className="yt-playlist-hero">
        {cover && <img src={resolveThumbUrl(cover)} alt={pl.title} />}
        <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>{pl.title}</h1>
        <div style={{ fontSize: 13, opacity: 0.85, marginBottom: 6 }}>
          {items.length} {items.length === 1 ? 'video' : 'videos'} • {pl.visibility} • {pl.updatedAt}
        </div>
        {pl.description && <p style={{ fontSize: 13, opacity: 0.8, marginBottom: 18 }}>{pl.description}</p>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="yt-pill-btn"
            style={{ background: '#fff', color: '#0f0f0f', flex: 1, justifyContent: 'center' }}
            disabled={!cover}
            onClick={() => cover && navigate(`/watch?v=${cover.id}`)}
          >
            <Play size={16} fill="#0f0f0f" /> Play all
          </button>
          <button
            className="yt-pill-btn"
            style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', flex: 1, justifyContent: 'center' }}
            disabled={items.length === 0}
            onClick={() => {
              const rand = items[Math.floor(Math.random() * items.length)];
              if (rand) navigate(`/watch?v=${rand.id}`);
            }}
          >
            <Shuffle size={16} /> Shuffle
          </button>
        </div>
      </aside>

      <div>
        {items.length === 0 ? (
          <div className="yt-empty-state">
            <h3>No videos in this playlist</h3>
            <p>Use Save or the 3-dot menu on any video to add it here.</p>
          </div>
        ) : (
          items.map((v, i) => {
            const ch = getChannel(v.channelId);
            return (
              <div key={v.id} className="yt-playlist-row">
                <span style={{ textAlign: 'center', color: 'var(--yt-text-secondary)', fontWeight: 500 }}>
                  {i + 1}
                </span>
                <Link to={v.isShort ? `/shorts/${v.id}` : `/watch?v=${v.id}`} className="yt-thumb-box compact">
                  <img src={resolveThumbUrl(v)} alt={v.title} className="yt-thumb-img" />
                  <span className="yt-thumb-badge">{v.durationText}</span>
                </Link>
                <div style={{ minWidth: 0 }}>
                  <Link
                    to={v.isShort ? `/shorts/${v.id}` : `/watch?v=${v.id}`}
                    style={{ fontSize: 15, fontWeight: 500, display: 'block', marginBottom: 4 }}
                  >
                    {v.title}
                  </Link>
                  <div style={{ fontSize: 13, color: 'var(--yt-text-secondary)' }}>
                    {ch?.name} • {v.viewsText} • {v.publishedAt}
                  </div>
                </div>
                <button
                  className="yt-icon-btn"
                  title="Remove from playlist"
                  onClick={() => removeFromPlaylist(pl.id, v.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const TrendingPage: React.FC = () => {
  const { videos } = useApp();
  const sorted = useMemo(
    () => [...videos].filter((v) => !v.isShort).sort((a, b) => b.views - a.views),
    [videos]
  );

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 24px 64px' }}>
      <div className="yt-row" style={{ gap: 14, marginBottom: 24 }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            background: '#cc0000',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
          }}
        >
          <Flame size={30} />
        </div>
        <h1 style={{ fontSize: 30, fontWeight: 700 }}>Trending</h1>
      </div>
      <div className="yt-search-list">
        {sorted.length === 0 ? (
          <div className="yt-empty-state">
            <h3>No trending videos yet</h3>
            <p>Upload your real videos and they will rank here by view count.</p>
          </div>
        ) : (
          sorted.map((v) => <VideoCard key={v.id} video={v} variant="search" />)
        )}
      </div>
    </div>
  );
};
