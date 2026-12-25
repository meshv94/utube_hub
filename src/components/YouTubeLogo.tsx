import React from 'react';

export const YouTubeLogo: React.FC = () => (
  <span className="yt-logo-link" style={{ padding: 0 }}>
    <svg width="29" height="20" viewBox="0 0 29 20" aria-hidden="true">
      <rect width="29" height="20" rx="5.5" fill="#FF0033" />
      <path d="M11.6 5.6L19.4 10L11.6 14.4V5.6Z" fill="#FFFFFF" />
    </svg>
    <span className="yt-logo-text">
      YouTube
      <span className="yt-logo-country">IN</span>
    </span>
  </span>
);
