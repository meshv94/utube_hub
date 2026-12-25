import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  Search,
  Mic,
  X,
  Plus,
  Bell,
  Sun,
  Moon,
  History,
  User,
  LogOut,
  LogIn,
  ShieldCheck,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { YouTubeLogo } from './YouTubeLogo';

export const Masthead: React.FC = () => {
  const {
    toggleGuide,
    drawerOpen,
    setDrawerOpen,
    videos,
    searchHistory,
    addSearchQuery,
    removeSearchQuery,
    theme,
    toggleTheme,
    notifications,
    markNotificationsRead,
    getVideo,
    user,
    toggleSignIn,
    setCreateModalOpen,
    setProfileModalOpen,
    setServerModalOpen,
    serverConnected,
    resolveThumbUrl,
    showToast,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const initialQ = new URLSearchParams(location.search).get('search_query') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('search_query');
    if (q !== null) setQuery(q);
  }, [location.search]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hist = searchHistory
      .filter((h) => !q || h.toLowerCase().includes(q))
      .map((text) => ({ text, isHistory: true }));
    const titleMatches = videos
      .filter((v) => !q || v.title.toLowerCase().includes(q) || v.category.toLowerCase().includes(q))
      .map((v) => v.title.split('|')[0].trim())
      .filter((t, i, arr) => arr.indexOf(t) === i && !hist.some((h) => h.text.toLowerCase() === t.toLowerCase()))
      .slice(0, 6)
      .map((text) => ({ text, isHistory: false }));
    return [...hist, ...titleMatches].slice(0, 9);
  }, [query, searchHistory, videos]);

  const submitSearch = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    addSearchQuery(trimmed);
    setFocused(false);
    setQuery(trimmed);
    navigate(`/results?search_query=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!focused || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setFocused(false);
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      submitSearch(suggestions[activeIdx].text);
    }
  };

  const startVoice = () => {
    setVoiceOpen(true);
    setVoiceTranscript('Listening…');
    const SR = (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; start: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; start: () => void } }).webkitSpeechRecognition;
    if (SR) {
      try {
        const rec = new SR();
        rec.lang = 'en-US';
        rec.onresult = (ev) => {
          const text = ev.results[0][0].transcript;
          setVoiceTranscript(text);
          setTimeout(() => {
            setVoiceOpen(false);
            submitSearch(text);
          }, 500);
        };
        rec.onerror = () => {
          setVoiceTranscript('Voice unavailable in this browser — try picking a phrase below.');
        };
        rec.start();
        return;
      } catch {
        // fallback below
      }
    }
    setTimeout(() => {
      setVoiceTranscript('Try tapping a quick voice query below:');
    }, 300);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <>
      <header className="yt-masthead" role="banner">
        <div className="yt-masthead-start">
          <button
            className="yt-icon-btn"
            aria-label="Guide"
            onClick={() => {
              if (location.pathname.startsWith('/watch')) setDrawerOpen(!drawerOpen);
              else toggleGuide();
            }}
            title="Toggle Guide"
          >
            <Menu size={22} />
          </button>
          <Link to="/" aria-label="YouTube Home">
            <YouTubeLogo />
          </Link>
        </div>

        <div className="yt-masthead-center" ref={searchWrapRef}>
          <form
            className="yt-search-form"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch(query);
            }}
          >
            <div className={`yt-search-input-wrap ${focused ? 'focused' : ''}`}>
              {focused && (
                <span className="yt-search-lead-icon">
                  <Search size={18} />
                </span>
              )}
              <input
                type="text"
                role="combobox"
                aria-label="Search"
                aria-expanded={focused}
                className="yt-search-input"
                placeholder="Search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(-1);
                }}
                onFocus={() => setFocused(true)}
                onKeyDown={handleKeyDown}
              />
              {query && (
                <button
                  type="button"
                  className="yt-search-clear"
                  aria-label="Clear search query"
                  onClick={() => setQuery('')}
                >
                  <X size={18} />
                </button>
              )}
            </div>
            <button type="submit" className="yt-search-submit" aria-label="Search" title="Search">
              <Search size={20} />
            </button>

            {focused && suggestions.length > 0 && (
              <div className="yt-search-dropdown" role="listbox">
                {suggestions.map((s, idx) => (
                  <div
                    key={s.text}
                    className={`yt-suggestion-item ${idx === activeIdx ? 'active' : ''}`}
                    role="option"
                    aria-selected={idx === activeIdx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      submitSearch(s.text);
                    }}
                  >
                    {s.isHistory ? <History size={16} color="var(--yt-text-secondary)" /> : <Search size={16} />}
                    <span className="yt-suggestion-text">{s.text}</span>
                    {s.isHistory && (
                      <button
                        type="button"
                        className="yt-suggestion-remove"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeSearchQuery(s.text);
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </form>

          <button
            className="yt-icon-btn yt-mic-btn"
            aria-label="Search with your voice"
            title="Search with your voice"
            onClick={startVoice}
          >
            <Mic size={19} />
          </button>
        </div>

        <div className="yt-masthead-end">
          <button
            className="yt-create-btn"
            onClick={() => setServerModalOpen(true)}
            title={serverConnected ? 'Connected to PC Storage Server' : 'Server offline — click to connect PC storage'}
            aria-label="PC Storage Server"
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: serverConnected ? '#22c55e' : '#f59e0b',
                display: 'inline-block',
              }}
            />
            <HardDrive size={15} />
            <span style={{ fontSize: 12 }}>{serverConnected ? 'PC Live' : 'Local'}</span>
          </button>

          <button
            className="yt-icon-btn"
            aria-label="Toggle theme"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {user.signedIn && (
            <>
              <button
                className="yt-create-btn"
                onClick={() => setCreateModalOpen(true)}
                aria-label="Create"
              >
                <Plus size={18} />
                <span>Create</span>
              </button>

              <div className="yt-menu-wrap" ref={notifRef}>
                <button
                  className="yt-icon-btn"
                  aria-label="Notifications"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    markNotificationsRead();
                  }}
                >
                  <Bell size={20} />
                  {unreadCount > 0 && <span className="yt-notif-badge">{unreadCount}</span>}
                </button>
                {notifOpen && (
                  <div className="yt-popover yt-popover-wide">
                    <div className="yt-popover-header">
                      <span>Notifications</span>
                      <span style={{ fontSize: 12, color: 'var(--yt-text-secondary)' }}>All caught up</span>
                    </div>
                    {notifications.map((n) => {
                      const v = getVideo(n.videoId);
                      return (
                        <Link
                          key={n.id}
                          to={`/watch?v=${n.videoId}`}
                          className="yt-notif-item"
                          onClick={() => setNotifOpen(false)}
                        >
                          <span className="yt-notif-dot" style={{ opacity: n.read ? 0 : 1 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, lineHeight: 1.35 }}>{n.text}</div>
                            <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)', marginTop: 4 }}>
                              {n.publishedAt}
                            </div>
                          </div>
                          {v && <img src={resolveThumbUrl(v)} alt="" className="yt-notif-thumb" />}
                        </Link>
                      );
                    })}
                    {notifications.length === 0 && (
                      <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: 13, color: 'var(--yt-text-secondary)' }}>
                        No notifications yet.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          <div className="yt-menu-wrap" ref={userRef}>
            {user.signedIn ? (
              <button
                className="yt-avatar-btn"
                aria-label="Account menu"
                onClick={() => setUserOpen((v) => !v)}
              >
                <img src={user.avatar} alt={user.name} />
              </button>
            ) : (
              <button className="yt-signin-pill" onClick={toggleSignIn}>
                <User size={18} />
                Sign in
              </button>
            )}
            {userOpen && user.signedIn && (
              <div className="yt-popover">
                <div style={{ padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img src={user.avatar} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                  <div>
                    <div style={{ fontWeight: 500 }}>{user.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--yt-text-secondary)' }}>{user.handle}</div>
                  </div>
                </div>
                <div className="yt-popover-divider" />
                <Link to="/feed/you" className="yt-popover-item" onClick={() => setUserOpen(false)}>
                  <User size={18} /> Your channel / Library
                </Link>
                <button
                  className="yt-popover-item"
                  onClick={() => {
                    setUserOpen(false);
                    setProfileModalOpen(true);
                  }}
                >
                  <Plus size={18} /> Edit channel profile
                </button>
                <Link to="/rea-evidence" className="yt-popover-item" onClick={() => setUserOpen(false)}>
                  <ShieldCheck size={18} /> REA Evidence Inspector
                </Link>
                <button
                  className="yt-popover-item"
                  onClick={() => {
                    toggleTheme();
                    showToast(`Appearance: ${theme === 'dark' ? 'Light' : 'Dark'} theme`);
                  }}
                >
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                  Appearance: {theme === 'dark' ? 'Dark' : 'Light'}
                </button>
                <div className="yt-popover-divider" />
                <button
                  className="yt-popover-item"
                  onClick={() => {
                    setUserOpen(false);
                    toggleSignIn();
                  }}
                >
                  <LogOut size={18} /> Sign out
                </button>
              </div>
            )}
            {userOpen && !user.signedIn && (
              <div className="yt-popover">
                <button className="yt-popover-item" onClick={toggleSignIn}>
                  <LogIn size={18} /> Sign in
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {voiceOpen && (
        <div className="yt-modal-backdrop" onClick={() => setVoiceOpen(false)}>
          <div className="yt-modal" style={{ textAlign: 'center', padding: 32 }} onClick={(e) => e.stopPropagation()}>
            <div className="yt-modal-head" style={{ justifyContent: 'flex-end', marginBottom: 4 }}>
              <button className="yt-icon-btn" onClick={() => setVoiceOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: '#cc0000',
                color: '#fff',
                margin: '0 auto 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 0 12px rgba(204,0,0,0.18)',
              }}
            >
              <Mic size={32} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 18 }}>{voiceTranscript}</div>
            {searchHistory.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {searchHistory.slice(0, 4).map((q) => (
                  <button
                    key={q}
                    className="yt-chip"
                    onClick={() => {
                      setVoiceOpen(false);
                      submitSearch(q);
                    }}
                  >
                    “{q}”
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
