import React, { useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Zap, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/seed';
import { VideoCard } from '../components/VideoCard';

export const HomePage: React.FC = () => {
  const { videos, setCreateModalOpen, resolveThumbUrl } = useApp();
  const [params, setParams] = useSearchParams();
  const selectedCat = params.get('cat') ?? 'All';
  const scrollerRef = useRef<HTMLDivElement>(null);

  const longVideos = useMemo(() => videos.filter((v) => !v.isShort), [videos]);
  const shorts = useMemo(() => videos.filter((v) => v.isShort), [videos]);

  const filtered = useMemo(() => {
    if (selectedCat === 'All') return longVideos;
    if (selectedCat === 'Recently uploaded') {
      return [...longVideos].sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
    }
    if (selectedCat === 'New to you') {
      return longVideos.filter((v) => v.isNew || v.views < 600_000);
    }
    if (selectedCat === 'Live') {
      return longVideos.filter((v) => v.isLive);
    }
    return longVideos.filter((v) => v.category === selectedCat);
  }, [longVideos, selectedCat]);

  const firstRow = filtered.slice(0, 6);
  const restRows = filtered.slice(6);

  const scrollChips = (dir: number) => {
    scrollerRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  return (
    <div>
      {/* Sticky Filter Chip Bar */}
      <div className="yt-chips-bar">
        <button className="yt-chip-arrow" onClick={() => scrollChips(-1)} aria-label="Scroll left">
          <ChevronLeft size={18} />
        </button>
        <div className="yt-chips-scroller" ref={scrollerRef} role="tablist">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              role="tab"
              aria-selected={selectedCat === cat}
              className={`yt-chip ${selectedCat === cat ? 'active' : ''}`}
              onClick={() => {
                if (cat === 'All') setParams({});
                else setParams({ cat });
              }}
            >
              {cat}
            </button>
          ))}
        </div>
        <button className="yt-chip-arrow" onClick={() => scrollChips(1)} aria-label="Scroll right">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="yt-feed-wrap">
        {filtered.length === 0 ? (
          <div className="yt-empty-state" style={{ paddingTop: 92 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'var(--yt-bg-surface)',
                margin: '0 auto 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--yt-text-primary)',
              }}
            >
              <Upload size={30} />
            </div>
            <h3>
              {longVideos.length === 0
                ? 'Your library is empty — upload your first video'
                : `No videos in “${selectedCat}” yet`}
            </h3>
            <p style={{ maxWidth: 440, margin: '0 auto 20px' }}>
              Upload real MP4, WebM, or MOV files from your device (saved persistently in IndexedDB) or paste a direct video URL.
            </p>
            <button className="yt-pill-btn primary" onClick={() => setCreateModalOpen(true)}>
              <Upload size={16} /> Upload video
            </button>
          </div>
        ) : (
          <>
            <div className="yt-rich-grid">
              {firstRow.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </div>

            {selectedCat === 'All' && shorts.length > 0 && (
              <section className="yt-shorts-shelf" aria-label="Shorts">
                <div className="yt-shelf-header">
                  <div className="yt-shelf-title">
                    <Zap size={22} color="#FF0033" fill="#FF0033" />
                    <span>Shorts</span>
                  </div>
                  <Link to="/shorts" className="yt-pill-btn">
                    View all
                  </Link>
                </div>
                <div className="yt-shorts-shelf-grid">
                  {shorts.slice(0, 5).map((s) => (
                    <Link key={s.id} to={`/shorts/${s.id}`} className="yt-short-shelf-card">
                      <div className="yt-short-shelf-thumb">
                        <img src={resolveThumbUrl(s)} alt={s.title} loading="lazy" />
                      </div>
                      <div className="yt-short-shelf-title">{s.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--yt-text-secondary)' }}>{s.viewsText}</div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {restRows.length > 0 && (
              <div className="yt-rich-grid" style={{ marginTop: selectedCat === 'All' ? 0 : 32 }}>
                {restRows.map((v) => (
                  <VideoCard key={v.id} video={v} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
