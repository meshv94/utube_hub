import type { Channel, Video, Comment, Playlist, CommunityPost, NotificationItem } from '../types';

export const CATEGORIES = [
  'All',
  'Education',
  'Tech',
  'Music',
  'Gaming',
  'Design',
  'Vlog',
  'Podcasts',
  'Science',
  'Sports',
  'Recently uploaded',
  'New to you',
];

// Clean start: zero mock/test data. All videos, channels, comments, playlists,
// notifications, and community posts are created from real user uploads and actions.
export const CHANNELS: Channel[] = [];
export const VIDEOS: Video[] = [];
export const INITIAL_COMMENTS: Comment[] = [];
export const COMMUNITY_POSTS: CommunityPost[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'WL',
    title: 'Watch later',
    description: 'Videos you saved to watch later.',
    videoIds: [],
    visibility: 'private',
    system: true,
    updatedAt: 'Empty',
  },
  {
    id: 'LL',
    title: 'Liked videos',
    description: 'Videos you liked.',
    videoIds: [],
    visibility: 'private',
    system: true,
    updatedAt: 'Empty',
  },
];
