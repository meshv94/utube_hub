export interface Channel {
  id: string;
  handle: string;
  name: string;
  avatar: string;
  avatarBlobKey?: string;
  banner: string;
  bannerBlobKey?: string;
  verified: boolean;
  subscribers: number;
  subscribersText: string;
  description: string;
  videoCount: number;
  joinedDate: string;
  accentColor: string;
  isMine?: boolean;
}

export interface Chapter {
  title: string;
  startSec: number;
}

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface Video {
  id: string;
  title: string;
  channelId: string;
  thumbnail: string;
  thumbnailBlobKey?: string;
  videoUrl: string;
  videoBlobKey?: string;
  fileName?: string;
  fileSizeBytes?: number;
  originalFormat?: string;
  videoMime?: string;
  transcoding?: boolean;
  storedFile?: string;
  durationSec: number;
  durationText: string;
  views: number;
  viewsText: string;
  publishedAt: string;
  publishedTimestamp: number;
  uploadDate: 'hour' | 'today' | 'week' | 'month' | 'year';
  category: string;
  description: string;
  tags: string[];
  likes: number;
  isLive?: boolean;
  liveWatching?: number;
  isNew?: boolean;
  is4K?: boolean;
  hasCC?: boolean;
  isShort?: boolean;
  isLocalUpload?: boolean;
  courseLessons?: number;
  playlistId?: string;
  chapters?: Chapter[];
  captions?: CaptionCue[];
  ambientColors?: [string, string];
}

export interface CommentReply {
  id: string;
  author: string;
  handle: string;
  avatar: string;
  text: string;
  publishedAt: string;
  likes: number;
  likedByMe?: boolean;
  dislikedByMe?: boolean;
  isChannelOwner?: boolean;
}

export interface Comment {
  id: string;
  videoId: string;
  author: string;
  handle: string;
  avatar: string;
  text: string;
  publishedAt: string;
  timestamp: number;
  likes: number;
  pinned?: boolean;
  hearted?: boolean;
  isChannelOwner?: boolean;
  isMine?: boolean;
  replies: CommentReply[];
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  videoIds: string[];
  visibility: 'public' | 'unlisted' | 'private';
  system?: boolean;
  updatedAt: string;
  ownerChannelId?: string;
}

export interface CommunityPost {
  id: string;
  channelId: string;
  publishedAt: string;
  text: string;
  image?: string;
  likes: number;
  comments: number;
  pollOptions?: { id: string; label: string; votes: number }[];
}

export interface NotificationItem {
  id: string;
  channelId: string;
  videoId: string;
  text: string;
  publishedAt: string;
  read: boolean;
}

export interface UserProfile {
  signedIn: boolean;
  name: string;
  handle: string;
  email: string;
  avatar: string;
  avatarBlobKey?: string;
  channelId: string;
}

export interface HistoryEntry {
  videoId: string;
  watchedAt: number;
  progressSec: number;
}

export type ThemeMode = 'dark' | 'light';
export type GuideState = 'expanded' | 'mini' | 'hidden';
