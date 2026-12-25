import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, CheckCircle2, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VideoCard } from '../components/VideoCard';

type ChipFilter = 'All' | 'Videos' | 'Shorts' | 'Channels' | 'Courses' | 'Live';
type SortBy = 'relevance' | 'date' | 'views';
type UploadFilter = 'any' | 'today' | 'week' | 'month' | 'year';

export const SearchPage: React.FC = () => {
  const { videos, channels, subscriptions, toggleSubscribe } = useApp();
  const [params] = useSearchParams();
  const q = (params.get('search_query') ?? '').trim();
  const ql = q.toLowerCase();

  const [chip, setChip] = useState<ChipFilter>('All');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('relevance');
  const [uploadDate, setUploadDate] = useState<UploadFilter>('any');
  const [durationFilter, setDurationFilter] = useState<'any' | 'short' | 'medium' | 'long'>('any');

  const matchingChannels = useMemo(() => {
    if (!ql || (chip !== 'All' && chip !== 'Channels')) return [];
    return channels.filter(
      (c) =>
        c.name.toLowerCase().includes(ql) ||
        c.handle.toLowerCase().includes(ql) ||
        c.description.toLowerCase().includes(ql)
    );
  }, [channels, ql, chip]);

  const matchingVideos = useMemo(() => {
    if (chip === 'Channels') return [];
    let list = videos.filter((v) => {
      if (!ql) return true;
      const ch = channels.find((c) => c.id === v.channelId);
      return (
        v.title.toLowerCase().includes(ql) ||
        v.description.toLowerCase().includes(ql) ||
        v.category.toLowerCase().includes(ql) ||
        v.tags.some((t) => t.toLowerCase().includes(ql)) ||
        (ch?.name.toLowerCase().includes(ql) ?? false)
      );
    });

    if (chip === 'Videos') list = list.filter((v) => !v.isShort);
    if (chip === 'Shorts') list = list.filter((v) => v.isShort);
    if (chip === 'Courses') list = list.filter((v) => Boolean(v.courseLessons));
    if (chip === 'Live') list = list.filter((v) => v.isLive);

    if (uploadDate !== 'any') list = list.filter((v) => v.uploadDate === uploadDate);
    if (durationFilter === 'short') list = list.filter((v) => v.durationSec > 0 && v.durationSec < 240);
    if (durationFilter === 'medium') list = list.filter((v) => v.durationSec >= 240 && v.durationSec <= 1200);
    if (durationFilter === 'long') list = list.filter((v) => v.durationSec > 1200);

    if (sortBy === 'date') list = [...list].sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
    if (sortBy === 'views') list = [...list].sort((a, b) => b.views - a.views);
    return list;
  }, [videos, channels, ql, chip, uploadDate, durationFilter, sortBy]);

  return (
    <div className="yt-search-page">
      <div className="yt-search-topbar">
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1 }}>
          {(['All', 'Videos', 'Shorts', 'Channels', 'Courses', 'Live'] as ChipFilter[]).map((c) => (
            <button key={c} className={`yt-chip ${chip === c ? 'active' : ''}`} onClick={() => setChip(c)}>
              {c}
            </button>
          ))}
        </div>
        <button className="yt-pill-btn" onClick={() => setFiltersOpen((v) => !v)}>
          <SlidersHorizontal size={16} />
          Filters
        </button>
      </div>

      {filtersOpen && (
        <div className="yt-filters-grid">
          <div>
            <div className="yt-filter-col-title">Upload date</div>
            {(['any', 'today', 'week', 'month', 'year'] as UploadFilter[]).map((opt) => (
              <button
                key={opt}
                className={`yt-filter-opt ${uploadDate === opt ? 'active' : ''}`}
                onClick={() => setUploadDate(opt)}
              >
                {opt === 'any' ? 'Any time' : opt === 'today' ? 'Today' : `This ${opt}`}
              </button>
            ))}
          </div>
          <div>
            <div className="yt-filter-col-title">Duration</div>
            {[
              ['any', 'Any duration'],
              ['short', 'Under 4 minutes'],
              ['medium', '4 – 20 minutes'],
              ['long', 'Over 20 minutes'],
            ].map(([val, label]) => (
              <button
                key={val}
                className={`yt-filter-opt ${durationFilter === val ? 'active' : ''}`}
                onClick={() => setDurationFilter(val as 'any' | 'short' | 'medium' | 'long')}
              >
                {label}
              </button>
            ))}
          </div>
          <div>
            <div className="yt-filter-col-title">Sort by</div>
            {[
              ['relevance', 'Relevance'],
              ['date', 'Upload date'],
              ['views', 'View count'],
            ].map(([val, label]) => (
              <button
                key={val}
                className={`yt-filter-opt ${sortBy === val ? 'active' : ''}`}
                onClick={() => setSortBy(val as SortBy)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {matchingChannels.map((ch) => {
        const sub = subscriptions.includes(ch.id);
        return (
          <div key={ch.id} className="yt-search-channel-card">
            <Link to={`/@${ch.handle}`} style={{ display: 'flex' }}>
              <img src={ch.avatar} alt={ch.name} className="yt-search-channel-avatar" />
            </Link>
            <div>
              <Link to={`/@${ch.handle}`} className="yt-row" style={{ fontSize: 18, fontWeight: 700 }}>
                {ch.name}
                {ch.verified && <CheckCircle2 size={15} className="yt-verified-icon" />}
              </Link>
              <div style={{ fontSize: 13, color: 'var(--yt-text-secondary)', marginTop: 4 }}>
                @{ch.handle} • {ch.subscribersText}
              </div>
              <p style={{ fontSize: 13, color: 'var(--yt-text-secondary)', marginTop: 8 }}>{ch.description}</p>
            </div>
            <button
              className={`yt-pill-btn ${sub ? '' : 'primary'}`}
              onClick={() => toggleSubscribe(ch.id)}
            >
              {sub && <Bell size={16} />}
              {sub ? 'Subscribed' : 'Subscribe'}
            </button>
          </div>
        );
      })}

      <div className="yt-search-list" style={{ marginTop: matchingChannels.length ? 20 : 0 }}>
        {matchingVideos.length === 0 && matchingChannels.length === 0 ? (
          <div className="yt-empty-state">
            <h3>No results found for “{q}”</h3>
            <p>Try different keywords or clear your active search filters.</p>
          </div>
        ) : (
          matchingVideos.map((v) => <VideoCard key={v.id} video={v} variant="search" />)
        )}
      </div>
    </div>
  );
};
