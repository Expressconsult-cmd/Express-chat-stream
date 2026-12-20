import type {MessagePart} from '../types/stream';

// Fallback map for any legacy or third-party webhook shortcodes
const SHORTCODE_TO_UNICODE: Record<string, string> = {
  ':face_with_tears_of_joy:': '😂',
  ':joy:': '😂',
  ':rolling_on_the_floor_laughing:': '🤣',
  ':rofl:': '🤣',
  ':loudly_crying_face:': '😭',
  ':sob:': '😭',
  ':smiling_face_with_heart_eyes:': '😍',
  ':heart_eyes:': '😍',
  ':smiling_face_with_hearts:': '🥰',
  ':red_heart:': '❤️',
  ':heart:': '❤️',
  ':fire:': '🔥',
  ':100:': '💯',
  ':hundred_points:': '💯',
  ':thumbs_up:': '👍',
  ':thumbsup:': '👍',
  ':+1:': '👍',
  ':clapping_hands:': '👏',
  ':clap:': '👏',
  ':folded_hands:': '🙏',
  ':pray:': '🙏',
  ':sparkles:': '✨',
  ':party_popper:': '🎉',
  ':tada:': '🎉',
  ':rocket:': '🚀',
  ':raising_hands:': '🙌',
  ':eyes:': '👀',
  ':smiling_face_with_sunglasses:': '😎',
  ':sunglasses:': '😎',
  ':grinning_face_with_sweat:': '😅',
  ':sweat_smile:': '😅',
  ':thinking_face:': '🤔',
  ':thinking:': '🤔',
  ':star:': '⭐',
  ':crown:': '👑',
  ':muscle:': '💪',
  ':flexed_biceps:': '💪',
  ':waving_hand:': '👋',
  ':wave:': '👋',
  ':white_check_mark:': '✅',
  ':check_mark_button:': '✅',
};

export function normalizeShortcodes(text: string): string {
  return text.replace(/:[a-z0-9_+-]+:/gi, (token) => {
    const mapped = SHORTCODE_TO_UNICODE[token.toLowerCase()];
    return mapped || token;
  });
}

// Also render Discord custom emoji syntax <:name:id> or <a:name:id> if sent via webhook
function renderTextWithDiscordEmojis(text: string) {
  const normalized = normalizeShortcodes(text);
  const discordRegex = /<(a?):([a-zA-Z0-9_]+):(\d+)>/g;
  if (!discordRegex.test(normalized)) {
    return normalized;
  }
  discordRegex.lastIndex = 0;
  const nodes: Array<string | {key: string; url: string; alt: string}> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = discordRegex.exec(normalized)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(normalized.slice(lastIdx, match.index));
    }
    const [, animated, name, id] = match;
    nodes.push({
      key: `${id}-${match.index}`,
      url: `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'webp'}?size=64`,
      alt: `:${name}:`,
    });
    lastIdx = discordRegex.lastIndex;
  }
  if (lastIdx < normalized.length) {
    nodes.push(normalized.slice(lastIdx));
  }
  return nodes.map((node, i) =>
    typeof node === 'string' ? (
      <span key={i}>{node}</span>
    ) : (
      <img
        key={node.key}
        src={node.url}
        alt={node.alt}
        referrerPolicy="no-referrer"
        className="inline-block align-text-bottom h-[1.25em] w-auto mx-0.5"
      />
    ),
  );
}

export function MessageContent({
  text,
  parts,
}: {
  text: string;
  parts?: MessagePart[];
}) {
  if (parts && parts.length > 0) {
    return (
      <>
        {parts.map((part, idx) =>
          part.type === 'emoji' && part.url ? (
            <img
              key={idx}
              src={part.url}
              alt={part.alt || 'emote'}
              referrerPolicy="no-referrer"
              className="inline-block align-text-bottom h-[1.3em] w-auto mx-0.5"
            />
          ) : (
            <span key={idx}>
              {renderTextWithDiscordEmojis(part.text || '')}
            </span>
          ),
        )}
      </>
    );
  }

  return <>{renderTextWithDiscordEmojis(text)}</>;
}
