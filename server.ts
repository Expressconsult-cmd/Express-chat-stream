import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import {createServer as createViteServer} from 'vite';
import WebSocket, {WebSocketServer} from 'ws';
import type {
  ActiveVoiceOnAir,
  ChatDockConfig,
  ChatMessage,
  ClientWsEvent,
  FeaturedConfig,
  FeaturedOverlay,
  MessagePart,
  ModularLowerThirdState,
  Platform,
  PlatformConnection,
  RoomState,
  SavedBanner,
  ServerWsEvent,
  TickerConfig,
  VoiceNoteQueueItem,
} from './src/types/stream.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_MESSAGES = 250;

interface ActiveConnector {
  id: string;
  platform: Platform;
  target: string;
  stop: () => void;
}

interface InternalRoom {
  state: RoomState;
  clients: Set<WebSocket>;
  connectors: Map<string, ActiveConnector>;
  autoHideTimer: ReturnType<typeof setTimeout> | null;
  modularAutoHideTimer: ReturnType<typeof setTimeout> | null;
}

const rooms = new Map<string, InternalRoom>();

function createDefaultFeaturedConfig(): FeaturedConfig {
  return {
    theme: 'broadcast-pro',
    aspectRatio: '16:9',
    lowerThirdPosition: 'bottom-left',
    bannerPosition: 'bottom',
    fontFamily: 'Outfit',
    accentColor: '#2563EB',
    surfaceColor: '#0F172A',
    textColor: '#F8FAFC',
    surfaceOpacity: 0.94,
    borderRadius: 10,
    scale: 1.05,
    bannerScale: 1.15,
    showAvatar: true,
    showPlatform: true,
    showTimestamp: false,
    animation: 'slide',
    autoHideSec: 0,
  };
}

function createDefaultChatConfig(): ChatDockConfig {
  return {
    enabled: true,
    position: 'bottom-right',
    layout: 'cards',
    maxMessages: 6,
    fadeAfterSec: 45,
    showAvatars: true,
    showPlatform: true,
    showTimestamps: false,
    fontSize: 15,
    width: 380,
    surfaceOpacity: 0.88,
  };
}

function createDefaultBanners(): SavedBanner[] {
  return [
    {
      id: 'preset-welcome',
      title: 'Show Opener Lower-Third',
      authorName: 'Welcome to the Live Stream',
      subtitle: 'Host & Production Desk',
      message: 'Drop your questions in Twitch or YouTube chat — we are featuring viewer comments live on screen.',
      mode: 'lower-third',
      platform: 'custom',
      accentColor: '#2563EB',
    },
    {
      id: 'preset-qa-banner',
      title: 'Q&A Callout Banner',
      authorName: 'Live Q&A Session Open',
      subtitle: 'All Platforms',
      message: 'Ask your questions in chat now to get highlighted on the broadcast overlay.',
      mode: 'banner',
      platform: 'youtube',
      accentColor: '#DC2626',
    },
    {
      id: 'preset-follow',
      title: 'Follow & Subscribe Bar',
      authorName: 'Subscribe & Turn On Notifications',
      subtitle: 'Weekly Live Broadcast',
      message: 'Thank you for watching! Follow on Twitch & YouTube so you never miss the next stream.',
      mode: 'banner',
      platform: 'twitch',
      accentColor: '#7C3AED',
    },
    {
      id: 'preset-guest-intro',
      title: 'Guest Speaker Intro',
      authorName: 'Special Guest · Live Interview',
      subtitle: 'Featured Speaker',
      message: 'Joining us live today to share insights and answer your questions from chat.',
      mode: 'lower-third',
      platform: 'custom',
      accentColor: '#0D9488',
    },
    {
      id: 'preset-topic-header',
      title: 'Current Segment Banner',
      authorName: 'Now Discussing',
      subtitle: 'Main Segment',
      message: 'Live breakdown and community reactions — share your thoughts in the chat right now.',
      mode: 'banner',
      platform: 'custom',
      accentColor: '#4F46E5',
    },
    {
      id: 'preset-superchat-thanks',
      title: 'Supporter Shoutout',
      authorName: 'Thank You for Supporting',
      subtitle: 'Channel Members & Tips',
      message: 'Every subscription, superchat, and follow helps keep this live show going strong.',
      mode: 'lower-third',
      platform: 'youtube',
      accentColor: '#D97706',
    },
    {
      id: 'preset-sponsor-slot',
      title: 'Sponsor & Promo Banner',
      authorName: 'Stream Partner Spotlight',
      subtitle: 'Limited Offer',
      message: 'Check the pinned link in the description to claim our community partner offer.',
      mode: 'banner',
      platform: 'custom',
      accentColor: '#059669',
    },
    {
      id: 'preset-discord-invite',
      title: 'Discord Community Invite',
      authorName: 'Join the Community Discord',
      subtitle: 'After-Show Hangout',
      message: 'Keep the conversation going between streams — link is in chat and channel bio.',
      mode: 'lower-third',
      platform: 'discord',
      accentColor: '#5865F2',
    },
    {
      id: 'preset-tiktok-vertical',
      title: 'Vertical Stream Shoutout',
      authorName: 'Tap Share & Follow Live',
      subtitle: 'TikTok & Shorts',
      message: 'Double-tap the screen and drop where you are watching from in the comments!',
      mode: 'banner',
      platform: 'tiktok',
      accentColor: '#E11D48',
    },
    {
      id: 'preset-brb-intermission',
      title: 'Short Break / BRB Banner',
      authorName: 'Short Intermission',
      subtitle: 'Back Shortly',
      message: 'Grab a coffee and stay tuned — we will be right back with the next segment.',
      mode: 'banner',
      platform: 'kick',
      accentColor: '#334155',
    },
  ];
}

function createDefaultTicker(): TickerConfig {
  return {
    enabled: false,
    position: 'bottom',
    speedSec: 28,
    scale: 1,
    accentColor: '#D4AF37',
    items: [
      'WELCOME TO OUR LIVE BROADCAST — THANK YOU FOR JOINING US TODAY',
      'STAY CONNECTED FOR UPCOMING ANNOUNCEMENTS & SPECIAL SESSIONS',
      'SHARE THIS STREAM WITH FRIENDS & COMMUNITY MEMBERS',
    ],
    paused: false,
    direction: 'left',
    priorityAlert: '',
    priorityAlertFlashing: false,
    labelText: 'LIVE FEED',
  };
}

function createDefaultModularLowerThird(): ModularLowerThirdState {
  return {
    visible: false,
    modeLayout: 'preacher',
    designVariant: 'sacred-gold',
    primaryTitle: 'Dr. Samuel Adeyemi',
    roleBadge: 'Senior Pastor',
    secondaryBar: 'Walking in Purpose & Grace',
    subtitle: 'Sunday Morning Worship Service',
    organizationName: 'Grace Cathedral Live',
    logoDataUrl: '',
    logoShape: 'circle',
    logoTransparentBg: true,
    emblemIcon: 'sacred-crest',
    logoSourceMode: 'auto',
    showLogo: true,
    showBadge: true,
    showSecondary: true,
    showSubtitle: true,
    showOrgTag: true,
    paletteId: 'royal-gold',
    primaryColor: '#0E1B31',
    accentColor: '#D4AF37',
    textColor: '#FFFFFF',
    fontPairing: 'playfair-inter',
    transition: 'slide-left',
    animatedEffect: true,
    autoHideSec: 0,
    cardOpacity: 0.96,
    cornerStyle: 'balanced',
    placement: 'bottom-left',
    customScale: 1,
    shownAt: 0,
  };
}

function sanitizeRoomId(raw: string | undefined | null): string {
  const cleaned = String(raw || 'studio-live')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 48);
  return cleaned || 'studio-live';
}

function getOrCreateRoom(rawRoomId?: string | null): InternalRoom {
  const roomId = sanitizeRoomId(rawRoomId);
  let room = rooms.get(roomId);
  if (!room) {
    room = {
      state: {
        roomId,
        messages: [],
        featured: null,
        queue: [],
        featuredConfig: createDefaultFeaturedConfig(),
        chatConfig: createDefaultChatConfig(),
        banners: createDefaultBanners(),
        ticker: createDefaultTicker(),
        modularLowerThird: createDefaultModularLowerThird(),
        voiceQueue: [],
        activeVoiceOnAir: null,
        connections: [],
      },
      clients: new Set(),
      connectors: new Map(),
      autoHideTimer: null,
      modularAutoHideTimer: null,
    };
    rooms.set(roomId, room);
  }
  return room;
}

