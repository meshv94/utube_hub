import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type {
  Channel,
  Chapter,
  Comment,
  CommunityPost,
  HistoryEntry,
  NotificationItem,
  Playlist,
  ThemeMode,
  UserProfile,
  Video,
} from '../types';
import { INITIAL_PLAYLISTS } from '../data/seed';
import { formatCount, formatTime, makeAvatarSvg, makeSvgThumb } from '../utils/format';
import {
  clearAllMediaBlobs,
  deleteMediaBlob,
  getMediaBlob,
  probeVideoFile,
  putMediaBlob,
} from '../utils/mediaDb';

interface Toast {
  id: string;
  message: string;
}

interface MiniplayerState {
  videoId: string;
  currentTime: number;
  paused: boolean;
}

export interface UploadVideoInput {
  title: string;
  description: string;
  category: string;
  tags?: string[];
  isShort: boolean;
  channelId?: string;
  videoFile?: File | null;
  videoUrl?: string;
  thumbnailFile?: File | null;
  chapters?: Chapter[];
}

interface AppState {
  theme: ThemeMode;
  videos: Video[];
  channels: Channel[];
  comments: Comment[];
  communityPosts: CommunityPost[];
  playlists: Playlist[];
  notifications: NotificationItem[];
  subscriptions: string[];
  likedVideos: string[];
  dislikedVideos: string[];
  likedComments: string[];
  dislikedComments: string[];
  history: HistoryEntry[];
  historyPaused: boolean;
  searchHistory: string[];
  autoplay: boolean;
  ambientMode: boolean;
  pollVotes: Record<string, string>;
  queue: string[];
  user: UserProfile;
}

const OLD_STORAGE_KEY = 'yt_rea_clone_state_v1';
const STORAGE_KEY = 'yt_rea_clone_real_v2';

