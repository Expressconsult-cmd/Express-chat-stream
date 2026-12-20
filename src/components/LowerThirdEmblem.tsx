import type {LowerThirdEmblemId} from '../types/stream';

export function LowerThirdEmblemSvg({
  emblem = 'sacred-crest',
  accentColor = '#D4AF37',
  textColor = '#FFFFFF',
  className = 'w-full h-full',
}: {
  emblem?: LowerThirdEmblemId;
  accentColor?: string;
  textColor?: string;
  className?: string;
}) {
  switch (emblem) {
    case 'sacred-crest':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          {/* Laurel wreath */}
          <path
            d="M17 44C12 37 11 26 16 18M15 39C11 33 11 24 14 19M47 44C52 37 53 26 48 18M49 39C53 33 53 24 50 19"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M20 48C25 52 39 52 44 48"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Cross + Open Emblem */}
          <path
            d="M32 13V34M25 20H39"
            stroke={accentColor}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M20 35C25 32 30 34 32 37C34 34 39 32 44 35V44C39 42 34 43 32 46C30 43 25 42 20 44V35Z"
            stroke={accentColor}
            strokeWidth="2"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.16"
          />
        </svg>
      );

    case 'sanctuary-arch':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 11L44 23V48H20V23L32 11Z"
            stroke={textColor}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.18"
          />
          <path
            d="M32 20V37M26 26H38"
            stroke={accentColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M24 48V39C24 35 27.6 32 32 32C36.4 32 40 35 40 39V48"
            stroke={textColor}
            strokeWidth="2"
          />
        </svg>
      );

    case 'modern-diamond':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 44L22 18L32 33L42 18L50 44"
            stroke={accentColor}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 44L32 29L42 44"
            stroke={textColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'broadcast-shield':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 10L49 17V31C49 42.5 41.5 50.5 32 54C22.5 50.5 15 42.5 15 31V17L32 10Z"
            stroke={accentColor}
            strokeWidth="2.5"
            fill={accentColor}
            fillOpacity="0.16"
          />
          <path
            d="M24 31L30 37L42 23"
            stroke={textColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'royal-crown':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M14 44L17 22L27 31L32 18L37 31L47 22L50 44H14Z"
            stroke={accentColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.2"
          />
          <rect x="15" y="47" width="34" height="4" rx="2" fill={accentColor} />
        </svg>
      );

    case 'worship-flame':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M33 11C33 11 45 21 45 34C45 43.5 39 50 32 50C25 50 19 43.5 19 35C19 28 24 23 26 20C26 25 29 27 31 27C30 22 31 15 33 11Z"
            stroke={accentColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.2"
          />
          <path
            d="M32 31C35 34 37 37.5 37 41C37 44.5 34.8 47 32 47C29.2 47 27 44.5 27 41C27 37.5 29 34 32 31Z"
            fill={textColor}
            fillOpacity="0.9"
          />
        </svg>
      );

    case 'podcast-mic':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="25"
            y="14"
            width="14"
            height="22"
            rx="7"
            stroke={accentColor}
            strokeWidth="2.8"
            fill={accentColor}
            fillOpacity="0.2"
          />
          <path
            d="M18 31C18 39 24.3 45 32 45C39.7 45 46 39 46 31M32 45V52M24 52H40"
            stroke={textColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'live-signal':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="5" fill={accentColor} />
          <path
            d="M23 26C18.5 30.5 18.5 37.5 23 42M41 26C45.5 30.5 45.5 37.5 41 42"
            stroke={textColor}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M16 19C8.5 27 8.5 41 16 49M48 19C55.5 27 55.5 41 48 49"
            stroke={accentColor}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'global-reach':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="19"
            stroke={accentColor}
            strokeWidth="2.4"
            fill={accentColor}
            fillOpacity="0.12"
          />
          <ellipse cx="32" cy="32" rx="9" ry="19" stroke={textColor} strokeWidth="2" />
          <path d="M14 26H50M14 38H50" stroke={textColor} strokeWidth="2" />
        </svg>
      );

    case 'studio-spark':
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 10L37 27L54 32L37 37L32 54L27 37L10 32L27 27L32 10Z"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
            fill={accentColor}
            fillOpacity="0.2"
          />
          <circle cx="32" cy="32" r="4.5" fill={textColor} />
        </svg>
      );
  }
}