function broadcast(room: InternalRoom, event: ServerWsEvent, excludeClient?: WebSocket) {
  const serialized = JSON.stringify(event);
  for (const client of room.clients) {
    if (client !== excludeClient && client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

function pushChatMessage(room: InternalRoom, msg: ChatMessage, connectionId?: string) {
  if (room.state.messages.some((existing) => existing.id === msg.id)) {
    return;
  }
  room.state.messages.push(msg);
  if (room.state.messages.length > MAX_MESSAGES) {
    room.state.messages.splice(0, room.state.messages.length - MAX_MESSAGES);
  }
  if (connectionId) {
    const conn = room.state.connections.find((c) => c.id === connectionId);
    if (conn) {
      conn.messageCount += 1;
      broadcast(room, {type: 'connections:update', payload: room.state.connections});
    }
  }
  broadcast(room, {type: 'chat:message', payload: msg});
}

function setFeaturedOverlay(room: InternalRoom, featured: FeaturedOverlay | null) {
  if (room.autoHideTimer) {
    clearTimeout(room.autoHideTimer);
    room.autoHideTimer = null;
  }
  room.state.featured = featured;
  broadcast(room, {type: 'featured:update', payload: featured});

  const hideAfter = featured?.autoHideSec ?? 0;
  if (featured && hideAfter > 0) {
    const activeId = featured.id;
    room.autoHideTimer = setTimeout(() => {
      if (room.state.featured?.id === activeId) {
        room.state.featured = null;
        broadcast(room, {type: 'featured:update', payload: null});
      }
      room.autoHideTimer = null;
    }, hideAfter * 1000);
  }
}

function upsertConnectionState(room: InternalRoom, next: PlatformConnection) {
  const idx = room.state.connections.findIndex((c) => c.id === next.id);
  if (idx >= 0) {
    room.state.connections[idx] = next;
  } else {
    room.state.connections.push(next);
  }
  broadcast(room, {type: 'connections:update', payload: room.state.connections});
}

function removeConnectionState(room: InternalRoom, id: string) {
  room.state.connections = room.state.connections.filter((c) => c.id !== id);
  broadcast(room, {type: 'connections:update', payload: room.state.connections});
}

// ============================================================================
// REAL PLATFORM CONNECTORS (Twitch IRC, YouTube Live Chat, Kick Pusher)
// ============================================================================

function parseTwitchTags(rawTags: string): Record<string, string> {
  const tags: Record<string, string> = {};
  if (!rawTags) return tags;
  for (const part of rawTags.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx);
    const val = part
      .slice(eqIdx + 1)
      .replace(/\\s/g, ' ')
      .replace(/\\:/g, ';')
      .replace(/\\\\/g, '\\');
    tags[key] = val;
  }
  return tags;
}

function startTwitchConnector(room: InternalRoom, rawChannel: string): PlatformConnection {
  const channel = rawChannel
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?twitch\.tv\//, '')
    .split('/')[0]
    .split('?')[0];

  const connId = `twitch:${channel}`;
  room.connectors.get(connId)?.stop();

  const connState: PlatformConnection = {
    id: connId,
    platform: 'twitch',
    target: channel,
    status: 'connecting',
    statusMessage: `Joining #${channel} over IRC WebSocket`,
    messageCount: 0,
  };
  upsertConnectionState(room, connState);

  let closedByUser = false;
  const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');

  ws.on('open', () => {
    const anonNick = `justinfan${Math.floor(10000 + Math.random() * 89999)}`;
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send(`NICK ${anonNick}`);
    ws.send(`JOIN #${channel}`);
  });

  ws.on('message', (data) => {
    const lines = data.toString().split('\r\n');
    for (const line of lines) {
      if (!line) continue;
      if (line.startsWith('PING')) {
        ws.send(line.replace('PING', 'PONG'));
        continue;
      }

      if (line.includes(' JOIN #' + channel) || line.includes(' 366 ')) {
        const current = room.state.connections.find((c) => c.id === connId);
        if (current && current.status !== 'connected') {
          upsertConnectionState(room, {
            ...current,
            status: 'connected',
            statusMessage: `Connected to #${channel}`,
            connectedAt: Date.now(),
          });
        }
      }

      const privMatch = line.match(/^(?:@([^\s]+)\s+)?:([^!\s]+)![^\s]+\s+PRIVMSG\s+#([^\s]+)\s+:(.+)$/);
      if (privMatch) {
        const [, rawTags = '', login, , text] = privMatch;
        const tags = parseTwitchTags(rawTags);
        const badges: string[] = [];
        if (tags.badges) {
          if (tags.badges.includes('broadcaster')) badges.push('Host');
          if (tags.badges.includes('moderator')) badges.push('Mod');
          if (tags.badges.includes('vip')) badges.push('VIP');
          if (tags.badges.includes('subscriber')) badges.push('Sub');
        }
        const bits = tags.bits ? `${tags.bits} Bits` : undefined;
        const messageParts = parseTwitchEmotes(text, tags.emotes);
        pushChatMessage(
          room,
          {
            id: tags.id || crypto.randomUUID(),
            platform: 'twitch',
            authorName: tags['display-name'] || login,
            authorHandle: `@${login}`,
            authorColor: tags.color || '#9146FF',
            badges,
            message: text,
            messageParts,
            amountLabel: bits,
            timestamp: Date.now(),
            channel: `#${channel}`,
          },
          connId,
        );
      }
    }
  });

  ws.on('error', (err) => {
    const current = room.state.connections.find((c) => c.id === connId);
    if (current && !closedByUser) {
      upsertConnectionState(room, {
        ...current,
        status: 'error',
        statusMessage: err.message || 'Twitch IRC connection failed',
      });
    }
  });

  ws.on('close', () => {
    if (!closedByUser) {
      const current = room.state.connections.find((c) => c.id === connId);
      if (current && current.status !== 'error') {
        upsertConnectionState(room, {
          ...current,
          status: 'disconnected',
          statusMessage: 'Disconnected from Twitch IRC',
        });
      }
    }
  });

  room.connectors.set(connId, {
    id: connId,
    platform: 'twitch',
    target: channel,
    stop: () => {
      closedByUser = true;
      try {
        ws.close();
      } catch {
        // ignore close errors
      }
    },
  });

  return connState;
}

function extractYouTubeVideoId(input: string): string {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
    const pathMatch = url.pathname.match(/\/(?:live|embed|shorts|v|video)\/([a-zA-Z0-9_-]{11})/);
    if (pathMatch) return pathMatch[1];
    if (url.hostname.includes('youtu.be')) {
      const shortId = url.pathname.replace(/^\//, '').slice(0, 11);
      if (/^[a-zA-Z0-9_-]{11}$/.test(shortId)) return shortId;
    }
  } catch {
    // fallback below
  }
  return trimmed;
}

function parseTwitchEmotes(text: string, emotesTag?: string): MessagePart[] | undefined {
  if (!emotesTag) return undefined;
  const spans: Array<{start: number; end: number; id: string}> = [];
  for (const group of emotesTag.split('/')) {
    const [id, ranges] = group.split(':');
    if (!id || !ranges) continue;
    for (const r of ranges.split(',')) {
      const [s, e] = r.split('-').map(Number);
      if (Number.isFinite(s) && Number.isFinite(e) && e >= s) {
        spans.push({start: s, end: e, id});
      }
    }
  }
  if (spans.length === 0) return undefined;
  spans.sort((a, b) => a.start - b.start);

  const chars = Array.from(text);
  const parts: MessagePart[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start < cursor || span.end >= chars.length) continue;
    if (span.start > cursor) {
      parts.push({type: 'text', text: chars.slice(cursor, span.start).join('')});
    }
    const emoteCode = chars.slice(span.start, span.end + 1).join('');
    parts.push({
      type: 'emoji',
      url: `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(span.id)}/default/dark/2.0`,
      alt: emoteCode,
    });
    cursor = span.end + 1;
  }
  if (cursor < chars.length) {
    parts.push({type: 'text', text: chars.slice(cursor).join('')});
  }
  return parts.length > 0 ? parts : undefined;
}

function parseKickMessageContent(rawContent: string): {text: string; parts?: MessagePart[]} {
  const regex = /\[emote:(\d+):([^\]]+)\]/g;
  if (!regex.test(rawContent)) {
    return {text: rawContent};
  }
  regex.lastIndex = 0;
  const parts: MessagePart[] = [];
  const plainChunks: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawContent)) !== null) {
    if (match.index > lastIndex) {
      const chunk = rawContent.slice(lastIndex, match.index);
      parts.push({type: 'text', text: chunk});
      plainChunks.push(chunk);
    }
    const [, emoteId, emoteName] = match;
    parts.push({
      type: 'emoji',
      url: `https://files.kick.com/emotes/${encodeURIComponent(emoteId)}/fullsize`,
      alt: emoteName,
    });
    plainChunks.push(`:${emoteName}:`);
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < rawContent.length) {
    const tail = rawContent.slice(lastIndex);
    parts.push({type: 'text', text: tail});
    plainChunks.push(tail);
  }

  return {
    text: plainChunks.join(''),
    parts: parts.length > 0 ? parts : undefined,
  };
}

interface YouTubeRun {
  text?: string;
  emoji?: {
    emojiId?: string;
    isCustomEmoji?: boolean;
    shortcuts?: string[];
    image?: {thumbnails?: Array<{url?: string}>};
  };
}

function extractYouTubeMessageRuns(runs?: YouTubeRun[]): {
  text: string;
  parts?: MessagePart[];
} {
  if (!Array.isArray(runs) || runs.length === 0) {
    return {text: ''};
  }

  const parts: MessagePart[] = [];
  const textChunks: string[] = [];
  let hasCustomImage = false;

  for (const r of runs) {
    if (r.text) {
      parts.push({type: 'text', text: r.text});
      textChunks.push(r.text);
      continue;
    }

    if (r.emoji) {
      const thumbs = r.emoji.image?.thumbnails;
      const thumbUrl =
        Array.isArray(thumbs) && thumbs.length > 0
          ? thumbs[thumbs.length - 1]?.url
          : undefined;
      const shortcut = r.emoji.shortcuts?.[0] || '';
      const emojiId = r.emoji.emojiId || '';

      // Standard Unicode emoji: YouTube stores the actual Unicode character in emojiId
      if (!r.emoji.isCustomEmoji && emojiId) {
        parts.push({type: 'text', text: emojiId});
        textChunks.push(emojiId);
      } else if (thumbUrl) {
        // Custom YouTube channel membership / branded emoji image
        hasCustomImage = true;
        parts.push({
          type: 'emoji',
          url: thumbUrl,
          alt: shortcut || emojiId || 'emoji',
        });
        textChunks.push(shortcut || '');
      } else if (emojiId || shortcut) {
        const fallback = emojiId || shortcut;
        parts.push({type: 'text', text: fallback});
        textChunks.push(fallback);
      }
    }
  }

  const text = textChunks.join('').trim();
  return {
    text,
    parts: hasCustomImage ? parts : undefined,
  };
}

