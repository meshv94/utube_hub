import React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Home,
  Flame,
  Tv,
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  Music2,
  Gamepad2,
  Newspaper,
  Lightbulb,
  Radio,
  Podcast,
  ChevronRight,
  Menu,
  User,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { YouTubeLogo } from './YouTubeLogo';

export const GuideSidebar: React.FC = () => {
  const { guideExpanded, drawerOpen, setDrawerOpen, channels, subscriptions, playlists, resolveChannelAvatar } = useApp();
  const location = useLocation();
  const isWatch = location.pathname.startsWith('/watch');

  const subscribedChannels = channels.filter((c) => subscriptions.includes(c.id));
  const customPlaylists = playlists.filter((p) => !p.system);

  const renderFullNav = (closeDrawer?: () => void) => (
    <>
      <div className="yt-guide-section">
        <NavLink to="/" end className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`} onClick={closeDrawer}>
          <Home size={20} />
          <span className="yt-guide-entry-label">Home</span>
        </NavLink>
        <NavLink to="/shorts" className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`} onClick={closeDrawer}>
          <Zap size={20} />
          <span className="yt-guide-entry-label">Shorts</span>
        </NavLink>
        <NavLink
          to="/feed/subscriptions"
          className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <Tv size={20} />
          <span className="yt-guide-entry-label">Subscriptions</span>
        </NavLink>
      </div>

      <div className="yt-guide-section">
        <Link to="/feed/you" className="yt-guide-section-title" onClick={closeDrawer}>
          You <ChevronRight size={16} />
        </Link>
        <NavLink to="/feed/history" className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`} onClick={closeDrawer}>
          <History size={20} />
          <span className="yt-guide-entry-label">History</span>
        </NavLink>
        <NavLink to="/playlist?list=WL" className="yt-guide-entry" onClick={closeDrawer}>
          <Clock size={20} />
          <span className="yt-guide-entry-label">Watch later</span>
        </NavLink>
        <NavLink to="/playlist?list=LL" className="yt-guide-entry" onClick={closeDrawer}>
          <ThumbsUp size={20} />
          <span className="yt-guide-entry-label">Liked videos</span>
        </NavLink>
        {customPlaylists.map((pl) => (
          <Link key={pl.id} to={`/playlist?list=${pl.id}`} className="yt-guide-entry" onClick={closeDrawer}>
            <ListVideo size={20} />
            <span className="yt-guide-entry-label">{pl.title}</span>
          </Link>
        ))}
      </div>

      <div className="yt-guide-section">
        <div className="yt-guide-section-title">Subscriptions</div>
        {subscribedChannels.length === 0 && (
          <div style={{ padding: '6px 12px', fontSize: 13, color: 'var(--yt-text-secondary)' }}>
            No subscriptions yet.
          </div>
        )}
        {subscribedChannels.map((ch) => (
          <Link key={ch.id} to={`/@${ch.handle}`} className="yt-guide-entry" onClick={closeDrawer}>
            <img src={resolveChannelAvatar(ch)} alt={ch.name} className="yt-guide-avatar" />
            <span className="yt-guide-entry-label">{ch.name}</span>
          </Link>
        ))}
      </div>

      <div className="yt-guide-section">
        <div className="yt-guide-section-title">Explore</div>
        <NavLink to="/feed/trending" className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`} onClick={closeDrawer}>
          <Flame size={20} />
          <span className="yt-guide-entry-label">Trending</span>
        </NavLink>
        <Link to="/?cat=Music" className="yt-guide-entry" onClick={closeDrawer}>
          <Music2 size={20} />
          <span className="yt-guide-entry-label">Music</span>
        </Link>
        <Link to="/?cat=Gaming" className="yt-guide-entry" onClick={closeDrawer}>
          <Gamepad2 size={20} />
          <span className="yt-guide-entry-label">Gaming</span>
        </Link>
        <Link to="/?cat=Live" className="yt-guide-entry" onClick={closeDrawer}>
          <Radio size={20} />
          <span className="yt-guide-entry-label">Live</span>
        </Link>
        <Link to="/?cat=Podcasts" className="yt-guide-entry" onClick={closeDrawer}>
          <Podcast size={20} />
          <span className="yt-guide-entry-label">Podcasts</span>
        </Link>
        <Link to="/?cat=Web+Development" className="yt-guide-entry" onClick={closeDrawer}>
          <Lightbulb size={20} />
          <span className="yt-guide-entry-label">Learning</span>
        </Link>
        <Link to="/?cat=Science" className="yt-guide-entry" onClick={closeDrawer}>
          <Newspaper size={20} />
          <span className="yt-guide-entry-label">Science & Tech</span>
        </Link>
      </div>

      <div className="yt-guide-section">
        <NavLink
          to="/rea-evidence"
          className={({ isActive }) => `yt-guide-entry ${isActive ? 'active' : ''}`}
          onClick={closeDrawer}
        >
          <ShieldCheck size={20} color="#34d399" />
          <span className="yt-guide-entry-label">REA Evidence Report</span>
        </NavLink>
      </div>

      <div className="yt-guide-footer">
        <div className="yt-guide-footer-links">
          <Link to="/rea-evidence" onClick={closeDrawer}>Architecture</Link>
          <Link to="/rea-evidence" onClick={closeDrawer}>InnerTube Map</Link>
          <Link to="/rea-evidence" onClick={closeDrawer}>CSS Tokens</Link>
        </div>
        <div>Built with REA v7.2.0</div>
        <div style={{ opacity: 0.7 }}>Reverse-engineered UI clone</div>
      </div>
    </>
  );

  return (
    <>
      {/* Persistent Desktop Guide or Mini-Guide (hidden on Watch page) */}
      {!isWatch && guideExpanded && (
        <aside className="yt-guide-expanded" aria-label="Guide">
          {renderFullNav()}
        </aside>
      )}
      {!isWatch && !guideExpanded && (
        <nav className="yt-mini-guide" aria-label="Mini guide">
          <NavLink to="/" end className={({ isActive }) => `yt-mini-entry ${isActive ? 'active' : ''}`} title="Home" aria-label="Home">
            <Home size={22} />
          </NavLink>
          <NavLink to="/shorts" className={({ isActive }) => `yt-mini-entry ${isActive ? 'active' : ''}`} title="Shorts" aria-label="Shorts">
            <Zap size={22} />
          </NavLink>
          <NavLink to="/feed/you" className={({ isActive }) => `yt-mini-entry ${isActive ? 'active' : ''}`} title="You" aria-label="You">
            <User size={22} />
          </NavLink>
          <NavLink to="/feed/subscriptions" className={({ isActive }) => `yt-mini-entry ${isActive ? 'active' : ''}`} title="Subscriptions" aria-label="Subscriptions">
            <Tv size={22} />
          </NavLink>
          <NavLink to="/rea-evidence" className={({ isActive }) => `yt-mini-entry ${isActive ? 'active' : ''}`} title="REA Evidence" aria-label="REA Evidence">
            <ShieldCheck size={22} color="#34d399" />
          </NavLink>
        </nav>
      )}

      {/* Slide-out Overlay Drawer (for Watch page, mobile, or toggled small viewports) */}
      <div
        className={`yt-guide-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`yt-guide-drawer ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen}>
        <div className="yt-guide-drawer-head">
          <button className="yt-icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close guide">
            <Menu size={22} />
          </button>
          <Link to="/" onClick={() => setDrawerOpen(false)}>
            <YouTubeLogo />
          </Link>
        </div>
        <div className="yt-guide-drawer-scroll">{renderFullNav(() => setDrawerOpen(false))}</div>
      </aside>
    </>
  );
};
