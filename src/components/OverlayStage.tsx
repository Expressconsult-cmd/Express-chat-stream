import {useEffect, useMemo, useState} from 'react';
import {
  OUTPUT_RATIOS,
  type ChatMessage,
  type OverlayThemePreset,
  type RoomState,
} from '../types/stream';
import {MessageContent} from './MessageContent';
import {ModularLowerThirdCard} from './ModularLowerThirdCard';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';
import {VoiceOnAirBanner} from './VoiceOnAirBanner';

export type OverlayViewMode = 'all' | 'featured' | 'chat' | 'ticker';

interface OverlayStageProps {
  state: RoomState;
  view?: OverlayViewMode;
  isPreview?: boolean;
  onVoicePlaybackEnded?: () => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(15, 23, 42, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const THEME_PRESETS: Record<
  OverlayThemePreset,
  {
    label: string;
    surfaceColor: string;
    textColor: string;
    accentColor: string;
    surfaceOpacity: number;
    borderRadius: number;
  }
> = {
  'broadcast-pro': {
    label: 'Broadcast Pro',
    surfaceColor: '#0F172A',
    textColor: '#F8FAFC',
    accentColor: '#2563EB',
    surfaceOpacity: 0.94,
    borderRadius: 10,
  },
  'editorial-light': {
    label: 'Editorial Light',
    surfaceColor: '#FFFFFF',
    textColor: '#0F172A',
    accentColor: '#0F172A',
    surfaceOpacity: 0.96,
    borderRadius: 8,
  },
  'obsidian-glass': {
    label: 'Obsidian Glass',
    surfaceColor: '#090D16',
    textColor: '#F1F5F9',
    accentColor: '#38BDF8',
    surfaceOpacity: 0.82,
    borderRadius: 14,
  },
  'studio-minimal': {
    label: 'Studio Minimal',
    surfaceColor: '#18181B',
    textColor: '#FAFAFA',
    accentColor: '#F59E0B',
    surfaceOpacity: 0.92,
    borderRadius: 4,
  },
  'cobalt-bold': {
    label: 'Cobalt Bold',
    surfaceColor: '#1E3A8A',
    textColor: '#FFFFFF',
    accentColor: '#60A5FA',
    surfaceOpacity: 0.95,
    borderRadius: 12,
  },
};

function AvatarChip({
  name,
  avatar,
  color,
  size = 44,
}: {
  name: string;
  avatar?: string;
  color?: string;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || 'V').slice(0, 1).toUpperCase();

  if (avatar && !imgFailed) {
    return (
      <img
        src={avatar}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        style={{width: size, height: size}}
        className="rounded-lg object-cover shrink-0 border border-white/15"
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: color || '#2563EB',
      }}
      className="rounded-lg shrink-0 flex items-center justify-center font-bold text-white shadow-inner"
    >
      <span style={{fontSize: Math.round(size * 0.44)}}>{initial}</span>
    </div>
  );
}

export function OverlayStage({
  state,
  view = 'all',
  isPreview = false,
  onVoicePlaybackEnded,
}: OverlayStageProps) {
  const {
    featured,
    featuredConfig,
    chatConfig,
    messages,
    ticker,
    modularLowerThird,
    activeVoiceOnAir,
  } = state;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!chatConfig.fadeAfterSec) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [chatConfig.fadeAfterSec]);

  const ratioSpec =
    OUTPUT_RATIOS[featuredConfig.aspectRatio || '16:9'] || OUTPUT_RATIOS['16:9'];
  const isNarrowCanvas = ratioSpec.width <= 1080;

  const showFeatured = view === 'all' || view === 'featured';
  const showChat = (view === 'all' || view === 'chat') && chatConfig.enabled;
  const hasPriorityAlert = Boolean(ticker.priorityAlert?.trim());
  const showTicker =
    (view === 'all' || view === 'ticker') &&
    ticker.enabled &&
    (ticker.items.length > 0 || hasPriorityAlert);

  const visibleChatMessages = useMemo(() => {
    const cutoff =
      chatConfig.fadeAfterSec > 0 ? now - chatConfig.fadeAfterSec * 1000 : 0;
    const filtered =
      cutoff > 0 ? messages.filter((m) => m.timestamp >= cutoff) : messages;
    return filtered.slice(-chatConfig.maxMessages);
  }, [messages, chatConfig.fadeAfterSec, chatConfig.maxMessages, now]);

  const animClass =
    featuredConfig.animation === 'wipe'
      ? 'animate-overlay-wipe'
      : featuredConfig.animation === 'pop'
        ? 'animate-overlay-pop'
        : 'animate-overlay-slide';

  const featuredSurface = hexToRgba(
    featuredConfig.surfaceColor,
    featuredConfig.surfaceOpacity,
  );
  const accent = featured?.accentColor || featuredConfig.accentColor;

  const fontStyle = {
    fontFamily:
      featuredConfig.fontFamily === 'Outfit'
        ? 'var(--font-display)'
        : featuredConfig.fontFamily === 'JetBrains Mono'
          ? 'var(--font-mono)'
          : 'var(--font-sans)',
  };

  const tickerScale = Number(ticker.scale) > 0 ? Number(ticker.scale) : 1;
  const tickerHeightPx = Math.round(60 * tickerScale);
  const tickerBadgeFontPx = Math.round(16 * tickerScale);
  const tickerBadgePadX = Math.round(24 * tickerScale);
  const tickerTextPx = Math.round(24 * tickerScale);
  const tickerItemGapPx = Math.round(20 * tickerScale);
  const bottomSafeOffset =
    showTicker && ticker.position === 'bottom' ? tickerHeightPx + 24 : 32;
  const topSafeOffset =
    showTicker && ticker.position === 'top' ? tickerHeightPx + 24 : 32;

  // Responsive scale for modular lower third across 1080p, 9:16, and 4K/ultrawide
  const modularScale = Math.max(0.72, Math.min(ratioSpec.width / 1920, 1.35));

  // Lower-third responsive sizing without overflow
  const l3Scale = featuredConfig.scale || 1.05;
  const l3MaxWidth = Math.min(Math.round(860 * Math.min(l3Scale, 1.35)), ratioSpec.width - 48);

  // Banner sizing scales padding, typography & icons cleanly inside full width (never clips!)
  const bScale = featuredConfig.bannerScale || 1.15;
  const bannerPadX = Math.round(24 * bScale);
  const bannerPadY = Math.round(16 * bScale);
  const bannerTitlePx = Math.round(18 * bScale);
  const bannerSubPx = Math.round(13 * bScale);
  const bannerMsgPx = Math.round(20 * bScale);
  const bannerIconWrap = Math.round(32 * bScale);

  // Lower-third scaled dimensions that stay strictly within canvas bounds
  const l3PadX = Math.round(22 * l3Scale);
  const l3PadY = Math.round(16 * l3Scale);
  const l3TitlePx = Math.round(19 * l3Scale);
  const l3MetaPx = Math.round(13 * l3Scale);
  const l3MsgPx = Math.round(18 * l3Scale);
  const l3AvatarPx = Math.round(52 * l3Scale);

  const chatWidth = Math.min(chatConfig.width, ratioSpec.width - 56);
  const edgePad = isNarrowCanvas ? 24 : 36;

  const chatPositionStyle: React.CSSProperties = {
    width: chatWidth,
    ...(chatConfig.position.startsWith('bottom')
      ? {bottom: bottomSafeOffset}
      : {top: topSafeOffset}),
    ...(chatConfig.position.endsWith('left')
      ? {left: edgePad}
      : {right: edgePad}),
  };

  const lowerThirdPositionStyle: React.CSSProperties = {
    maxWidth: l3MaxWidth,
    bottom: bottomSafeOffset,
    ...(featuredConfig.lowerThirdPosition === 'bottom-center'
      ? {left: '50%', transform: 'translateX(-50%)'}
      : featuredConfig.lowerThirdPosition === 'bottom-right'
        ? {right: edgePad}
        : {left: edgePad}),
  };

  const formatClock = (ts: number) =>
    new Date(ts).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});

  const tickerMarqueeClass =
    ticker.direction === 'right'
      ? 'animate-ticker-scroll-reverse'
      : 'animate-ticker-scroll';

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        isPreview ? 'pointer-events-none' : ''
      }`}
    >
      {/* MODULAR BROADCAST LOWER THIRD */}
      {showFeatured && modularLowerThird?.visible && (
        <ModularLowerThirdCard
          config={modularLowerThird}
          scale={modularScale}
          bottomOffsetPx={bottomSafeOffset}
          edgePadPx={edgePad}
        />
      )}

      {/* LIVE VOICE NOTE WAVEFORM OVERLAY */}
      {showFeatured && activeVoiceOnAir && (
        <VoiceOnAirBanner
          voice={activeVoiceOnAir}
          accentColor={modularLowerThird?.accentColor || featuredConfig.accentColor}
          bottomOffsetPx={
            modularLowerThird?.visible
              ? bottomSafeOffset + Math.round(168 * modularScale)
              : bottomSafeOffset
          }
          edgePadPx={edgePad}
          isPreview={isPreview}
          onPlaybackEnded={onVoicePlaybackEnded}
        />
      )}

      {/* TICKER OVERLAY (STANDARD MARQUEE OR PRIORITY ALERT OVERRIDE) */}
      {showTicker && (
        <div
          className={`absolute left-0 right-0 z-30 flex items-center border-y overflow-hidden ${
            hasPriorityAlert
              ? 'border-amber-300/70 shadow-2xl'
              : 'border-white/15 backdrop-blur-md'
          } ${ticker.position === 'top' ? 'top-0' : 'bottom-0'} ${
            hasPriorityAlert && ticker.priorityAlertFlashing
              ? 'animate-priority-flash'
              : ''
          }`}
          style={{
            ...fontStyle,
            height: tickerHeightPx,
            minHeight: tickerHeightPx,
            backgroundColor: hasPriorityAlert
              ? hexToRgba('#991B1B', 0.96)
              : hexToRgba('#090D16', 0.92),
          }}
        >
          {hasPriorityAlert ? (
            <>
              <div
                className="h-full flex items-center shrink-0 font-extrabold tracking-widest uppercase bg-amber-400 text-slate-950 leading-none"
                style={{
                  paddingLeft: tickerBadgePadX,
                  paddingRight: tickerBadgePadX,
                  fontSize: tickerBadgeFontPx,
                }}
              >
                Priority Alert
              </div>
              <div className="flex-1 h-full flex items-center px-6 overflow-hidden">
                <p
                  className="font-bold tracking-wide text-white uppercase truncate"
                  style={{fontSize: tickerTextPx, lineHeight: 1.15}}
                >
                  {ticker.priorityAlert}
                </p>
              </div>
            </>
          ) : (
            <>
              <div
                className="h-full flex items-center shrink-0 font-bold tracking-wide uppercase text-white leading-none"
                style={{
                  backgroundColor: ticker.accentColor || '#2563EB',
                  paddingLeft: tickerBadgePadX,
                  paddingRight: tickerBadgePadX,
                  fontSize: tickerBadgeFontPx,
                }}
              >
                {ticker.labelText?.trim() || 'Live Feed'}
              </div>
              <div className="flex-1 h-full flex items-center overflow-hidden">
                <div
                  className={`${tickerMarqueeClass} items-center font-medium text-slate-100 whitespace-nowrap leading-none`}
                  style={
                    {
                      '--ticker-duration': `${ticker.speedSec}s`,
                      animationPlayState: ticker.paused ? 'paused' : 'running',
                      fontSize: tickerTextPx,
                      lineHeight: 1.15,
                    } as React.CSSProperties
                  }
                >
                  {[...ticker.items, ...ticker.items].map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center"
                      style={{
                        gap: tickerItemGapPx,
                        paddingLeft: tickerItemGapPx,
                        paddingRight: tickerItemGapPx,
                        fontSize: tickerTextPx,
                      }}
                    >
                      <span>
                        <MessageContent text={item} />
                      </span>
                      <span
                        className="font-bold"
                        style={{color: ticker.accentColor || '#60A5FA'}}
                        aria-hidden="true"
                      >
                        •
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* LIVE CHAT DOCK OVERLAY */}
      {showChat && visibleChatMessages.length > 0 && (
        <div
          className="absolute z-10 flex flex-col gap-2.5"
          style={chatPositionStyle}
        >
          {visibleChatMessages.map((msg: ChatMessage) => (
            <div
              key={msg.id}
              className="animate-overlay-slide flex items-start gap-3 px-4 py-3 border border-white/10 shadow-lg backdrop-blur-md"
              style={{
                backgroundColor:
                  chatConfig.layout === 'minimal'
                    ? hexToRgba('#090D16', chatConfig.surfaceOpacity * 0.72)
                    : hexToRgba('#0F172A', chatConfig.surfaceOpacity),
                borderRadius: chatConfig.layout === 'compact' ? 6 : 10,
              }}
            >
              {chatConfig.showAvatars && (
                <AvatarChip
                  name={msg.authorName}
                  avatar={msg.authorAvatar}
                  color={msg.authorColor || PLATFORM_META[msg.platform].color}
                  size={chatConfig.layout === 'compact' ? 30 : 36}
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap leading-tight">
                  {chatConfig.showPlatform && (
                    <PlatformIcon
                      platform={msg.platform}
                      className="w-4 h-4 shrink-0"
                    />
                  )}
                  <span
                    className="font-semibold truncate"
                    style={{
                      color: msg.authorColor || '#F8FAFC',
                      fontSize: Math.max(13, chatConfig.fontSize - 1),
                    }}
                  >
                    {msg.authorName}
                  </span>
                  {msg.badges && msg.badges.length > 0 && (
                    <span className="text-xs text-slate-400 font-medium">
                      {msg.badges.join(' · ')}
                    </span>
                  )}
                  {msg.amountLabel && (
                    <span className="text-xs font-semibold text-amber-300">
                      {msg.amountLabel}
                    </span>
                  )}
                  {chatConfig.showTimestamps && (
                    <span className="text-xs font-mono tabular-nums text-slate-400 ml-auto">
                      {formatClock(msg.timestamp)}
                    </span>
                  )}
                </div>
                <p
                  className="text-slate-100 leading-snug break-words mt-0.5"
                  style={{fontSize: chatConfig.fontSize}}
                >
                  <MessageContent text={msg.message} parts={msg.messageParts} />
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FEATURED LOWER-THIRD OVERLAY */}
      {showFeatured && featured && featured.mode === 'lower-third' && (
        <div
          key={featured.id}
          className="absolute z-20"
          style={{
            ...fontStyle,
            ...lowerThirdPositionStyle,
            width: isNarrowCanvas ? ratioSpec.width - edgePad * 2 : undefined,
          }}
        >
          <div
            className={`${animClass} relative overflow-hidden border border-white/15 shadow-2xl backdrop-blur-md`}
            style={{
              backgroundColor: featuredSurface,
              color: featuredConfig.textColor,
              borderRadius: featuredConfig.borderRadius,
            }}
          >
            <div className="h-1.5 w-full" style={{backgroundColor: accent}} />

            <div
              className="flex items-start gap-4"
              style={{
                paddingLeft: l3PadX,
                paddingRight: l3PadX,
                paddingTop: l3PadY,
                paddingBottom: l3PadY,
              }}
            >
              {featuredConfig.showAvatar && (
                <AvatarChip
                  name={featured.authorName}
                  avatar={featured.authorAvatar}
                  color={featured.authorColor || accent}
                  size={l3AvatarPx}
                />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {featuredConfig.showPlatform && (
                    <PlatformIcon
                      platform={featured.platform}
                      className="w-4 h-4 shrink-0"
                    />
                  )}
                  <span
                    className="font-bold tracking-tight leading-tight"
                    style={{fontSize: l3TitlePx}}
                  >
                    {featured.authorName}
                  </span>
                  {(featured.subtitle ||
                    (featured.badges && featured.badges.length > 0)) && (
                    <span
                      className="opacity-75 font-medium"
                      style={{fontSize: l3MetaPx}}
                    >
                      · {featured.subtitle || featured.badges?.join(' · ')}
                    </span>
                  )}
                  {featured.amountLabel && (
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded"
                      style={{backgroundColor: accent, color: '#FFFFFF'}}
                    >
                      {featured.amountLabel}
                    </span>
                  )}
                  {featuredConfig.showTimestamp && (
                    <span
                      className="font-mono tabular-nums opacity-60 ml-auto"
                      style={{fontSize: l3MetaPx}}
                    >
                      {formatClock(featured.timestamp)}
                    </span>
                  )}
                </div>

                <p
                  className="mt-1.5 leading-snug font-medium opacity-95 break-words"
                  style={{fontSize: l3MsgPx}}
                >
                  <MessageContent
                    text={featured.message}
                    parts={featured.messageParts}
                  />
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FEATURED FULL-WIDTH BANNER OVERLAY (scales cleanly inside frame without overflowing) */}
      {showFeatured && featured && featured.mode === 'banner' && (
        <div
          key={featured.id}
          className="absolute z-20"
          style={{
            ...fontStyle,
            left: edgePad,
            right: edgePad,
            ...(featuredConfig.bannerPosition === 'top'
              ? {top: topSafeOffset}
              : {bottom: bottomSafeOffset}),
          }}
        >
          <div
            className={`${animClass} relative overflow-hidden border border-white/15 shadow-2xl backdrop-blur-md`}
            style={{
              backgroundColor: featuredSurface,
              color: featuredConfig.textColor,
              borderRadius: featuredConfig.borderRadius,
            }}
          >
            <div
              className={`flex items-stretch ${
                isNarrowCanvas ? 'flex-col' : 'flex-row'
              }`}
            >
              <div
                className="flex items-center gap-3.5 shrink-0"
                style={{
                  backgroundColor: accent,
                  color: '#FFFFFF',
                  paddingLeft: bannerPadX,
                  paddingRight: bannerPadX,
                  paddingTop: isNarrowCanvas
                    ? Math.round(bannerPadY * 0.72)
                    : bannerPadY,
                  paddingBottom: isNarrowCanvas
                    ? Math.round(bannerPadY * 0.72)
                    : bannerPadY,
                }}
              >
                {featuredConfig.showPlatform && (
                  <div
                    className="rounded-md bg-white/95 flex items-center justify-center shrink-0"
                    style={{width: bannerIconWrap, height: bannerIconWrap}}
                  >
                    <PlatformIcon
                      platform={featured.platform}
                      className="shrink-0"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <div
                    className="font-bold leading-tight truncate"
                    style={{fontSize: bannerTitlePx}}
                  >
                    {featured.authorName}
                  </div>
                  {(featured.subtitle || featured.amountLabel) && (
                    <div
                      className="text-white/85 truncate mt-0.5"
                      style={{fontSize: bannerSubPx}}
                    >
                      {featured.amountLabel || featured.subtitle}
                    </div>
                  )}
                </div>
              </div>

              <div
                className="flex-1 flex items-center justify-between gap-4 min-w-0"
                style={{
                  paddingLeft: bannerPadX,
                  paddingRight: bannerPadX,
                  paddingTop: bannerPadY,
                  paddingBottom: bannerPadY,
                }}
              >
                <p
                  className="font-medium leading-snug break-words"
                  style={{fontSize: bannerMsgPx}}
                >
                  <MessageContent
                    text={featured.message}
                    parts={featured.messageParts}
                  />
                </p>
                {featuredConfig.showTimestamp && (
                  <span
                    className="font-mono tabular-nums opacity-60 shrink-0"
                    style={{fontSize: Math.max(12, bannerSubPx)}}
                  >
                    {formatClock(featured.timestamp)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
