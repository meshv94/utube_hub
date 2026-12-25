import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Masthead } from './components/Masthead';
import { GuideSidebar } from './components/GuideSidebar';
import { Miniplayer } from './components/Miniplayer';
import { GlobalModals } from './components/Modals';
import { HomePage } from './pages/HomePage';
import { WatchPage } from './pages/WatchPage';
import { SearchPage } from './pages/SearchPage';
import { ShortsPage } from './pages/ShortsPage';
import { ChannelPage } from './pages/ChannelPage';
import {
  SubscriptionsPage,
  HistoryPage,
  YouPage,
  PlaylistPage,
  TrendingPage,
} from './pages/LibraryPages';
import { ReaEvidencePage } from './pages/ReaEvidencePage';

const AppShell: React.FC = () => {
  const { guideExpanded } = useApp();
  const location = useLocation();
  const isWatch = location.pathname.startsWith('/watch');

  const mainClass = isWatch
    ? 'yt-main'
    : guideExpanded
      ? 'yt-main with-expanded'
      : 'yt-main with-mini';

  return (
    <div className="yt-app">
      <Masthead />
      <GuideSidebar />
      <main className={mainClass}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/watch" element={<WatchPage />} />
          <Route path="/results" element={<SearchPage />} />
          <Route path="/shorts" element={<ShortsPage />} />
          <Route path="/shorts/:id" element={<ShortsPage />} />
          <Route path="/feed/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/feed/history" element={<HistoryPage />} />
          <Route path="/feed/you" element={<YouPage />} />
          <Route path="/feed/trending" element={<TrendingPage />} />
          <Route path="/playlist" element={<PlaylistPage />} />
          <Route path="/rea-evidence" element={<ReaEvidencePage />} />
          <Route path="/:handle" element={<ChannelPage />} />
        </Routes>
      </main>
      <Miniplayer />
      <GlobalModals />
    </div>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <AppProvider>
      <AppShell />
    </AppProvider>
  </BrowserRouter>
);

export default App;