function createDefaultChannel(): Channel {
  return {
    id: 'ch-mine',
    handle: 'mychannel',
    name: 'My Channel',
    avatar: makeAvatarSvg('MC', '#0ea5e9'),
    banner: makeSvgThumb('My Channel', 'Upload your real videos & Shorts', '#0f172a', '#2563eb', 1280, 260),
    verified: false,
    subscribers: 0,
    subscribersText: '0 subscribers',
    description: 'Your personal channel. Click Edit channel to set your real name, handle, avatar, banner, and bio.',
    videoCount: 0,
    joinedDate: `Joined ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
    accentColor: '#0ea5e9',
    isMine: true,
  };
}

function createDefaultState(): AppState {
  const myCh = createDefaultChannel();
  return {
    theme: 'dark',
    videos: [],
    channels: [myCh],
    comments: [],
    communityPosts: [],
    playlists: INITIAL_PLAYLISTS,
    notifications: [],
    subscriptions: [],
    likedVideos: [],
    dislikedVideos: [],
    likedComments: [],
    dislikedComments: [],
    history: [],
    historyPaused: false,
    searchHistory: [],
    autoplay: true,
    ambientMode: true,
    pollVotes: {},
    queue: [],
    user: {
      signedIn: true,
      name: myCh.name,
      handle: `@${myCh.handle}`,
      email: '',
      avatar: myCh.avatar,
      channelId: myCh.id,
    },
  };
}

function loadState(): AppState {
  try {
    // Purge legacy v1 mock/test data if present
    localStorage.removeItem(OLD_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = createDefaultState();
    const channels = parsed.channels?.length ? parsed.channels : def.channels;
    return {
      ...def,
      ...parsed,
      channels,
      videos: parsed.videos ?? [],
      comments: parsed.comments ?? [],
      communityPosts: parsed.communityPosts ?? [],
      playlists: parsed.playlists?.length ? parsed.playlists : INITIAL_PLAYLISTS,
      notifications: parsed.notifications ?? [],
    };
  } catch {
    return createDefaultState();
  }
}

interface AppContextValue extends AppState {
  mediaReady: boolean;
  guideExpanded: boolean;
  setGuideExpanded: (v: boolean) => void;
  toggleGuide: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  miniplayer: MiniplayerState | null;
  openMiniplayer: (videoId: string, currentTime: number, paused?: boolean) => void;
  closeMiniplayer: () => void;
  toasts: Toast[];
  showToast: (message: string) => void;
  toggleTheme: () => void;
  toggleSubscribe: (channelId: string) => void;
  toggleLikeVideo: (videoId: string) => void;
  toggleDislikeVideo: (videoId: string) => void;
  toggleSaveToPlaylist: (playlistId: string, videoId: string) => void;
  createPlaylist: (title: string, description: string, visibility: 'public' | 'unlisted' | 'private', initialVideoId?: string) => Playlist;
  removeFromPlaylist: (playlistId: string, videoId: string) => void;
  addComment: (videoId: string, text: string) => void;
  deleteComment: (commentId: string) => void;
  addReply: (commentId: string, text: string) => void;
  toggleLikeComment: (commentId: string) => void;
  toggleDislikeComment: (commentId: string) => void;
  recordHistory: (videoId: string, progressSec?: number) => void;
  incrementView: (videoId: string) => void;
  removeHistoryItem: (videoId: string) => void;
  clearHistory: () => void;
  toggleHistoryPaused: () => void;
  addSearchQuery: (q: string) => void;
  removeSearchQuery: (q: string) => void;
  toggleAutoplay: () => void;
  toggleAmbientMode: () => void;
  markNotificationsRead: () => void;
  votePoll: (postId: string, optionId: string) => void;
  addCommunityPost: (channelId: string, text: string, pollOptions?: string[]) => void;
  addToQueue: (videoId: string) => void;
  uploadVideo: (data: UploadVideoInput) => Promise<Video>;
  deleteVideo: (videoId: string) => Promise<void>;
  updateChannelProfile: (data: {
    channelId: string;
    name: string;
    handle: string;
    description: string;
    avatarFile?: File | null;
    bannerFile?: File | null;
  }) => Promise<void>;
  resetAllData: () => Promise<void>;
  toggleSignIn: () => void;
  getChannel: (id: string) => Channel | undefined;
  getVideo: (id: string) => Video | undefined;
  resolveMediaUrl: (video: Video) => string;
  resolveThumbUrl: (video: Video) => string;
  resolveChannelAvatar: (ch?: Channel) => string;
  resolveChannelBanner: (ch?: Channel) => string;
  shareModalVideo: Video | null;
  setShareModalVideo: (v: Video | null) => void;
  saveModalVideoId: string | null;
  setSaveModalVideoId: (id: string | null) => void;
  createModalOpen: boolean;
  setCreateModalOpen: (v: boolean) => void;
  profileModalOpen: boolean;
  setProfileModalOpen: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadState);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [mediaReady, setMediaReady] = useState(false);
  const mediaUrlsRef = useRef<Record<string, string>>({});

  const [guideExpanded, setGuideExpanded] = useState<boolean>(() => window.innerWidth >= 1320);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [miniplayer, setMiniplayer] = useState<MiniplayerState | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [shareModalVideo, setShareModalVideo] = useState<Video | null>(null);
  const [saveModalVideoId, setSaveModalVideoId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Hydrate all IndexedDB blob keys into live Object URLs on mount
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const keys = new Set<string>();
      for (const v of state.videos) {
        if (v.videoBlobKey) keys.add(v.videoBlobKey);
        if (v.thumbnailBlobKey) keys.add(v.thumbnailBlobKey);
      }
      for (const ch of state.channels) {
        if (ch.avatarBlobKey) keys.add(ch.avatarBlobKey);
        if (ch.bannerBlobKey) keys.add(ch.bannerBlobKey);
      }
      if (state.user.avatarBlobKey) keys.add(state.user.avatarBlobKey);

      const loaded: Record<string, string> = {};
      for (const key of keys) {
        if (mediaUrlsRef.current[key]) continue;
        try {
          const blob = await getMediaBlob(key);
          if (blob && !cancelled) {
            loaded[key] = URL.createObjectURL(blob);
          }
        } catch {
          // ignore unreadable blob
        }
      }
      if (!cancelled) {
        if (Object.keys(loaded).length > 0) {
          mediaUrlsRef.current = { ...mediaUrlsRef.current, ...loaded };
          setMediaUrls({ ...mediaUrlsRef.current });
        }
        setMediaReady(true);
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  // Persist metadata only (never blob: URLs)
  useEffect(() => {
    try {
      const serializable: AppState = {
        ...state,
        videos: state.videos.map((v) => ({
          ...v,
          videoUrl: v.videoBlobKey ? '' : v.videoUrl,
          thumbnail: v.thumbnailBlobKey ? '' : v.thumbnail,
        })),
        channels: state.channels.map((ch) => ({
          ...ch,
          avatar: ch.avatarBlobKey ? '' : ch.avatar,
          banner: ch.bannerBlobKey ? '' : ch.banner,
        })),
        user: {
          ...state.user,
          avatar: state.user.avatarBlobKey ? '' : state.user.avatar,
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const registerBlobUrl = useCallback((key: string, blob: Blob) => {
    if (mediaUrlsRef.current[key]) URL.revokeObjectURL(mediaUrlsRef.current[key]);
    const url = URL.createObjectURL(blob);
    mediaUrlsRef.current = { ...mediaUrlsRef.current, [key]: url };
    setMediaUrls({ ...mediaUrlsRef.current });
    return url;
  }, []);

  const showToast = useCallback((message: string) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const toggleGuide = useCallback(() => {
    if (window.innerWidth < 1320) {
      setDrawerOpen((v) => !v);
    } else {
      setGuideExpanded((v) => !v);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setState((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const toggleSubscribe = useCallback(
    (channelId: string) => {
      setState((s) => {
        const exists = s.subscriptions.includes(channelId);
        const ch = s.channels.find((c) => c.id === channelId);
        showToast(exists ? `Unsubscribed from ${ch?.name ?? 'channel'}` : `Subscribed to ${ch?.name ?? 'channel'}`);
        return {
          ...s,
          subscriptions: exists
            ? s.subscriptions.filter((id) => id !== channelId)
            : [...s.subscriptions, channelId],
        };
      });
    },
    [showToast]
  );

  const toggleLikeVideo = useCallback(
    (videoId: string) => {
      setState((s) => {
        const liked = s.likedVideos.includes(videoId);
        const nextLiked = liked ? s.likedVideos.filter((id) => id !== videoId) : [videoId, ...s.likedVideos];
        const nextDisliked = s.dislikedVideos.filter((id) => id !== videoId);
        const nextPlaylists = s.playlists.map((pl) =>
          pl.id === 'LL'
            ? {
                ...pl,
                videoIds: liked ? pl.videoIds.filter((id) => id !== videoId) : [videoId, ...pl.videoIds.filter((id) => id !== videoId)],
                updatedAt: 'Updated just now',
              }
            : pl
        );
        showToast(liked ? 'Removed from Liked videos' : 'Added to Liked videos');
        return { ...s, likedVideos: nextLiked, dislikedVideos: nextDisliked, playlists: nextPlaylists };
      });
    },
    [showToast]
  );

  const toggleDislikeVideo = useCallback((videoId: string) => {
    setState((s) => {
      const disliked = s.dislikedVideos.includes(videoId);
      return {
        ...s,
        dislikedVideos: disliked ? s.dislikedVideos.filter((id) => id !== videoId) : [videoId, ...s.dislikedVideos],
        likedVideos: s.likedVideos.filter((id) => id !== videoId),
      };
    });
  }, []);

  const toggleSaveToPlaylist = useCallback(
    (playlistId: string, videoId: string) => {
      setState((s) => {
        const pl = s.playlists.find((p) => p.id === playlistId);
        const exists = pl?.videoIds.includes(videoId);
        showToast(exists ? `Removed from ${pl?.title}` : `Saved to ${pl?.title}`);
        return {
          ...s,
          playlists: s.playlists.map((p) =>
            p.id === playlistId
              ? {
                  ...p,
                  videoIds: exists ? p.videoIds.filter((id) => id !== videoId) : [videoId, ...p.videoIds],
                  updatedAt: 'Updated just now',
                }
              : p
          ),
        };
      });
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    (title: string, description: string, visibility: 'public' | 'unlisted' | 'private', initialVideoId?: string) => {
      const pl: Playlist = {
        id: `pl-${Date.now()}`,
        title: title.trim() || 'Untitled Playlist',
        description: description.trim(),
        visibility,
        videoIds: initialVideoId ? [initialVideoId] : [],
        updatedAt: 'Created just now',
        ownerChannelId: state.user.channelId,
      };
      setState((s) => ({ ...s, playlists: [...s.playlists, pl] }));
      showToast(`Created playlist "${pl.title}"`);
      return pl;
    },
    [showToast, state.user.channelId]
  );

  const removeFromPlaylist = useCallback(
    (playlistId: string, videoId: string) => {
      setState((s) => ({
        ...s,
        playlists: s.playlists.map((p) =>
          p.id === playlistId ? { ...p, videoIds: p.videoIds.filter((id) => id !== videoId) } : p
        ),
      }));
      showToast('Removed from playlist');
    },
    [showToast]
  );

  const addComment = useCallback(
    (videoId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((s) => {
        const avatar = s.user.avatarBlobKey ? mediaUrlsRef.current[s.user.avatarBlobKey] || s.user.avatar : s.user.avatar;
        return {
          ...s,
          comments: [
            {
              id: `c-${Date.now()}`,
              videoId,
              author: s.user.name,
              handle: s.user.handle,
              avatar,
              text: trimmed,
              publishedAt: 'Just now',
              timestamp: Date.now(),
              likes: 0,
              isMine: true,
              isChannelOwner: true,
              replies: [],
            },
            ...s.comments,
          ],
        };
      });
      showToast('Comment posted');
    },
    [showToast]
  );

  const deleteComment = useCallback(
    (commentId: string) => {
      setState((s) => ({ ...s, comments: s.comments.filter((c) => c.id !== commentId) }));
      showToast('Comment deleted');
    },
    [showToast]
  );

  const addReply = useCallback(
    (commentId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setState((s) => ({
        ...s,
        comments: s.comments.map((c) =>
          c.id === commentId
            ? {
                ...c,
                replies: [
                  ...c.replies,
                  {
                    id: `r-${Date.now()}`,
                    author: s.user.name,
                    handle: s.user.handle,
                    avatar: s.user.avatarBlobKey ? mediaUrlsRef.current[s.user.avatarBlobKey] || s.user.avatar : s.user.avatar,
                    text: trimmed,
                    publishedAt: 'Just now',
                    likes: 0,
                  },
                ],
              }
            : c
        ),
      }));
      showToast('Reply added');
    },
    [showToast]
  );

  const toggleLikeComment = useCallback((commentId: string) => {
    setState((s) => {
      const exists = s.likedComments.includes(commentId);
      return {
        ...s,
        likedComments: exists ? s.likedComments.filter((id) => id !== commentId) : [...s.likedComments, commentId],
        dislikedComments: s.dislikedComments.filter((id) => id !== commentId),
      };
    });
  }, []);

  const toggleDislikeComment = useCallback((commentId: string) => {
    setState((s) => {
      const exists = s.dislikedComments.includes(commentId);
      return {
        ...s,
        dislikedComments: exists
          ? s.dislikedComments.filter((id) => id !== commentId)
          : [...s.dislikedComments, commentId],
        likedComments: s.likedComments.filter((id) => id !== commentId),
      };
    });
  }, []);

  const recordHistory = useCallback((videoId: string, progressSec = 0) => {
    setState((s) => {
      if (s.historyPaused) return s;
      const filtered = s.history.filter((h) => h.videoId !== videoId);
      return {
        ...s,
        history: [{ videoId, watchedAt: Date.now(), progressSec }, ...filtered].slice(0, 60),
      };
    });
  }, []);

  const incrementView = useCallback((videoId: string) => {
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) => {
        if (v.id !== videoId) return v;
        const nextViews = v.views + 1;
        return {
          ...v,
          views: nextViews,
          viewsText: `${formatCount(nextViews)} ${nextViews === 1 ? 'view' : 'views'}`,
        };
      }),
    }));
  }, []);

  const removeHistoryItem = useCallback((videoId: string) => {
    setState((s) => ({ ...s, history: s.history.filter((h) => h.videoId !== videoId) }));
  }, []);

  const clearHistory = useCallback(() => {
    setState((s) => ({ ...s, history: [] }));
    showToast('Watch history cleared');
  }, [showToast]);

  const toggleHistoryPaused = useCallback(() => {
    setState((s) => {
      showToast(!s.historyPaused ? 'Watch history paused' : 'Watch history resumed');
      return { ...s, historyPaused: !s.historyPaused };
    });
  }, [showToast]);

  const addSearchQuery = useCallback((q: string) => {
    const t = q.trim();
    if (!t) return;
    setState((s) => ({
      ...s,
      searchHistory: [t, ...s.searchHistory.filter((item) => item.toLowerCase() !== t.toLowerCase())].slice(0, 10),
    }));
  }, []);

  const removeSearchQuery = useCallback((q: string) => {
    setState((s) => ({ ...s, searchHistory: s.searchHistory.filter((item) => item !== q) }));
  }, []);

  const toggleAutoplay = useCallback(() => {
    setState((s) => {
      showToast(!s.autoplay ? 'Autoplay is on' : 'Autoplay is off');
      return { ...s, autoplay: !s.autoplay };
    });
  }, [showToast]);

  const toggleAmbientMode = useCallback(() => {
    setState((s) => ({ ...s, ambientMode: !s.ambientMode }));
  }, []);

  const markNotificationsRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  const votePoll = useCallback((postId: string, optionId: string) => {
    setState((s) => ({ ...s, pollVotes: { ...s.pollVotes, [postId]: optionId } }));
  }, []);

  const addCommunityPost = useCallback(
    (channelId: string, text: string, pollOptions?: string[]) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const cleanOpts = (pollOptions ?? [])
        .map((o) => o.trim())
        .filter(Boolean)
        .map((label, i) => ({ id: `opt-${Date.now()}-${i}`, label, votes: 0 }));
      setState((s) => ({
        ...s,
        communityPosts: [
          {
            id: `cp-${Date.now()}`,
            channelId,
            publishedAt: 'Just now',
            text: trimmed,
            likes: 0,
            comments: 0,
            pollOptions: cleanOpts.length >= 2 ? cleanOpts : undefined,
          },
          ...s.communityPosts,
        ],
      }));
      showToast('Post published');
    },
    [showToast]
  );

  const addToQueue = useCallback(
    (videoId: string) => {
      setState((s) => ({
        ...s,
        queue: s.queue.includes(videoId) ? s.queue : [...s.queue, videoId],
      }));
      showToast('Added to queue');
    },
    [showToast]
  );

  const uploadVideo = useCallback(
    async (data: UploadVideoInput): Promise<Video> => {
      const id = `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const ownerId = data.channelId ?? state.user.channelId;

      let videoBlobKey: string | undefined;
      let thumbnailBlobKey: string | undefined;
      let videoUrl = data.videoUrl?.trim() ?? '';
      let durationSec = 0;
      let fallbackThumb = makeSvgThumb(
        data.title,
        data.isShort ? 'Short' : data.category,
        '#0f172a',
        '#be123c',
        data.isShort ? 360 : 640,
        data.isShort ? 640 : 360
      );

      if (data.videoFile) {
        videoBlobKey = `video:${id}`;
        await putMediaBlob(videoBlobKey, data.videoFile);
        videoUrl = registerBlobUrl(videoBlobKey, data.videoFile);

        try {
          const probed = await probeVideoFile(data.videoFile);
          durationSec = probed.durationSec;
          if (!data.thumbnailFile && probed.posterBlob) {
            thumbnailBlobKey = `thumb:${id}`;
            await putMediaBlob(thumbnailBlobKey, probed.posterBlob);
            fallbackThumb = registerBlobUrl(thumbnailBlobKey, probed.posterBlob);
          }
        } catch {
          // continue without probed poster
        }
      }

      if (data.thumbnailFile) {
        thumbnailBlobKey = `thumb:${id}`;
        await putMediaBlob(thumbnailBlobKey, data.thumbnailFile);
        fallbackThumb = registerBlobUrl(thumbnailBlobKey, data.thumbnailFile);
      }

      const newVideo: Video = {
        id,
        title: data.title.trim(),
        channelId: ownerId,
        thumbnail: fallbackThumb,
        thumbnailBlobKey,
        videoUrl,
        videoBlobKey,
        fileName: data.videoFile?.name,
        fileSizeBytes: data.videoFile?.size,
        durationSec,
        durationText: durationSec > 0 ? formatTime(durationSec) : data.isShort ? 'Short' : 'Video',
        views: 0,
        viewsText: '0 views',
        publishedAt: 'Just now',
        publishedTimestamp: Date.now(),
        uploadDate: 'today',
        category: data.category,
        description: data.description.trim(),
        tags: (data.tags ?? []).map((t) => (t.startsWith('#') ? t : `#${t}`)),
        likes: 0,
        isNew: true,
        isShort: data.isShort,
        isLocalUpload: Boolean(data.videoFile),
        chapters: data.chapters?.length ? data.chapters : undefined,
        ambientColors: ['#be123c', '#0f172a'],
      };

      setState((s) => ({
        ...s,
        videos: [newVideo, ...s.videos],
        channels: s.channels.map((ch) =>
          ch.id === ownerId ? { ...ch, videoCount: ch.videoCount + 1 } : ch
        ),
        notifications: [
          {
            id: `n-${Date.now()}`,
            channelId: ownerId,
            videoId: newVideo.id,
            text: `Published: ${newVideo.title}`,
            publishedAt: 'Just now',
            read: false,
          },
          ...s.notifications,
        ].slice(0, 20),
      }));

      showToast(`Published "${newVideo.title}"`);
      return newVideo;
    },
    [registerBlobUrl, showToast, state.user.channelId]
  );

  const deleteVideo = useCallback(
    async (videoId: string) => {
      const target = state.videos.find((v) => v.id === videoId);
      if (target?.videoBlobKey) {
        await deleteMediaBlob(target.videoBlobKey).catch(() => {});
        if (mediaUrlsRef.current[target.videoBlobKey]) {
          URL.revokeObjectURL(mediaUrlsRef.current[target.videoBlobKey]);
          delete mediaUrlsRef.current[target.videoBlobKey];
        }
      }
      if (target?.thumbnailBlobKey) {
        await deleteMediaBlob(target.thumbnailBlobKey).catch(() => {});
        if (mediaUrlsRef.current[target.thumbnailBlobKey]) {
          URL.revokeObjectURL(mediaUrlsRef.current[target.thumbnailBlobKey]);
          delete mediaUrlsRef.current[target.thumbnailBlobKey];
        }
      }
      setMediaUrls({ ...mediaUrlsRef.current });
      if (miniplayer?.videoId === videoId) setMiniplayer(null);

      setState((s) => ({
        ...s,
        videos: s.videos.filter((v) => v.id !== videoId),
        comments: s.comments.filter((c) => c.videoId !== videoId),
        history: s.history.filter((h) => h.videoId !== videoId),
        likedVideos: s.likedVideos.filter((id) => id !== videoId),
        dislikedVideos: s.dislikedVideos.filter((id) => id !== videoId),
        notifications: s.notifications.filter((n) => n.videoId !== videoId),
        playlists: s.playlists.map((pl) => ({
          ...pl,
          videoIds: pl.videoIds.filter((id) => id !== videoId),
        })),
        channels: target
          ? s.channels.map((ch) =>
              ch.id === target.channelId
                ? { ...ch, videoCount: Math.max(0, ch.videoCount - 1) }
                : ch
            )
          : s.channels,
      }));
      showToast('Video deleted');
    },
    [miniplayer?.videoId, showToast, state.videos]
  );

  const updateChannelProfile = useCallback(
    async (data: {
      channelId: string;
      name: string;
      handle: string;
      description: string;
      avatarFile?: File | null;
      bannerFile?: File | null;
    }) => {
      const cleanName = data.name.trim() || 'My Channel';
      const cleanHandle = data.handle.trim().replace(/^@/, '').replace(/\s+/g, '').toLowerCase() || 'mychannel';
      let avatarBlobKey: string | undefined;
      let bannerBlobKey: string | undefined;
      let avatarUrl: string | undefined;
      let bannerUrl: string | undefined;

      if (data.avatarFile) {
        avatarBlobKey = `avatar:${data.channelId}`;
        await putMediaBlob(avatarBlobKey, data.avatarFile);
        avatarUrl = registerBlobUrl(avatarBlobKey, data.avatarFile);
      }
      if (data.bannerFile) {
        bannerBlobKey = `banner:${data.channelId}`;
        await putMediaBlob(bannerBlobKey, data.bannerFile);
        bannerUrl = registerBlobUrl(bannerBlobKey, data.bannerFile);
      }

      setState((s) => ({
        ...s,
        channels: s.channels.map((ch) => {
          if (ch.id !== data.channelId) return ch;
          return {
            ...ch,
            name: cleanName,
            handle: cleanHandle,
            description: data.description.trim(),
            avatarBlobKey: avatarBlobKey ?? ch.avatarBlobKey,
            avatar: avatarUrl ?? (ch.avatarBlobKey ? ch.avatar : makeAvatarSvg(cleanName.slice(0, 2), ch.accentColor)),
            bannerBlobKey: bannerBlobKey ?? ch.bannerBlobKey,
            banner: bannerUrl ?? ch.banner,
          };
        }),
        user:
          s.user.channelId === data.channelId
            ? {
                ...s.user,
                name: cleanName,
                handle: `@${cleanHandle}`,
                avatarBlobKey: avatarBlobKey ?? s.user.avatarBlobKey,
                avatar: avatarUrl ?? (s.user.avatarBlobKey ? s.user.avatar : makeAvatarSvg(cleanName.slice(0, 2), '#0ea5e9')),
              }
            : s.user,
      }));
      showToast('Channel profile saved');
    },
    [registerBlobUrl, showToast]
  );

  const resetAllData = useCallback(async () => {
    for (const url of Object.values(mediaUrlsRef.current)) {
      URL.revokeObjectURL(url);
    }
    mediaUrlsRef.current = {};
    setMediaUrls({});
    await clearAllMediaBlobs().catch(() => {});
    localStorage.removeItem(STORAGE_KEY);
    setMiniplayer(null);
    setState(createDefaultState());
    showToast('All local data cleared');
  }, [showToast]);

  const toggleSignIn = useCallback(() => {
    setState((s) => {
      showToast(s.user.signedIn ? 'Signed out' : `Signed in as ${s.user.name}`);
      return { ...s, user: { ...s.user, signedIn: !s.user.signedIn } };
    });
  }, [showToast]);

  const openMiniplayer = useCallback((videoId: string, currentTime: number, paused = false) => {
    setMiniplayer({ videoId, currentTime, paused });
  }, []);

  const closeMiniplayer = useCallback(() => setMiniplayer(null), []);

  const getChannel = useCallback((id: string) => state.channels.find((c) => c.id === id), [state.channels]);
  const getVideo = useCallback((id: string) => state.videos.find((v) => v.id === id), [state.videos]);

  const resolveMediaUrl = useCallback(
    (v: Video) => (v.videoBlobKey ? mediaUrls[v.videoBlobKey] ?? '' : v.videoUrl),
    [mediaUrls]
  );

  const resolveThumbUrl = useCallback(
    (v: Video) => {
      if (v.thumbnailBlobKey && mediaUrls[v.thumbnailBlobKey]) return mediaUrls[v.thumbnailBlobKey];
      if (v.thumbnail) return v.thumbnail;
      return makeSvgThumb(
        v.title,
        v.isShort ? 'Short' : v.category,
        v.ambientColors?.[0] ?? '#1e293b',
        v.ambientColors?.[1] ?? '#0f172a',
        v.isShort ? 360 : 640,
        v.isShort ? 640 : 360
      );
    },
    [mediaUrls]
  );

  const resolveChannelAvatar = useCallback(
    (ch?: Channel) => {
      if (!ch) return makeAvatarSvg('U', '#334155');
      if (ch.avatarBlobKey && mediaUrls[ch.avatarBlobKey]) return mediaUrls[ch.avatarBlobKey];
      return ch.avatar || makeAvatarSvg(ch.name.slice(0, 2), ch.accentColor);
    },
    [mediaUrls]
  );

  const resolveChannelBanner = useCallback(
    (ch?: Channel) => {
      if (!ch) return makeSvgThumb('Channel', '', '#0f172a', '#1e293b', 1280, 260);
      if (ch.bannerBlobKey && mediaUrls[ch.bannerBlobKey]) return mediaUrls[ch.bannerBlobKey];
      return ch.banner;
    },
    [mediaUrls]
  );

  const hydratedUser: UserProfile = {
    ...state.user,
    avatar:
      state.user.avatarBlobKey && mediaUrls[state.user.avatarBlobKey]
        ? mediaUrls[state.user.avatarBlobKey]
        : state.user.avatar || makeAvatarSvg(state.user.name.slice(0, 2), '#0ea5e9'),
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        user: hydratedUser,
        mediaReady,
        guideExpanded,
        setGuideExpanded,
        toggleGuide,
        drawerOpen,
        setDrawerOpen,
        miniplayer,
        openMiniplayer,
        closeMiniplayer,
        toasts,
        showToast,
        toggleTheme,
        toggleSubscribe,
        toggleLikeVideo,
        toggleDislikeVideo,
        toggleSaveToPlaylist,
        createPlaylist,
        removeFromPlaylist,
        addComment,
        deleteComment,
        addReply,
        toggleLikeComment,
        toggleDislikeComment,
        recordHistory,
        incrementView,
        removeHistoryItem,
        clearHistory,
        toggleHistoryPaused,
        addSearchQuery,
        removeSearchQuery,
        toggleAutoplay,
        toggleAmbientMode,
        markNotificationsRead,
        votePoll,
        addCommunityPost,
        addToQueue,
        uploadVideo,
        deleteVideo,
        updateChannelProfile,
        resetAllData,
        toggleSignIn,
        getChannel,
        getVideo,
        resolveMediaUrl,
        resolveThumbUrl,
        resolveChannelAvatar,
        resolveChannelBanner,
        shareModalVideo,
        setShareModalVideo,
        saveModalVideoId,
        setSaveModalVideoId,
        createModalOpen,
        setCreateModalOpen,
        profileModalOpen,
        setProfileModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
