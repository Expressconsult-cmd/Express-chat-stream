export type Platform =
  | 'twitch'
  | 'youtube'
  | 'kick'
  | 'tiktok'
  | 'discord'
  | 'custom';

export type OverlayMode = 'lower-third' | 'banner';

export type OverlayThemePreset =
  | 'broadcast-pro'
  | 'editorial-light'
  | 'obsidian-glass'
  | 'studio-minimal'
  | 'cobalt-bold';

export type OverlayAnimation = 'slide' | 'wipe' | 'pop';

export type AspectRatioPreset = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export interface OutputRatioSpec {
  id: AspectRatioPreset;
  label: string;
  width: number;
  height: number;
  platforms: string;
}

export const OUTPUT_RATIOS: Record<AspectRatioPreset, OutputRatioSpec> = {
  '16:9': {
    id: '16:9',
    label: '16:9 Landscape',
    width: 1920,
    height: 1080,
    platforms: 'YouTube, Twitch, Kick',
  },
  '9:16': {
    id: '9:16',
    label: '9:16 Vertical',
    width: 1080,
    height: 1920,
    platforms: 'TikTok, YouTube Shorts, Reels',
  },
  '4:5': {
    id: '4:5',
    label: '4:5 Portrait',
    width: 1080,
    height: 1350,
    platforms: 'Instagram & Facebook Feed',
  },
  '1:1': {
    id: '1:1',
    label: '1:1 Square',
    width: 1080,
    height: 1080,
    platforms: 'Square Social Broadcast',
  },
  '21:9': {
    id: '21:9',
    label: '21:9 Ultrawide',
    width: 2560,
    height: 1080,
    platforms: 'Ultrawide Cinema',
  },
};

export interface MessagePart {
  type: 'text' | 'emoji';
  text?: string;
  url?: string;
  alt?: string;
}

export interface ChatMessage {
  id: string;
  platform: Platform;
  authorName: string;
  authorHandle?: string;
  authorColor?: string;
  authorAvatar?: string;
  badges?: string[];
  message: string;
  messageParts?: MessagePart[];
  amountLabel?: string;
  timestamp: number;
  channel?: string;
}

export interface FeaturedOverlay {
  id: string;
  mode: OverlayMode;
  platform: Platform;
  authorName: string;
  subtitle?: string;
  authorAvatar?: string;
  authorColor?: string;
  badges?: string[];
  message: string;
  messageParts?: MessagePart[];
  amountLabel?: string;
  accentColor?: string;
  timestamp: number;
  autoHideSec?: number;
}

export interface FeaturedConfig {
  theme: OverlayThemePreset;
  aspectRatio: AspectRatioPreset;
  lowerThirdPosition: 'bottom-left' | 'bottom-center' | 'bottom-right';
  bannerPosition: 'top' | 'bottom';
  fontFamily: 'Outfit' | 'Plus Jakarta Sans' | 'JetBrains Mono';
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  surfaceOpacity: number;
  borderRadius: number;
  scale: number;
  bannerScale: number;
  showAvatar: boolean;
  showPlatform: boolean;
  showTimestamp: boolean;
  animation: OverlayAnimation;
  autoHideSec: number;
}

export interface ChatDockConfig {
  enabled: boolean;
  position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  layout: 'cards' | 'compact' | 'minimal';
  maxMessages: number;
  fadeAfterSec: number;
  showAvatars: boolean;
  showPlatform: boolean;
  showTimestamps: boolean;
  fontSize: number;
  width: number;
  surfaceOpacity: number;
}

export interface SavedBanner {
  id: string;
  title: string;
  authorName: string;
  subtitle?: string;
  message: string;
  mode: OverlayMode;
  platform: Platform;
  accentColor: string;
}

export interface TickerConfig {
  enabled: boolean;
  position: 'top' | 'bottom';
  speedSec: number;
  scale: number;
  accentColor: string;
  items: string[];
  paused?: boolean;
  direction?: 'left' | 'right';
  priorityAlert?: string;
  priorityAlertFlashing?: boolean;
  labelText?: string;
}

export type LowerThirdModeLayout =
  | 'preacher'
  | 'song'
  | 'guest'
  | 'announcement';

export type LowerThirdDesignVariant =
  | 'sacred-gold'
  | 'modern-glass'
  | 'vibrant-contemporary'
  | 'corporate-editorial'
  | 'cathedral-brass'
  | 'angled-ribbon'
  | 'podcast-neon'
  | 'minimal-split'
  | 'cinema-l3'
  | 'tech-keynote'
  | 'warm-amber'
  | 'broadcast-breaking'
  | 'amber-circle-split'
  | 'orbital-ring-fold'
  | 'live-news-strap'
  | 'violet-kinetic-bars'
  | 'obsidian-gold-plate'
  | 'amber-circle-right';

export type LowerThirdEmblemId =
  | 'sacred-crest'
  | 'sanctuary-arch'
  | 'modern-diamond'
  | 'broadcast-shield'
  | 'royal-crown'
  | 'worship-flame'
  | 'podcast-mic'
  | 'live-signal'
  | 'global-reach'
  | 'studio-spark';

export type LowerThirdLogoShape = 'circle' | 'rounded' | 'none';