const YT_COMMON_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+667',
};

function startYouTubeConnector(room: InternalRoom, rawInput: string): PlatformConnection {
  const targetClean = rawInput.trim();
  const initialVideoId = extractYouTubeVideoId(targetClean);
  const connId = `youtube:${initialVideoId}`;
  room.connectors.get(connId)?.stop();

  const connState: PlatformConnection = {
    id: connId,
    platform: 'youtube',
    target: initialVideoId,
    status: 'connecting',
    statusMessage: 'Resolving YouTube live chat stream...',
    messageCount: 0,
  };
  upsertConnectionState(room, connState);

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const seenIds = new Set<string>();
  let resolvedVideoId = initialVideoId;
  let apiKey = '';
  let clientVersion = '2.20261214.11.00';
  let continuation = '';

  const poll = async () => {
    if (stopped) return;
    try {
      if (!continuation || !apiKey) {
        const isHandleLiveUrl =
          targetClean.startsWith('http') &&
          /\/live\/?($|\?)/.test(targetClean) &&
          !/^[a-zA-Z0-9_-]{11}$/.test(initialVideoId);

        const watchUrl = isHandleLiveUrl
          ? targetClean
          : `https://www.youtube.com/watch?v=${encodeURIComponent(initialVideoId)}`;

        const res = await fetch(watchUrl, {headers: YT_COMMON_HEADERS});
        if (!res.ok) {
          throw new Error(`YouTube returned HTTP ${res.status}`);
        }
        const watchHtml = await res.text();

        const keyMatch = watchHtml.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        const verMatch = watchHtml.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
        if (keyMatch) apiKey = keyMatch[1];
        if (verMatch) clientVersion = verMatch[1];

        if (isHandleLiveUrl) {
          const liveVidMatch = watchHtml.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
          if (liveVidMatch) resolvedVideoId = liveVidMatch[1];
        }

        // Extract continuation from watch page first, or fall back to live_chat popout page
        const watchContMatch = watchHtml.match(
          /"liveChatRenderer":\{.*?"continuation":"([^"]{20,})"/s,
        );
        if (watchContMatch) {
          continuation = watchContMatch[1];
        }

        if (!continuation && /^[a-zA-Z0-9_-]{11}$/.test(resolvedVideoId)) {
          const popoutRes = await fetch(
            `https://www.youtube.com/live_chat?v=${encodeURIComponent(resolvedVideoId)}&is_popout=1`,
            {headers: YT_COMMON_HEADERS},
          );
          if (popoutRes.ok) {
            const popoutHtml = await popoutRes.text();
            const pKey = popoutHtml.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
            const pVer = popoutHtml.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1];
            if (pKey) apiKey = pKey;
            if (pVer) clientVersion = pVer;

            if (popoutHtml.includes('Chat is disabled for this live stream')) {
              throw new Error('Live chat is disabled for this YouTube stream.');
            }
            const conts = [...popoutHtml.matchAll(/"continuation":"([^"]{20,})"/g)].map(
              (m) => m[1],
            );
            // Prefer "Live chat" continuation (index 1) over "Top chat" (index 0) when present
            continuation = conts[1] || conts[0] || '';
          }
        }

        if (!apiKey || !continuation) {
          throw new Error(
            'Live chat not active yet (stream may still be unpublished/previewing, offline, or chat is disabled).',
          );
        }

        const current = room.state.connections.find((c) => c.id === connId);
        if (current) {
          upsertConnectionState(room, {
            ...current,
            status: 'connected',
            statusMessage: `Live chat active (${resolvedVideoId})`,
            connectedAt: Date.now(),
          });
        }
      }

      const chatRes = await fetch(
        `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...YT_COMMON_HEADERS,
            Origin: 'https://www.youtube.com',
            Referer: `https://www.youtube.com/live_chat?v=${encodeURIComponent(resolvedVideoId)}&is_popout=1`,
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: 'WEB',
                clientVersion,
              },
            },
            continuation,
          }),
        },
      );

      if (!chatRes.ok) {
        throw new Error(`YouTube chat poll HTTP ${chatRes.status}`);
      }

      const json = (await chatRes.json()) as any;
      const liveChat = json?.continuationContents?.liveChatContinuation;
      const nextContObj = liveChat?.continuations?.[0];
      const nextContinuation =
        nextContObj?.invalidationContinuationData?.continuation ||
        nextContObj?.timedContinuationData?.continuation ||
        nextContObj?.reloadContinuationData?.continuation;
      if (nextContinuation) {
        continuation = nextContinuation;
      }

      const actions = liveChat?.actions || [];
      for (const action of actions) {
        const item = action?.addChatItemAction?.item;
        if (!item) continue;
        const renderer =
          item.liveChatTextMessageRenderer ||
          item.liveChatPaidMessageRenderer ||
          item.liveChatMembershipItemRenderer;
        if (!renderer) continue;

        const id = String(renderer.id || crypto.randomUUID());
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        if (seenIds.size > 1500) {
          const first = seenIds.values().next().value;
          if (first) seenIds.delete(first);
        }

        const authorName = renderer.authorName?.simpleText || 'YouTube Viewer';
        const avatarList = renderer.authorPhoto?.thumbnails;
        const authorAvatar = Array.isArray(avatarList) && avatarList.length > 0
          ? avatarList[avatarList.length - 1]?.url
          : undefined;
        const extracted = extractYouTubeMessageRuns(renderer.message?.runs);
        const fallbackExtracted = !extracted.text
          ? extractYouTubeMessageRuns(renderer.headerSubtext?.runs)
          : extracted;
        const messageText = fallbackExtracted.text;
        if (!messageText && !fallbackExtracted.parts?.length) continue;

        const badges: string[] = [];
        for (const b of renderer.authorBadges || []) {
          const tooltip = b?.liveChatAuthorBadgeRenderer?.tooltip;
          if (tooltip) badges.push(String(tooltip));
        }

        const amountLabel = renderer.purchaseAmountText?.simpleText
          ? String(renderer.purchaseAmountText.simpleText)
          : undefined;

        pushChatMessage(
          room,
          {
            id,
            platform: 'youtube',
            authorName,
            authorAvatar,
            authorColor: '#EF4444',
            badges: badges.slice(0, 2),
            message: messageText || 'emoji',
            messageParts: fallbackExtracted.parts,
            amountLabel,
            timestamp: Date.now(),
            channel: resolvedVideoId,
          },
          connId,
        );
      }

      if (!stopped) {
        timer = setTimeout(poll, 2200);
      }
    } catch (err: any) {
      const current = room.state.connections.find((c) => c.id === connId);
      if (current && !stopped) {
        upsertConnectionState(room, {
          ...current,
          status: 'error',
          statusMessage: err?.message || 'Unable to poll YouTube live chat',
        });
      }
    }
  };

  void poll();

  room.connectors.set(connId, {
    id: connId,
    platform: 'youtube',
    target: initialVideoId,
    stop: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  });

  return connState;
}

