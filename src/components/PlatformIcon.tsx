import type {Platform} from '../types/stream';

export const PLATFORM_META: Record<
  Platform,
  {label: string; color: string; short: string}
> = {
  twitch: {label: 'Twitch', color: '#9146FF', short: 'TW'},
  youtube: {label: 'YouTube', color: '#FF0000', short: 'YT'},
  kick: {label: 'Kick', color: '#53FC18', short: 'KK'},
  tiktok: {label: 'TikTok', color: '#FE2C55', short: 'TT'},
  discord: {label: 'Discord', color: '#5865F2', short: 'DC'},
  custom: {label: 'Studio', color: '#2563EB', short: 'ST'},
};

export function PlatformIcon({
  platform,
  className = 'w-4 h-4',
}: {
  platform: Platform;
  className?: string;
}) {
  const color = PLATFORM_META[platform]?.color || '#2563EB';

  switch (platform) {
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="Twitch">
          <path d="M4.265 2L2 5.833v14.5h5.217V22h2.783l2.087-1.667h3.13L22 14.5V2H4.265zm15.652 11.667l-2.783 2.5h-4.521l-2.435 1.944v-1.944H5.304V4.083h14.613v9.584zM16.435 7.5h-2.087v5h2.087v-5zm-5.218 0H9.13v5h2.087v-5z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="YouTube">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'kick':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="Kick">
          <path d="M4 3h5.2v6.1L14.8 3H20l-6.6 8.2L20.4 21h-5.6l-5.6-7.2V21H4V3z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="TikTok">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="Discord">
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill={color} aria-label="Studio">
          <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V5z" />
        </svg>
      );
  }
}