export type LowerThirdTransition = 'slide-left' | 'wipe-reveal' | 'fade-up';

export type LowerThirdFontPairing =
  | 'playfair-inter'
  | 'montserrat-roboto'
  | 'poppins-opensans'
  | 'outfit-jakarta'
  | 'cormorant-jakarta'
  | 'oswald-roboto';

export interface ModularLowerThirdState {
  visible: boolean;
  modeLayout: LowerThirdModeLayout;
  designVariant: LowerThirdDesignVariant;
  primaryTitle: string;
  roleBadge: string;
  secondaryBar: string;
  subtitle: string;
  organizationName: string;
  logoDataUrl: string;
  logoShape: LowerThirdLogoShape;
  logoTransparentBg: boolean;
  emblemIcon?: LowerThirdEmblemId;
  logoSourceMode?: 'auto' | 'emblem' | 'custom';
  showLogo: boolean;
  showBadge: boolean;
  showSecondary: boolean;
  showSubtitle: boolean;
  showOrgTag: boolean;
  paletteId: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  fontPairing: LowerThirdFontPairing;
  transition: LowerThirdTransition;
  animatedEffect?: boolean;
  autoHideSec: number;
  cardOpacity?: number;
  cornerStyle?: 'sharp' | 'balanced' | 'pill';
  placement?: 'bottom-left' | 'bottom-center' | 'bottom-right';
  customScale?: number;
  shownAt: number;
}

export interface VoiceNoteQueueItem {
  id: string;
  senderName: string;
  senderAvatar?: string;
  audioUrl: string;
  durationSec: number;
  caption?: string;
  addedAt: number;
}

export interface ActiveVoiceOnAir {
  id: string;
  senderName: string;
  senderAvatar?: string;
  audioUrl: string;
  durationSec: number;
  caption: string;
  startedAt: number;
  playing: boolean;
}

export interface PlatformConnection {
  id: string;
  platform: Platform;
  target: string;
  status: 'connected' | 'connecting' | 'disconnected' | 'error';
  statusMessage?: string;
  messageCount: number;
  connectedAt?: number;
}

export interface RoomState {
  roomId: string;
  messages: ChatMessage[];
  featured: FeaturedOverlay | null;
  queue: FeaturedOverlay[];
  featuredConfig: FeaturedConfig;
  chatConfig: ChatDockConfig;
  banners: SavedBanner[];
  ticker: TickerConfig;
  modularLowerThird: ModularLowerThirdState;
  voiceQueue: VoiceNoteQueueItem[];
  activeVoiceOnAir: ActiveVoiceOnAir | null;
  connections: PlatformConnection[];
}

export type ServerWsEvent =
  | { type: 'state:init'; payload: RoomState }
  | { type: 'chat:message'; payload: ChatMessage }
  | { type: 'chat:delete'; payload: { id: string } }
  | { type: 'chat:clear' }
  | { type: 'featured:update'; payload: FeaturedOverlay | null }
  | { type: 'queue:update'; payload: FeaturedOverlay[] }
  | { type: 'featuredConfig:update'; payload: FeaturedConfig }
  | { type: 'chatConfig:update'; payload: ChatDockConfig }
  | { type: 'banners:update'; payload: SavedBanner[] }
  | { type: 'ticker:update'; payload: TickerConfig }
  | { type: 'modularL3:update'; payload: ModularLowerThirdState }
  | { type: 'voiceQueue:update'; payload: VoiceNoteQueueItem[] }
  | { type: 'voiceOnAir:update'; payload: ActiveVoiceOnAir | null }
  | { type: 'connections:update'; payload: PlatformConnection[] };

export type ClientWsEvent =
  | { type: 'featured:set'; payload: FeaturedOverlay }
  | { type: 'featured:clear' }
  | { type: 'queue:add'; payload: FeaturedOverlay }
  | { type: 'queue:remove'; payload: { id: string } }
  | { type: 'queue:next' }
  | { type: 'featuredConfig:update'; payload: Partial<FeaturedConfig> }
  | { type: 'chatConfig:update'; payload: Partial<ChatDockConfig> }
  | { type: 'banners:save'; payload: SavedBanner }
  | { type: 'banners:delete'; payload: { id: string } }
  | { type: 'ticker:update'; payload: Partial<TickerConfig> }
  | { type: 'modularL3:update'; payload: Partial<ModularLowerThirdState> }
  | { type: 'voiceQueue:add'; payload: VoiceNoteQueueItem }
  | { type: 'voiceQueue:remove'; payload: { id: string } }
  | { type: 'voiceQueue:updateCaption'; payload: { id: string; caption: string } }
  | { type: 'voiceOnAir:start'; payload: ActiveVoiceOnAir }
  | { type: 'voiceOnAir:stop' }
  | { type: 'voiceOnAir:caption'; payload: { caption: string } }
  | {
      type: 'chat:send';
      payload: {
        platform: Platform;
        authorName: string;
        authorHandle?: string;
        authorColor?: string;
        authorAvatar?: string;
        badges?: string[];
        message: string;
        amountLabel?: string;
        channel?: string;
      };
    }
  | { type: 'chat:delete'; payload: { id: string } }
  | { type: 'chat:clear' };