function startKickConnector(room: InternalRoom, rawInput: string): PlatformConnection {
  const slugOrId = rawInput
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?kick\.com\//, '')
    .split('/')[0]
    .split('?')[0];

  const connId = `kick:${slugOrId}`;
  room.connectors.get(connId)?.stop();

  const connState: PlatformConnection = {
    id: connId,
    platform: 'kick',
    target: slugOrId,
    status: 'connecting',
    statusMessage: `Connecting to Kick channel ${slugOrId}...`,
    messageCount: 0,
  };
  upsertConnectionState(room, connState);

  let stopped = false;
  let ws: WebSocket | null = null;

  const init = async () => {
    try {
      let chatroomId = /^\d+$/.test(slugOrId) ? slugOrId : '';
      if (!chatroomId) {
        const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(slugOrId)}`, {
          headers: {'User-Agent': 'Mozilla/5.0'},
        });
        if (!res.ok) {
          throw new Error(`Kick channel lookup returned HTTP ${res.status} (try numeric chatroom ID)`);
        }
        const data = (await res.json()) as any;
        chatroomId = String(data?.chatroom?.id || '');
        if (!chatroomId) {
          throw new Error('Could not find Kick chatroom ID');
        }
      }

      if (stopped) return;
      ws = new WebSocket(
        'wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0-rc2&flash=false',
      );

      ws.on('open', () => {
        ws?.send(
          JSON.stringify({
            event: 'pusher:subscribe',
            data: {auth: '', channel: `chatrooms.${chatroomId}.v2`},
          }),
        );
        const current = room.state.connections.find((c) => c.id === connId);
        if (current) {
          upsertConnectionState(room, {
            ...current,
            status: 'connected',
            statusMessage: `Connected to Kick (${slugOrId})`,
            connectedAt: Date.now(),
          });
        }
      });

      ws.on('message', (raw) => {
        try {
          const pkt = JSON.parse(raw.toString()) as {event?: string; data?: string};
          if (pkt.event === 'App\\Events\\ChatMessageEvent' && pkt.data) {
            const payload = JSON.parse(pkt.data) as any;
            const sender = payload.sender || {};
            const badges: string[] = Array.isArray(sender?.identity?.badges)
              ? sender.identity.badges.map((b: any) => String(b.text || b.type)).slice(0, 2)
              : [];
            const parsedKick = parseKickMessageContent(String(payload.content || ''));
            pushChatMessage(
              room,
              {
                id: String(payload.id || crypto.randomUUID()),
                platform: 'kick',
                authorName: String(sender.username || 'Kick Viewer'),
                authorColor: sender?.identity?.color || '#53FC18',
                badges,
                message: parsedKick.text,
                messageParts: parsedKick.parts,
                timestamp: Date.now(),
                channel: slugOrId,
              },
              connId,
            );
          }
        } catch {
          // ignore malformed frames
        }
      });

      ws.on('error', (err) => {
        const current = room.state.connections.find((c) => c.id === connId);
        if (current && !stopped) {
          upsertConnectionState(room, {
            ...current,
            status: 'error',
            statusMessage: err.message || 'Kick WebSocket error',
          });
        }
      });
    } catch (err: any) {
      const current = room.state.connections.find((c) => c.id === connId);
      if (current && !stopped) {
        upsertConnectionState(room, {
          ...current,
          status: 'error',
          statusMessage: err?.message || 'Unable to connect Kick chat',
        });
      }
    }
  };

  void init();

  room.connectors.set(connId, {
    id: connId,
    platform: 'kick',
    target: slugOrId,
    stop: () => {
      stopped = true;
      try {
        ws?.close();
      } catch {
        // ignore
      }
    },
  });

  return connState;
}

// ============================================================================
// AUTHENTICATED CHAT MEDIA & VOICE UPLOAD SERVICE
// ============================================================================

const CHAT_UPLOAD_DIR = path.resolve(__dirname, '.chat-uploads');
const MAX_CHAT_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as {projectId?: string};
    return String(parsed.projectId || '').trim();
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
let cachedGoogleCerts: {certs: Record<string, string>; expiresAt: number} = {
  certs: {},
  expiresAt: 0,
};

async function fetchGoogleAuthCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedGoogleCerts.expiresAt > now && Object.keys(cachedGoogleCerts.certs).length > 0) {
    return cachedGoogleCerts.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!res.ok) {
    throw new Error('Unable to fetch token verification certificates');
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;
  cachedGoogleCerts = {certs, expiresAt: now + maxAgeMs};
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<{uid: string; email?: string} | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_PROJECT_ID) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = decodeBase64UrlJson<{alg?: string; kid?: string}>(headerB64);
    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    }>(payloadB64);

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;
    if (payload.email_verified !== true) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;

    let certs = await fetchGoogleAuthCerts(false);
    let cert = certs[header.kid];
    if (!cert) {
      certs = await fetchGoogleAuthCerts(true);
      cert = certs[header.kid];
    }
    if (!cert) return null;

    const sigPadded = sigB64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(sigB64.length / 4) * 4, '=');
    const sigBuf = Buffer.from(sigPadded, 'base64');
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    if (!verifier.verify(cert, sigBuf)) return null;

    return {uid: payload.sub, email: payload.email};
  } catch {
    return null;
  }
}

const SAFE_INLINE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/wav',
  'audio/aac',
  'video/mp4',
  'video/webm',
  'application/pdf',
]);

function sanitizeDownloadFilename(raw: string): string {
  const base = path.basename(String(raw || 'attachment').trim());
  const cleaned = base.replace(/[^a-zA-Z0-9._\- ]/g, '_').slice(0, 140).trim();
  return cleaned || 'attachment';
}

const CHAT_DATA_DIR = path.resolve(__dirname, '.chat-data');
const CHAT_STORE_PATH = path.resolve(CHAT_DATA_DIR, 'chat-store.json');
const GUEST_SESSION_SECRET =
  process.env.CHAT_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const MAX_MESSAGES_PER_THREAD = 300;
const PASSCODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type ChatMessageKindServer =
  | 'text'
  | 'emoji'
  | 'sticker'
  | 'file'
  | 'voice'
  | 'system';

interface ServerThreadMember {
  uid: string;
  displayName: string;
  photoURL: string;
  role: 'owner' | 'member';
  isGuest: boolean;
  joinedAt: number;
}

interface ServerChatMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderPhoto: string;
  kind: ChatMessageKindServer;
  text: string;
  stickerId: string;
  stickerLabel: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentMime: string;
  attachmentSize: number;
  voiceDurationSec: number;
  replyToId: string;
  replyToPreview: string;
  reactions: Record<string, string[]>;
  deleted: boolean;
  createdAt: number;
  updatedAt: number;
}

interface ServerStoredThread {
  id: string;
  type: 'direct' | 'group';
  title: string;
  description: string;
  creatorUid: string;
  creatorName: string;
  passcode: string;
  inviteEnabled: boolean;
  maxMembers: number;
  memberUids: string[];
  memberNames: Record<string, string>;
  members: Record<string, ServerThreadMember>;
  messageSeq: number;
  lastMessagePreview: string;
  lastMessageType: ChatMessageKindServer;
  lastMessageSenderUid: string;
  lastMessageSenderName: string;
  lastMessageAt: number;
  createdAt: number;
  updatedAt: number;
  messages: ServerChatMessage[];
  readSeqByUid: Record<string, number>;
  mutedByUid: Record<string, boolean>;
}

interface ChatStoreFile {
  threads: Record<string, ServerStoredThread>;
}

let chatStore: ChatStoreFile = {threads: {}};

function loadChatStore() {
  try {
    fs.mkdirSync(CHAT_DATA_DIR, {recursive: true});
    if (fs.existsSync(CHAT_STORE_PATH)) {
      const raw = fs.readFileSync(CHAT_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as ChatStoreFile;
      if (parsed && typeof parsed.threads === 'object' && parsed.threads !== null) {
        chatStore = parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load chat store, starting fresh:', err);
    chatStore = {threads: {}};
  }
}

function saveChatStore() {
  try {
    fs.mkdirSync(CHAT_DATA_DIR, {recursive: true});
    const tmpPath = path.resolve(CHAT_DATA_DIR, `chat-store.${process.pid}.tmp`);
    if (!tmpPath.startsWith(CHAT_DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpPath, JSON.stringify(chatStore));
    fs.renameSync(tmpPath, CHAT_STORE_PATH);
  } catch (err) {
    console.warn('Failed to persist chat store:', err);
  }
}

function normalizePasscode(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 16);
}

function generateUniquePasscode(length = 6): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(length);
    let code = '';
    for (let i = 0; i < length; i++) {
      code += PASSCODE_ALPHABET[bytes[i] % PASSCODE_ALPHABET.length];
    }
    const conflict = Object.values(chatStore.threads).some(
      (t) => t.passcode === code,
    );
    if (!conflict) return code;
  }
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractThreadIdInput(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    if (s.includes('http://') || s.includes('https://') || s.includes('join=') || s.includes('thread=')) {
      const u = new URL(s.startsWith('http') ? s : `https://dummy.local/${s.replace(/^\/+/, '')}`);
      const j = u.searchParams.get('join') || u.searchParams.get('thread');
      if (j && /^[a-zA-Z0-9_-]{1,128}$/.test(j)) return j;
    }
  } catch {
    // ignore malformed URL
  }
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(s)) return s;
  return '';
}

interface ChatActor {
  kind: 'user' | 'guest';
  uid: string;
  displayName: string;
  threadIds?: string[];
}

function signGuestToken(payload: {
  guestId: string;
  displayName: string;
  threadIds: string[];
  exp: number;
}): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', GUEST_SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `guest.${body}.${sig}`;
}

function verifyGuestToken(token: string): ChatActor | null {
  if (!token.startsWith('guest.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  try {
    const expectedSig = crypto
      .createHmac('sha256', GUEST_SESSION_SECRET)
      .update(body)
      .digest('base64url');
    if (!timingSafeStringMatch(expectedSig, sig)) return null;
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as {
      guestId?: string;
      displayName?: string;
      threadIds?: string[];
      exp?: number;
    };
    if (
      !parsed.guestId ||
      typeof parsed.guestId !== 'string' ||
      !Array.isArray(parsed.threadIds) ||
      !parsed.exp ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      kind: 'guest',
      uid: parsed.guestId,
      displayName: String(parsed.displayName || 'Guest').slice(0, 80),
      threadIds: parsed.threadIds.slice(0, 50),
    };
  } catch {
    return null;
  }
}

async function resolveChatActor(
  authHeader: string | undefined,
  fallbackDisplayName?: string,
): Promise<ChatActor | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;

  if (rawToken.startsWith('guest.')) {
    return verifyGuestToken(rawToken);
  }

  const verifiedUser = await verifyFirebaseBearerToken(authHeader);
  if (!verifiedUser) return null;
  const safeName = String(
    fallbackDisplayName || verifiedUser.email?.split('@')[0] || 'Creator',
  )
    .trim()
    .slice(0, 80);
  return {
    kind: 'user',
    uid: verifiedUser.uid,
    displayName: safeName || 'Creator',
  };
}

