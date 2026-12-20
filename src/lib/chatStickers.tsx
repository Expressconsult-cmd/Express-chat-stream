import React from 'react';

export interface ChatStickerDef {
  id: string;
  label: string;
  sublabel: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
  glyph: string;
}

export const CHAT_STICKERS: ChatStickerDef[] = [
  {
    id: 'on-air',
    label: 'ON AIR',
    sublabel: 'Rolling Live',
    bgFrom: '#DC2626',
    bgTo: '#991B1B',
    accent: '#FCA5A5',
    glyph: 'LIVE',
  },
  {
    id: 'hype',
    label: 'HYPE!',
    sublabel: 'Big Energy',
    bgFrom: '#2563EB',
    bgTo: '#1D4ED8',
    accent: '#93C5FD',
    glyph: '⚡',
  },
  {
    id: 'clap',
    label: 'BRAVO',
    sublabel: 'Standing Ovation',
    bgFrom: '#D97706',
    bgTo: '#B45309',
    accent: '#FDE68A',
    glyph: '👏',
  },
  {
    id: 'love-it',
    label: 'LOVE IT',
    sublabel: 'Pure Vibes',
    bgFrom: '#E11D48',
    bgTo: '#9F1239',
    accent: '#FDA4AF',
    glyph: '❤️',
  },
  {
    id: 'gg',
    label: 'GG!',
    sublabel: 'Well Played',
    bgFrom: '#059669',
    bgTo: '#047857',
    accent: '#6EE7B7',
    glyph: '🏆',
  },
  {
    id: 'mic-drop',
    label: 'MIC DROP',
    sublabel: 'Nailed That',
    bgFrom: '#4F46E5',
    bgTo: '#3730A3',
    accent: '#C7D2FE',
    glyph: '🎙️',
  },
  {
    id: 'welcome',
    label: 'WELCOME',
    sublabel: 'Glad You Are Here',
    bgFrom: '#0D9488',
    bgTo: '#115E59',
    accent: '#99F6E4',
    glyph: '👋',
  },
  {
    id: 'brb',
    label: 'BRB',
    sublabel: 'Back Right Back',
    bgFrom: '#334155',
    bgTo: '#0F172A',
    accent: '#CBD5E1',
    glyph: '☕',
  },
  {
    id: 'question',
    label: 'QUESTION',
    sublabel: 'Quick Ask',
    bgFrom: '#0284C7',
    bgTo: '#0369A1',
    accent: '#BAE6FD',
    glyph: '❓',
  },
  {
    id: 'fire',
    label: 'ON FIRE',
    sublabel: 'Unstoppable',
    bgFrom: '#EA580C',
    bgTo: '#9A3412',
    accent: '#FDBA74',
    glyph: '🔥',
  },
  {
    id: 'mind-blown',
    label: 'WHOA!',
    sublabel: 'Mind Blown',
    bgFrom: '#7C3AED',
    bgTo: '#5B21B6',
    accent: '#DDD6FE',
    glyph: '🤯',
  },
  {
    id: 'check-this',
    label: 'CHECK THIS',
    sublabel: 'Take A Look',
    bgFrom: '#0F172A',
    bgTo: '#1E293B',
    accent: '#38BDF8',
    glyph: '👀',
  },
];

export const STICKER_MAP: Record<string, ChatStickerDef> = Object.fromEntries(
  CHAT_STICKERS.map((s) => [s.id, s]),
);

export function StickerGraphic({
  stickerId,
  fallbackLabel,
  compact = false,
}: {
  stickerId: string;
  fallbackLabel?: string;
  compact?: boolean;
}) {
  const def = STICKER_MAP[stickerId];
  const label = def?.label || fallbackLabel || 'STICKER';
  const sublabel = def?.sublabel || 'Reaction';
  const bgFrom = def?.bgFrom || '#2563EB';
  const bgTo = def?.bgTo || '#1E40AF';
  const accent = def?.accent || '#BFDBFE';
  const glyph = def?.glyph || '★';

  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${bgFrom} 0%, ${bgTo} 100%)`,
      }}
      className={`relative overflow-hidden rounded-2xl border border-white/25 shadow-md select-none flex flex-col items-center justify-center text-white ${
        compact ? 'w-20 h-20 p-2' : 'w-32 h-28 px-3 py-2.5'
      }`}
    >
      <div
        style={{
          borderColor: accent,
        }}
        className="absolute inset-1 rounded-xl border border-dashed opacity-35 pointer-events-none"
      />
      <span
        className={`leading-none font-display font-black tracking-tight ${
          compact ? 'text-xl' : 'text-3xl'
        }`}
      >
        {glyph}
      </span>
      <span
        className={`mt-1.5 font-display font-extrabold tracking-wider uppercase leading-none text-center ${
          compact ? 'text-[10px]' : 'text-xs'
        }`}
      >
        {label}
      </span>
      {!compact && (
        <span
          style={{color: accent}}
          className="mt-0.5 text-[10px] font-medium tracking-tight opacity-90 text-center"
        >
          {sublabel}
        </span>
      )}
    </div>
  );
}

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '🔥', '👏', '😮'];

export const EMOJI_GROUPS: Array<{label: string; emojis: string[]}> = [
  {
    label: 'Expressions',
    emojis: [
      '😀', '😄', '😁', '😂', '🤣', '😊', '😍', '🥰',
      '😎', '🤩', '🥳', '🤔', '😮', '😭', '🙏', '🔥',
    ],
  },
  {
    label: 'Gestures',
    emojis: [
      '👍', '👎', '👏', '🙌', '🤝', '✌️', '💪', '👋',
      '🫡', '🫶', '👌', '✍️', '💯', '⚡', '✨', '🎉',
    ],
  },
  {
    label: 'Broadcast & Media',
    emojis: [
      '🎙️', '🎥', '📺', '🎧', '🔊', '🎬', '📸', '💬',
      '📌', '📎', '🚀', '🏆', '☕', '❤️', '💙', '✅',
    ],
  },
];

export const COMMON_EMOJI_ONLY_REGEX =
  /^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,12}$/u;

export function isPureEmojiText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/[a-zA-Z0-9]/.test(trimmed)) return false;
  return COMMON_EMOJI_ONLY_REGEX.test(trimmed);
}