function sanitizeThreadView(thread: ServerStoredThread, viewerUid: string) {
  return {
    id: thread.id,
    type: thread.type,
    title: thread.title,
    description: thread.description,
    creatorUid: thread.creatorUid,
    creatorName: thread.creatorName,
    inviteCode: thread.passcode,
    inviteEnabled: thread.inviteEnabled,
    maxMembers: thread.maxMembers,
    memberUids: thread.memberUids,
    memberNames: thread.memberNames,
    members: Object.values(thread.members),
    messageSeq: thread.messageSeq,
    lastMessagePreview: thread.lastMessagePreview,
    lastMessageType: thread.lastMessageType,
    lastMessageSenderUid: thread.lastMessageSenderUid,
    lastMessageSenderName: thread.lastMessageSenderName,
    lastMessageAt: thread.lastMessageAt,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
    myLastReadSeq: thread.readSeqByUid[viewerUid] ?? 0,
    myMuted: Boolean(thread.mutedByUid[viewerUid]),
  };
}

const chatWsClients = new Map<WebSocket, {uid: string; isGuest: boolean}>();

function broadcastChatEventToThread(
  thread: ServerStoredThread,
  buildEvent: (viewerUid: string) => unknown,
) {
  for (const [ws, meta] of chatWsClients.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    if (!thread.memberUids.includes(meta.uid)) continue;
    ws.send(JSON.stringify(buildEvent(meta.uid)));
  }
}

function sendChatEventToUid(uid: string, event: unknown) {
  const serialized = JSON.stringify(event);
  for (const [ws, meta] of chatWsClients.entries()) {
    if (ws.readyState === WebSocket.OPEN && meta.uid === uid) {
      ws.send(serialized);
    }
  }
}

// ============================================================================
// SERVER BOOTSTRAP
// ============================================================================

async function startServer() {
  fs.mkdirSync(CHAT_UPLOAD_DIR, {recursive: true});
  loadChatStore();
  const app = express();

  // Health & Room State API
  app.get('/api/health', (_req, res) => {
    res.json({ok: true, rooms: rooms.size, chats: Object.keys(chatStore.threads).length});
  });

  // Authenticated Direct/Group Chat File & Voice Note Upload (Firebase users OR Passcode Guests)
  app.post(
    '/api/chat/upload',
    express.raw({type: '*/*', limit: '15mb'}),
    async (req, res) => {
      const caller = await resolveChatActor(req.headers.authorization);
      if (!caller) {
        res.status(401).json({error: 'Active chat session required to upload files or voice notes.'});
        return;
      }

      const threadId = extractThreadIdInput(req.headers['x-thread-id']);
      if (threadId) {
        const targetThread = chatStore.threads[threadId];
        if (!targetThread || !targetThread.memberUids.includes(caller.uid)) {
          res.status(403).json({error: 'Not a member of this conversation.'});
          return;
        }
      }

      const rawBody = req.body;
      if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        res.status(400).json({error: 'Empty file payload.'});
        return;
      }
      if (rawBody.length > MAX_CHAT_UPLOAD_BYTES) {
        res.status(413).json({error: 'File exceeds the 15 MB upload limit.'});
        return;
      }

      const rawNameHeader = String(req.headers['x-file-name'] || 'attachment');
      let decodedName = rawNameHeader;
      try {
        decodedName = decodeURIComponent(rawNameHeader);
      } catch {
        // keep raw if malformed
      }
      const safeName = sanitizeDownloadFilename(decodedName);
      const rawMime = String(req.headers['x-file-mime'] || 'application/octet-stream')
        .split(';')[0]
        .trim()
        .toLowerCase()
        .slice(0, 120);
      const storedMime =
        rawMime && rawMime !== 'text/html' && rawMime !== 'image/svg+xml'
          ? rawMime
          : 'application/octet-stream';

      const fileId = crypto.randomBytes(16).toString('hex');
      const accessToken = crypto.randomBytes(16).toString('hex');
      const binPath = path.resolve(CHAT_UPLOAD_DIR, `${fileId}.bin`);
      const metaPath = path.resolve(CHAT_UPLOAD_DIR, `${fileId}.meta.json`);

      if (
        !binPath.startsWith(CHAT_UPLOAD_DIR + path.sep) ||
        !metaPath.startsWith(CHAT_UPLOAD_DIR + path.sep)
      ) {
        res.status(400).json({error: 'Invalid storage path'});
        return;
      }

      fs.writeFileSync(binPath, rawBody);
      fs.writeFileSync(
        metaPath,
        JSON.stringify({
          fileId,
          accessToken,
          uploaderUid: caller.uid,
          name: safeName,
          mime: storedMime,
          size: rawBody.length,
          createdAt: Date.now(),
        }),
      );

      res.json({
        ok: true,
        url: `/api/chat/files/${fileId}/${accessToken}`,
        name: safeName,
        mime: storedMime,
        size: rawBody.length,
      });
    },
  );

  // Capability-token-gated Chat File & Voice Note Download / Inline Media Stream
  app.get('/api/chat/files/:fileId/:token', (req, res) => {
    const fileId = String(req.params.fileId || '');
    const token = String(req.params.token || '');
    if (!/^[a-f0-9]{32}$/.test(fileId) || !/^[a-f0-9]{32}$/.test(token)) {
      res.status(404).end();
      return;
    }

    const binPath = path.resolve(CHAT_UPLOAD_DIR, `${fileId}.bin`);
    const metaPath = path.resolve(CHAT_UPLOAD_DIR, `${fileId}.meta.json`);
    if (
      !binPath.startsWith(CHAT_UPLOAD_DIR + path.sep) ||
      !metaPath.startsWith(CHAT_UPLOAD_DIR + path.sep)
    ) {
      res.status(403).end();
      return;
    }

    if (!fs.existsSync(binPath) || !fs.existsSync(metaPath)) {
      res.status(404).end();
      return;
    }

    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
        accessToken: string;
        name: string;
        mime: string;
        size: number;
      };
      const expectedBuf = Buffer.from(meta.accessToken, 'utf8');
      const providedBuf = Buffer.from(token, 'utf8');
      if (
        expectedBuf.length !== providedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        res.status(403).end();
        return;
      }

      const forceDownload = req.query.download === '1';
      const allowInline = !forceDownload && SAFE_INLINE_MIMES.has(meta.mime);
      const dispositionType = allowInline ? 'inline' : 'attachment';
      const safeHeaderName = sanitizeDownloadFilename(meta.name).replace(/"/g, '');

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.setHeader(
        'Content-Type',
        allowInline ? meta.mime : 'application/octet-stream',
      );
      res.setHeader(
        'Content-Disposition',
        `${dispositionType}; filename="${safeHeaderName}"`,
      );
      res.sendFile(binPath);
    } catch {
      res.status(500).end();
    }
  });

  app.use(express.json({limit: '256kb'}));

  // Public safe metadata lookup for an invite link (?join=THREAD_ID) - never leaks passcode or messages
  app.get('/api/chats/lookup', (req, res) => {
    const threadId = extractThreadIdInput(req.query.threadId || req.query.join);
    if (!threadId) {
      res.status(400).json({error: 'Invalid chat link'});
      return;
    }
    const thread = chatStore.threads[threadId];
    if (!thread) {
      res.status(404).json({error: 'Conversation not found'});
      return;
    }
    res.json({
      ok: true,
      thread: {
        id: thread.id,
        type: thread.type,
        title: thread.title,
        description: thread.description,
        creatorName: thread.creatorName,
        inviteEnabled: thread.inviteEnabled,
        memberCount: thread.memberUids.length,
        maxMembers: thread.maxMembers,
        isFull: thread.memberUids.length >= thread.maxMembers,
      },
    });
  });

  // Join a chat via link + passcode (OR passcode only) without requiring Google/Email sign-in
  app.post('/api/chats/join', async (req, res) => {
    const body = req.body || {};
    const passcode = normalizePasscode(body.passcode);
    if (passcode.length < 4) {
      res.status(400).json({error: 'Enter the chat passcode (at least 4 characters).'});
      return;
    }

    const threadIdHint = extractThreadIdInput(body.threadIdOrLink || body.threadId || body.link);
    let targetThread: ServerStoredThread | undefined;

    if (threadIdHint) {
      const candidate = chatStore.threads[threadIdHint];
      if (!candidate) {
        res.status(404).json({error: 'Conversation link not found.'});
        return;
      }
      if (!timingSafeStringMatch(candidate.passcode, passcode)) {
        res.status(403).json({error: 'Incorrect passcode for this chat.'});
        return;
      }
      targetThread = candidate;
    } else {
      targetThread = Object.values(chatStore.threads).find(
        (t) => timingSafeStringMatch(t.passcode, passcode),
      );
      if (!targetThread) {
        res.status(404).json({error: 'No active chat matches that passcode.'});
        return;
      }
    }

    const existingActor = await resolveChatActor(
      req.headers.authorization,
      body.displayName,
    );

    const requestedName = String(body.displayName || '').trim().slice(0, 80);
    const isAlreadyMember = Boolean(
      existingActor && targetThread.memberUids.includes(existingActor.uid),
    );

    if (!isAlreadyMember && !targetThread.inviteEnabled) {
      res.status(403).json({error: 'Joining is currently paused by the chat host.'});
      return;
    }

    if (!isAlreadyMember && targetThread.memberUids.length >= targetThread.maxMembers) {
      res.status(403).json({
        error:
          targetThread.type === 'direct'
            ? 'This direct 1-on-1 chat already has 2 participants.'
            : 'This group chat has reached its member capacity.',
      });
      return;
    }

    const uid =
      existingActor?.uid || `guest_${crypto.randomBytes(8).toString('hex')}`;
    const isGuest = existingActor ? existingActor.kind === 'guest' : true;
    const memberName =
      requestedName ||
      existingActor?.displayName ||
      `Guest ${uid.slice(-4).toUpperCase()}`;
    const now = Date.now();

    if (!targetThread.memberUids.includes(uid)) {
      targetThread.memberUids.push(uid);
      targetThread.memberNames[uid] = memberName;
      targetThread.members[uid] = {
        uid,
        displayName: memberName,
        photoURL: '',
        role: 'member',
        isGuest,
        joinedAt: now,
      };
      targetThread.readSeqByUid[uid] = targetThread.messageSeq;
      targetThread.updatedAt = now;
      saveChatStore();
      broadcastChatEventToThread(targetThread, (viewerUid) => ({
        type: 'chat:thread:upsert',
        payload: sanitizeThreadView(targetThread!, viewerUid),
      }));
    } else if (requestedName && targetThread.memberNames[uid] !== requestedName) {
      targetThread.memberNames[uid] = requestedName;
      if (targetThread.members[uid]) {
        targetThread.members[uid].displayName = requestedName;
      }
      saveChatStore();
    }

    let guestToken: string | undefined;
    if (isGuest) {
      const nextThreadIds = Array.from(
        new Set([...(existingActor?.threadIds || []), targetThread.id]),
      ).slice(0, 50);
      guestToken = signGuestToken({
        guestId: uid,
        displayName: memberName,
        threadIds: nextThreadIds,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      });
    }

    res.json({
      ok: true,
      uid,
      isGuest,
      displayName: memberName,
      guestToken,
      thread: sanitizeThreadView(targetThread, uid),
      messages: targetThread.messages,
    });
  });

  // List joined conversations for authenticated user OR active guest session
  app.get('/api/chats', async (req, res) => {
    const actor = await resolveChatActor(
      req.headers.authorization,
      String(req.headers['x-display-name'] || ''),
    );
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }

    const visibleThreads = Object.values(chatStore.threads)
      .filter((t) => t.memberUids.includes(actor.uid))
      .sort((a, b) => b.lastMessageAt - a.lastMessageAt)
      .map((t) => sanitizeThreadView(t, actor.uid));

    res.json({ok: true, uid: actor.uid, threads: visibleThreads});
  });

  // Create a new Direct (1-on-1) or Group chat (verified dashboard user)
  app.post('/api/chats', async (req, res) => {
    const body = req.body || {};
    const actor = await resolveChatActor(
      req.headers.authorization,
      body.displayName || String(req.headers['x-display-name'] || ''),
    );
    if (!actor || actor.kind !== 'user') {
      res.status(401).json({error: 'Sign in with a verified account to create a new room.'});
      return;
    }

    const type = body.type === 'group' ? 'group' : 'direct';
    const rawPasscode = normalizePasscode(body.passcode);
    if (rawPasscode && rawPasscode.length < 4) {
      res.status(400).json({error: 'Custom passcode must be at least 4 letters or numbers.'});
      return;
    }
    if (
      rawPasscode &&
      Object.values(chatStore.threads).some((t) => t.passcode === rawPasscode)
    ) {
      res.status(409).json({error: 'That passcode is already in use. Choose another or leave blank to auto-generate.'});
      return;
    }

    const passcode = rawPasscode || generateUniquePasscode(6);
    const id = `${type === 'group' ? 'grp' : 'dm'}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
    const safeTitle = String(
      body.title || (type === 'group' ? 'Creator Group Chat' : `${actor.displayName}'s Direct Chat`),
    )
      .trim()
      .slice(0, 80);
    const safeDesc = String(body.description || '').trim().slice(0, 240);
    const maxMembers =
      type === 'direct'
        ? 2
        : Math.max(2, Math.min(50, Math.round(Number(body.maxMembers) || 25)));
    const now = Date.now();

    const newThread: ServerStoredThread = {
      id,
      type,
      title: safeTitle || 'Direct Chat',
      description: safeDesc,
      creatorUid: actor.uid,
      creatorName: actor.displayName,
      passcode,
      inviteEnabled: true,
      maxMembers,
      memberUids: [actor.uid],
      memberNames: {[actor.uid]: actor.displayName},
      members: {
        [actor.uid]: {
          uid: actor.uid,
          displayName: actor.displayName,
          photoURL: String(body.photoURL || '').slice(0, 500),
          role: 'owner',
          isGuest: false,
          joinedAt: now,
        },
      },
      messageSeq: 0,
      lastMessagePreview:
        type === 'group'
          ? `Group created · Passcode ${passcode}`
          : `Direct chat ready · Passcode ${passcode}`,
      lastMessageType: 'system',
      lastMessageSenderUid: actor.uid,
      lastMessageSenderName: actor.displayName,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
      messages: [],
      readSeqByUid: {[actor.uid]: 0},
      mutedByUid: {[actor.uid]: false},
    };

    chatStore.threads[id] = newThread;
    saveChatStore();
    const view = sanitizeThreadView(newThread, actor.uid);
    sendChatEventToUid(actor.uid, {type: 'chat:thread:upsert', payload: view});
    res.json({ok: true, thread: view});
  });

  // Fetch thread details & message history for a member
  app.get('/api/chats/:threadId/messages', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Not a member of this conversation.'});
      return;
    }
    res.json({
      ok: true,
      thread: sanitizeThreadView(thread, actor.uid),
      messages: thread.messages,
    });
  });

  // Post a message (text, emoji, sticker, file, or voice note)
  app.post('/api/chats/:threadId/messages', async (req, res) => {
    const body = req.body || {};
    const actor = await resolveChatActor(
      req.headers.authorization,
      body.senderName,
    );
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Not a member of this conversation.'});
      return;
    }

    const validKinds: ChatMessageKindServer[] = [
      'text',
      'emoji',
      'sticker',
      'file',
      'voice',
      'system',
    ];
    const kind: ChatMessageKindServer = validKinds.includes(body.kind)
      ? body.kind
      : 'text';
    const text = String(body.text || '').trim().slice(0, 2000);
    const stickerId = String(body.stickerId || '').slice(0, 64);
    const stickerLabel = String(body.stickerLabel || '').slice(0, 64);
    const attachmentUrl = String(body.attachmentUrl || '').slice(0, 512);
    const attachmentName = String(body.attachmentName || '').slice(0, 180);
    const attachmentMime = String(body.attachmentMime || '').slice(0, 120);
    const attachmentSize = Math.max(
      0,
      Math.min(MAX_CHAT_UPLOAD_BYTES, Number(body.attachmentSize || 0)),
    );
    const voiceDurationSec = Math.max(
      0,
      Math.min(600, Number(body.voiceDurationSec || 0)),
    );

    if (kind === 'text' && !text) {
      res.status(400).json({error: 'Message text is required'});
      return;
    }

    const now = Date.now();
    const senderName =
      thread.memberNames[actor.uid] || actor.displayName || 'Participant';

    const message: ServerChatMessage = {
      id: `msg_${now.toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      threadId: thread.id,
      senderUid: actor.uid,
      senderName,
      senderPhoto: String(body.senderPhoto || '').slice(0, 500),
      kind,
      text,
      stickerId,
      stickerLabel,
      attachmentUrl,
      attachmentName,
      attachmentMime,
      attachmentSize,
      voiceDurationSec,
      replyToId: String(body.replyToId || '').slice(0, 128),
      replyToPreview: String(body.replyToPreview || '').slice(0, 160),
      reactions: {},
      deleted: false,
      createdAt: now,
      updatedAt: now,
    };

    let preview = text;
    if (kind === 'sticker') {
      preview = `Sticker · ${stickerLabel || 'Reaction'}`;
    } else if (kind === 'voice') {
      const dur = Math.round(voiceDurationSec);
      preview = `Voice note (${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, '0')})`;
    } else if (kind === 'file') {
      preview = text || `File · ${attachmentName || 'Attachment'}`;
    }

    thread.messageSeq += 1;
    thread.lastMessagePreview = (preview || 'New message').slice(0, 180);
    thread.lastMessageType = kind;
    thread.lastMessageSenderUid = actor.uid;
    thread.lastMessageSenderName = senderName;
    thread.lastMessageAt = now;
    thread.updatedAt = now;
    thread.readSeqByUid[actor.uid] = thread.messageSeq;

    thread.messages.push(message);
    if (thread.messages.length > MAX_MESSAGES_PER_THREAD) {
      thread.messages.splice(0, thread.messages.length - MAX_MESSAGES_PER_THREAD);
    }

    saveChatStore();
    broadcastChatEventToThread(thread, (viewerUid) => ({
      type: 'chat:message:new',
      payload: {
        thread: sanitizeThreadView(thread, viewerUid),
        message,
      },
    }));

    res.json({ok: true, message, thread: sanitizeThreadView(thread, actor.uid)});
  });

  // React with emoji on a message
  app.post('/api/chats/:threadId/messages/:messageId/react', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Not a member of this conversation.'});
      return;
    }
    const msg = thread.messages.find((m) => m.id === req.params.messageId);
    if (!msg || msg.deleted) {
      res.status(404).json({error: 'Message not found'});
      return;
    }
    const emoji = String(req.body?.emoji || '').trim().slice(0, 12);
    if (!emoji) {
      res.status(400).json({error: 'Emoji required'});
      return;
    }
    const list = Array.isArray(msg.reactions[emoji]) ? msg.reactions[emoji] : [];
    if (list.includes(actor.uid)) {
      const filtered = list.filter((id) => id !== actor.uid);
      if (filtered.length === 0) delete msg.reactions[emoji];
      else msg.reactions[emoji] = filtered;
    } else if (Object.keys(msg.reactions).length < 16 || msg.reactions[emoji]) {
      msg.reactions[emoji] = [...list, actor.uid].slice(0, 50);
    }
    msg.updatedAt = Date.now();
    saveChatStore();
    broadcastChatEventToThread(thread, () => ({
      type: 'chat:message:update',
      payload: {threadId: thread.id, message: msg},
    }));
    res.json({ok: true, message: msg});
  });

  // Delete own message (or creator moderation)
  app.delete('/api/chats/:threadId/messages/:messageId', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Forbidden'});
      return;
    }
    const msg = thread.messages.find((m) => m.id === req.params.messageId);
    if (!msg) {
      res.status(404).json({error: 'Not found'});
      return;
    }
    if (msg.senderUid !== actor.uid && thread.creatorUid !== actor.uid) {
      res.status(403).json({error: 'Only the sender or chat host can delete this message.'});
      return;
    }
    msg.deleted = true;
    msg.text = 'This message was deleted';
    msg.updatedAt = Date.now();
    saveChatStore();
    broadcastChatEventToThread(thread, () => ({
      type: 'chat:message:update',
      payload: {threadId: thread.id, message: msg},
    }));
    res.json({ok: true, message: msg});
  });

  // Mark thread read
  app.post('/api/chats/:threadId/read', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Forbidden'});
      return;
    }
    thread.readSeqByUid[actor.uid] = thread.messageSeq;
    saveChatStore();
    res.json({ok: true, lastReadSeq: thread.messageSeq});
  });

  // Update thread settings (creator) or notification mute (member)
  app.patch('/api/chats/:threadId', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Forbidden'});
      return;
    }
    const body = req.body || {};

    if (typeof body.muted === 'boolean') {
      thread.mutedByUid[actor.uid] = body.muted;
    }

    if (thread.creatorUid === actor.uid) {
      if (typeof body.title === 'string' && body.title.trim()) {
        thread.title = body.title.trim().slice(0, 80);
      }
      if (typeof body.description === 'string') {
        thread.description = body.description.trim().slice(0, 240);
      }
      if (typeof body.inviteEnabled === 'boolean') {
        thread.inviteEnabled = body.inviteEnabled;
      }
      if (body.regeneratePasscode === true) {
        thread.passcode = generateUniquePasscode(6);
      } else if (typeof body.passcode === 'string' && body.passcode.trim()) {
        const nextCode = normalizePasscode(body.passcode);
        if (nextCode.length < 4) {
          res.status(400).json({error: 'Passcode must be at least 4 characters.'});
          return;
        }
        const conflict = Object.values(chatStore.threads).some(
          (t) => t.id !== thread.id && t.passcode === nextCode,
        );
        if (conflict) {
          res.status(409).json({error: 'That passcode is already taken.'});
          return;
        }
        thread.passcode = nextCode;
      }
      thread.updatedAt = Date.now();
    }

    saveChatStore();
    broadcastChatEventToThread(thread, (viewerUid) => ({
      type: 'chat:thread:upsert',
      payload: sanitizeThreadView(thread, viewerUid),
    }));
    res.json({ok: true, thread: sanitizeThreadView(thread, actor.uid)});
  });

  // Leave conversation or remove participant / delete thread
  app.post('/api/chats/:threadId/leave', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || !thread.memberUids.includes(actor.uid)) {
      res.status(403).json({error: 'Forbidden'});
      return;
    }
    if (thread.creatorUid === actor.uid) {
      const uids = [...thread.memberUids];
      delete chatStore.threads[thread.id];
      saveChatStore();
      for (const uid of uids) {
        sendChatEventToUid(uid, {type: 'chat:thread:delete', payload: {threadId: thread.id}});
      }
      res.json({ok: true, deleted: true});
      return;
    }

    thread.memberUids = thread.memberUids.filter((id) => id !== actor.uid);
    delete thread.memberNames[actor.uid];
    delete thread.members[actor.uid];
    thread.updatedAt = Date.now();
    saveChatStore();
    sendChatEventToUid(actor.uid, {type: 'chat:thread:delete', payload: {threadId: thread.id}});
    broadcastChatEventToThread(thread, (viewerUid) => ({
      type: 'chat:thread:upsert',
      payload: sanitizeThreadView(thread, viewerUid),
    }));
    res.json({ok: true});
  });

  app.delete('/api/chats/:threadId/members/:memberUid', async (req, res) => {
    const actor = await resolveChatActor(req.headers.authorization);
    if (!actor) {
      res.status(401).json({error: 'Session required'});
      return;
    }
    const thread = chatStore.threads[req.params.threadId];
    if (!thread || thread.creatorUid !== actor.uid) {
      res.status(403).json({error: 'Only the chat host can remove members.'});
      return;
    }
    const targetUid = req.params.memberUid;
    if (targetUid === thread.creatorUid) {
      res.status(400).json({error: 'Host cannot be removed.'});
      return;
    }
    thread.memberUids = thread.memberUids.filter((id) => id !== targetUid);
    delete thread.memberNames[targetUid];
    delete thread.members[targetUid];
    thread.updatedAt = Date.now();
    saveChatStore();
    sendChatEventToUid(targetUid, {type: 'chat:thread:delete', payload: {threadId: thread.id}});
    broadcastChatEventToThread(thread, (viewerUid) => ({
      type: 'chat:thread:upsert',
      payload: sanitizeThreadView(thread, viewerUid),
    }));
    res.json({ok: true});
  });

  app.get('/api/rooms/:roomId/state', (req, res) => {
    const room = getOrCreateRoom(req.params.roomId);
    res.json(room.state);
  });

  // External Webhook / Bot / Bridge Chat Ingestion
  app.post('/api/rooms/:roomId/ingest', (req, res) => {
    const room = getOrCreateRoom(req.params.roomId);
    const body = req.body || {};
    const validPlatforms: Platform[] = ['twitch', 'youtube', 'kick', 'tiktok', 'discord', 'custom'];
    const platform: Platform = validPlatforms.includes(body.platform) ? body.platform : 'custom';
    const authorName = String(body.authorName || body.author || 'Viewer').trim().slice(0, 64);
    const message = String(body.message || body.text || '').trim().slice(0, 500);

    if (!message) {
      res.status(400).json({error: 'Message text is required'});
      return;
    }

    const chatMsg: ChatMessage = {
      id: body.id ? String(body.id) : crypto.randomUUID(),
      platform,
      authorName: authorName || 'Viewer',
      authorHandle: body.authorHandle ? String(body.authorHandle).slice(0, 64) : undefined,
      authorColor: body.authorColor ? String(body.authorColor).slice(0, 24) : undefined,
      authorAvatar: body.authorAvatar ? String(body.authorAvatar).slice(0, 512) : undefined,
      badges: Array.isArray(body.badges)
        ? body.badges.map((b: unknown) => String(b).slice(0, 24)).slice(0, 3)
        : undefined,
      message,
      amountLabel: body.amountLabel ? String(body.amountLabel).slice(0, 40) : undefined,
      timestamp: Date.now(),
      channel: body.channel ? String(body.channel).slice(0, 64) : undefined,
    };

    pushChatMessage(room, chatMsg);

    if (body.castAs === 'lower-third' || body.castAs === 'banner') {
      setFeaturedOverlay(room, {
        id: crypto.randomUUID(),
        mode: body.castAs,
        platform: chatMsg.platform,
        authorName: chatMsg.authorName,
        subtitle: chatMsg.authorHandle || chatMsg.badges?.join(' · '),
        authorAvatar: chatMsg.authorAvatar,
        authorColor: chatMsg.authorColor,
        badges: chatMsg.badges,
        message: chatMsg.message,
        amountLabel: chatMsg.amountLabel,
        accentColor: room.state.featuredConfig.accentColor,
        timestamp: Date.now(),
        autoHideSec: room.state.featuredConfig.autoHideSec,
      });
    }

    res.json({ok: true, message: chatMsg});
  });

  // Connect live platform stream
  app.post('/api/rooms/:roomId/connect', (req, res) => {
    const room = getOrCreateRoom(req.params.roomId);
    const platform = String(req.body?.platform || '').toLowerCase() as Platform;
    const target = String(req.body?.target || '').trim();

    if (!target) {
      res.status(400).json({error: 'Channel name, video URL, or chatroom ID is required'});
      return;
    }

    if (platform === 'twitch') {
      const conn = startTwitchConnector(room, target);
      res.json({ok: true, connection: conn});
      return;
    }
    if (platform === 'youtube') {
      const conn = startYouTubeConnector(room, target);
      res.json({ok: true, connection: conn});
      return;
    }
    if (platform === 'kick') {
      const conn = startKickConnector(room, target);
      res.json({ok: true, connection: conn});
      return;
    }

    res.status(400).json({error: 'Unsupported live connector platform. Use webhook ingestion for custom/TikTok/Discord sources.'});
  });

  // Disconnect platform stream
  app.post('/api/rooms/:roomId/disconnect', (req, res) => {
    const room = getOrCreateRoom(req.params.roomId);
    const id = String(req.body?.id || '');
    if (!id) {
      res.status(400).json({error: 'Connection id required'});
      return;
    }
    const connector = room.connectors.get(id);
    if (connector) {
      connector.stop();
      room.connectors.delete(id);
    }
    removeConnectionState(room, id);
    res.json({ok: true});
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  // Attach WebSocket server for low-latency dashboard <-> OBS Browser Source sync
  // plus real-time Direct & Group Chat messaging (/ws/chat)
  const wss = new WebSocketServer({noServer: true});
  const wssChat = new WebSocketServer({noServer: true});

  server.on('upgrade', async (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (url.pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, url);
      });
      return;
    }
    if (url.pathname === '/ws/chat') {
      const rawToken = url.searchParams.get('token') || '';
      const actor = await resolveChatActor(rawToken ? `Bearer ${rawToken}` : undefined);
      if (!actor) {
        socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      wssChat.handleUpgrade(request, socket, head, (ws) => {
        wssChat.emit('connection', ws, request, actor);
      });
      return;
    }
  });

  wssChat.on('connection', (ws: WebSocket, _req: http.IncomingMessage, actor: ChatActor) => {
    chatWsClients.set(ws, {uid: actor.uid, isGuest: actor.kind === 'guest'});
    ws.send(JSON.stringify({type: 'chat:connected', payload: {uid: actor.uid}}));

    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 25000);

    ws.on('close', () => {
      clearInterval(heartbeat);
      chatWsClients.delete(ws);
    });
  });

  wss.on('connection', (ws: WebSocket, _req: http.IncomingMessage, url: URL) => {
    const roomId = url.searchParams.get('room');
    const room = getOrCreateRoom(roomId);
    room.clients.add(ws);

    const initEvent: ServerWsEvent = {
      type: 'state:init',
      payload: room.state,
    };
    ws.send(JSON.stringify(initEvent));

    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 25000);

    ws.on('message', (raw) => {
      let msg: ClientWsEvent;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsEvent;
      } catch {
        return;
      }

      switch (msg.type) {
        case 'featured:set': {
          setFeaturedOverlay(room, {
            ...msg.payload,
            id: msg.payload.id || crypto.randomUUID(),
            timestamp: Date.now(),
          });
          break;
        }
        case 'featured:clear': {
          setFeaturedOverlay(room, null);
          break;
        }
        case 'queue:add': {
          if (!room.state.queue.some((q) => q.id === msg.payload.id)) {
            room.state.queue.push(msg.payload);
            broadcast(room, {type: 'queue:update', payload: room.state.queue});
          }
          break;
        }
        case 'queue:remove': {
          room.state.queue = room.state.queue.filter((q) => q.id !== msg.payload.id);
          broadcast(room, {type: 'queue:update', payload: room.state.queue});
          break;
        }
        case 'queue:next': {
          const next = room.state.queue.shift() || null;
          broadcast(room, {type: 'queue:update', payload: room.state.queue});
          if (next) {
            setFeaturedOverlay(room, {
              ...next,
              timestamp: Date.now(),
              autoHideSec: room.state.featuredConfig.autoHideSec,
            });
          } else {
            setFeaturedOverlay(room, null);
          }
          break;
        }
        case 'featuredConfig:update': {
          room.state.featuredConfig = {
            ...room.state.featuredConfig,
            ...msg.payload,
          };
          broadcast(room, {
            type: 'featuredConfig:update',
            payload: room.state.featuredConfig,
          });
          break;
        }
        case 'chatConfig:update': {
          room.state.chatConfig = {
            ...room.state.chatConfig,
            ...msg.payload,
          };
          broadcast(room, {
            type: 'chatConfig:update',
            payload: room.state.chatConfig,
          });
          break;
        }
        case 'banners:save': {
          const banner = msg.payload;
          const idx = room.state.banners.findIndex((b) => b.id === banner.id);
          if (idx >= 0) {
            room.state.banners[idx] = banner;
          } else {
            room.state.banners.unshift(banner);
          }
          broadcast(room, {type: 'banners:update', payload: room.state.banners});
          break;
        }
        case 'banners:delete': {
          room.state.banners = room.state.banners.filter((b) => b.id !== msg.payload.id);
          broadcast(room, {type: 'banners:update', payload: room.state.banners});
          break;
        }
        case 'ticker:update': {
          const parsedScale = Number(msg.payload.scale);
          room.state.ticker = {
            ...room.state.ticker,
            ...msg.payload,
            ...(msg.payload.scale !== undefined && Number.isFinite(parsedScale)
              ? {scale: Math.max(0.6, Math.min(3.0, parsedScale))}
              : {}),
          };
          broadcast(room, {type: 'ticker:update', payload: room.state.ticker}, ws);
          break;
        }
        case 'modularL3:update': {
          if (room.modularAutoHideTimer) {
            clearTimeout(room.modularAutoHideTimer);
            room.modularAutoHideTimer = null;
          }
          const prevVisible = room.state.modularLowerThird.visible;
          const nextState: ModularLowerThirdState = {
            ...room.state.modularLowerThird,
            ...msg.payload,
          };
          if (nextState.visible && !prevVisible) {
            nextState.shownAt = Date.now();
          }
          room.state.modularLowerThird = nextState;
          broadcast(room, {type: 'modularL3:update', payload: nextState}, ws);

          if (nextState.visible && nextState.autoHideSec > 0) {
            const stamp = nextState.shownAt;
            room.modularAutoHideTimer = setTimeout(() => {
              if (
                room.state.modularLowerThird.visible &&
                room.state.modularLowerThird.shownAt === stamp
              ) {
                room.state.modularLowerThird = {
                  ...room.state.modularLowerThird,
                  visible: false,
                };
                broadcast(room, {
                  type: 'modularL3:update',
                  payload: room.state.modularLowerThird,
                });
              }
              room.modularAutoHideTimer = null;
            }, nextState.autoHideSec * 1000);
          }
          break;
        }
        case 'voiceQueue:add': {
          const item: VoiceNoteQueueItem = {
            id: String(msg.payload.id || crypto.randomUUID()),
            senderName: String(msg.payload.senderName || 'Voice Contributor').slice(0, 80),
            senderAvatar: msg.payload.senderAvatar ? String(msg.payload.senderAvatar).slice(0, 512) : undefined,
            audioUrl: String(msg.payload.audioUrl || '').slice(0, 512),
            durationSec: Math.max(1, Math.min(600, Number(msg.payload.durationSec || 5))),
            caption: msg.payload.caption ? String(msg.payload.caption).slice(0, 280) : undefined,
            addedAt: Number(msg.payload.addedAt || Date.now()),
          };
          if (!item.audioUrl) return;
          if (!room.state.voiceQueue.some((q) => q.id === item.id)) {
            room.state.voiceQueue = [...room.state.voiceQueue, item].slice(-30);
            broadcast(room, {type: 'voiceQueue:update', payload: room.state.voiceQueue});
          }
          break;
        }
        case 'voiceQueue:remove': {
          room.state.voiceQueue = room.state.voiceQueue.filter((q) => q.id !== msg.payload.id);
          broadcast(room, {type: 'voiceQueue:update', payload: room.state.voiceQueue});
          break;
        }
        case 'voiceQueue:updateCaption': {
          room.state.voiceQueue = room.state.voiceQueue.map((q) =>
            q.id === msg.payload.id
              ? {...q, caption: String(msg.payload.caption || '').slice(0, 280)}
              : q,
          );
          broadcast(room, {type: 'voiceQueue:update', payload: room.state.voiceQueue});
          break;
        }
        case 'voiceOnAir:start': {
          const active: ActiveVoiceOnAir = {
            id: String(msg.payload.id || crypto.randomUUID()),
            senderName: String(msg.payload.senderName || 'Voice Note').slice(0, 80),
            senderAvatar: msg.payload.senderAvatar ? String(msg.payload.senderAvatar).slice(0, 512) : undefined,
            audioUrl: String(msg.payload.audioUrl || '').slice(0, 512),
            durationSec: Math.max(1, Math.min(600, Number(msg.payload.durationSec || 5))),
            caption: String(msg.payload.caption || '').slice(0, 280),
            startedAt: Date.now(),
            playing: true,
          };
          if (!active.audioUrl) return;
          room.state.activeVoiceOnAir = active;
          broadcast(room, {type: 'voiceOnAir:update', payload: active});
          break;
        }
        case 'voiceOnAir:stop': {
          room.state.activeVoiceOnAir = null;
          broadcast(room, {type: 'voiceOnAir:update', payload: null});
          break;
        }
        case 'voiceOnAir:caption': {
          if (room.state.activeVoiceOnAir) {
            room.state.activeVoiceOnAir = {
              ...room.state.activeVoiceOnAir,
              caption: String(msg.payload.caption || '').slice(0, 280),
            };
            broadcast(room, {
              type: 'voiceOnAir:update',
              payload: room.state.activeVoiceOnAir,
            });
          }
          break;
        }
        case 'chat:send': {
          const text = String(msg.payload.message || '').trim().slice(0, 500);
          if (!text) return;
          pushChatMessage(room, {
            id: crypto.randomUUID(),
            platform: msg.payload.platform || 'custom',
            authorName: String(msg.payload.authorName || 'Host').trim().slice(0, 64),
            authorHandle: msg.payload.authorHandle?.slice(0, 64),
            authorColor: msg.payload.authorColor,
            authorAvatar: msg.payload.authorAvatar,
            badges: msg.payload.badges,
            message: text,
            amountLabel: msg.payload.amountLabel,
            timestamp: Date.now(),
            channel: msg.payload.channel,
          });
          break;
        }
        case 'chat:delete': {
          room.state.messages = room.state.messages.filter((m) => m.id !== msg.payload.id);
          broadcast(room, {type: 'chat:delete', payload: {id: msg.payload.id}});
          break;
        }
        case 'chat:clear': {
          room.state.messages = [];
          broadcast(room, {type: 'chat:clear'});
          break;
        }
      }
    });

    ws.on('close', () => {
      clearInterval(heartbeat);
      room.clients.delete(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`StreamChat server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StreamChat server:', err);
  process.exit(1);
});
