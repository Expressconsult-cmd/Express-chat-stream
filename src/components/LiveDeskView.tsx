import {
  ArrowDown,
  ArrowRight,
  ListPlus,
  MessageSquarePlus,
  Pause,
  Pencil,
  Play,
  Radio,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useTheme} from '../context/ThemeContext';
import type {
  AspectRatioPreset,
  ChatMessage,
  FeaturedOverlay,
  OverlayMode,
  Platform,
  RoomState,
} from '../types/stream';
import {MessageContent, normalizeShortcodes} from './MessageContent';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';
import {ScaledPreview} from './ScaledPreview';

interface LiveDeskViewProps {
  state: RoomState;
  onCastFeatured: (overlay: FeaturedOverlay) => void;
  onClearFeatured: () => void;
  onEnqueue: (overlay: FeaturedOverlay) => void;
  onRemoveQueue: (id: string) => void;
  onNextQueue: () => void;
  onSendChat: (payload: {
    platform: Platform;
    authorName: string;
    authorHandle?: string;
    authorColor?: string;
    badges?: string[];
    message: string;
    amountLabel?: string;
  }) => void;
  onDeleteChat: (id: string) => void;
  onClearChat: () => void;
  onUpdateAutoHide: (sec: number) => void;
  onChangeRatio: (ratio: AspectRatioPreset) => void;
  onGoToSources: () => void;
}

const FILTER_OPTIONS: Array<{id: 'all' | Platform; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'twitch', label: 'Twitch'},
  {id: 'youtube', label: 'YouTube'},
  {id: 'kick', label: 'Kick'},
  {id: 'tiktok', label: 'TikTok'},
  {id: 'discord', label: 'Discord'},
  {id: 'custom', label: 'Studio'},
];

export function LiveDeskView({
  state,
  onCastFeatured,
  onClearFeatured,
  onEnqueue,
  onRemoveQueue,
  onNextQueue,
  onSendChat,
  onDeleteChat,
  onClearChat,
  onUpdateAutoHide,
  onChangeRatio,
  onGoToSources,
}: LiveDeskViewProps) {
  const {theme} = useTheme();
  const [platformFilter, setPlatformFilter] = useState<'all' | Platform>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoFollow, setAutoFollow] = useState(false);
  const [newBelowCount, setNewBelowCount] = useState(0);

  // Quick Custom Cast / Message Composer state
  const [customAuthor, setCustomAuthor] = useState('Studio Host');
  const [customSubtitle, setCustomSubtitle] = useState('Live Broadcast');
  const [customPlatform, setCustomPlatform] = useState<Platform>('custom');
  const [customMessage, setCustomMessage] = useState('');
  const [customAmount, setCustomAmount] = useState('');

  const feedRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef<number>(0);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.messages.filter((m) => {
      if (platformFilter !== 'all' && m.platform !== platformFilter) {
        return false;
      }
      if (q) {
        return (
          m.authorName.toLowerCase().includes(q) ||
          m.message.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.messages, platformFilter, searchQuery]);

  useEffect(() => {
    const el = feedRef.current;
    const prev = prevCountRef.current;
    const next = filteredMessages.length;
    prevCountRef.current = next;

    if (!el || next <= prev) {
      if (next === 0) setNewBelowCount(0);
      return;
    }

    const delta = next - prev;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 28;

    if (autoFollow) {
      el.scrollTop = el.scrollHeight;
      setNewBelowCount(0);
    } else if (!isNearBottom && el.scrollHeight > el.clientHeight + 8) {
      setNewBelowCount((c) => c + delta);
    }
  }, [filteredMessages.length, autoFollow]);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 28;
    if (isAtBottom && newBelowCount > 0) {
      setNewBelowCount(0);
    }
  };

  const scrollToLatest = () => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTo({top: el.scrollHeight, behavior: 'smooth'});
    setNewBelowCount(0);
  };

  const buildFeaturedFromMessage = (
    msg: ChatMessage,
    mode: OverlayMode,
  ): FeaturedOverlay => ({
    id: `msg-${msg.id}-${mode}`,
    mode,
    platform: msg.platform,
    authorName: msg.authorName,
    subtitle: msg.authorHandle || msg.badges?.join(' · ') || PLATFORM_META[msg.platform].label,
    authorAvatar: msg.authorAvatar,
    authorColor: msg.authorColor || PLATFORM_META[msg.platform].color,
    badges: msg.badges,
    message: msg.message,
    messageParts: msg.messageParts,
    amountLabel: msg.amountLabel,
    accentColor: state.featuredConfig.accentColor,
    timestamp: Date.now(),
    autoHideSec: state.featuredConfig.autoHideSec,
  });

  const handleQuickCast = (mode: OverlayMode) => {
    const text = customMessage.trim();
    if (!text) return;
    onCastFeatured({
      id: crypto.randomUUID(),
      mode,
      platform: customPlatform,
      authorName: customAuthor.trim() || 'Guest',
      subtitle: customSubtitle.trim() || undefined,
      authorColor: PLATFORM_META[customPlatform].color,
      message: text,
      amountLabel: customAmount.trim() || undefined,
      accentColor: state.featuredConfig.accentColor,
      timestamp: Date.now(),
      autoHideSec: state.featuredConfig.autoHideSec,
    });
  };

  const handleSendToFeed = () => {
    const text = customMessage.trim();
    if (!text) return;
    onSendChat({
      platform: customPlatform,
      authorName: customAuthor.trim() || 'Studio Host',
      authorHandle: customSubtitle.trim() || undefined,
      authorColor: PLATFORM_META[customPlatform].color,
      message: text,
      amountLabel: customAmount.trim() || undefined,
    });
    setCustomMessage('');
    setCustomAmount('');
  };

  const loadMessageIntoComposer = (msg: ChatMessage) => {
    setCustomAuthor(msg.authorName);
    setCustomSubtitle(msg.authorHandle || msg.badges?.join(' · ') || '');
    setCustomPlatform(msg.platform);
    setCustomMessage(normalizeShortcodes(msg.message));
    setCustomAmount(msg.amountLabel || '');
  };

  const injectSampleBatch = () => {
    const samples: Array<{
      platform: Platform;
      authorName: string;
      badges?: string[];
      message: string;
      amountLabel?: string;
    }> = [
      {
        platform: 'twitch',
        authorName: 'MayaStreamz',
        badges: ['Mod', 'Sub'],
        message: 'Audio levels sound crisp today! How did you wire the dual-camera scene switch?',
      },
      {
        platform: 'youtube',
        authorName: 'Devon Carter',
        badges: ['Member'],
        amountLabel: '$10.00',
        message: 'Huge fan of the breakdown — can you share the overlay preset after the stream?',
      },
      {
        platform: 'kick',
        authorName: 'KairoLive',
        message: 'Greetings from Berlin! Watching on 1440p and the lower-third animations look super clean.',
      },
    ];
    for (const sample of samples) {
      onSendChat({
        ...sample,
        authorColor: PLATFORM_META[sample.platform].color,
      });
    }
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: UNIFIED MULTI-PLATFORM CHAT + QUICK CAST COMPOSER */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl overflow-hidden flex flex-col shadow-sm dark:shadow-none">
          {/* Toolbar */}
          <div className="px-4 py-3 border-b border-slate-300 dark:border-slate-700/90 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg overflow-x-auto">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlatformFilter(opt.id)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    platformFilter === opt.id
                      ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-xs dark:shadow-none'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter messages..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 w-44"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !autoFollow;
                  setAutoFollow(next);
                  if (next) scrollToLatest();
                }}
                title={autoFollow ? 'Lock current scroll position' : 'Auto-follow new comments'}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  !autoFollow
                    ? 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white'
                    : 'bg-blue-600/15 dark:bg-blue-600/20 border-blue-500/40 text-blue-700 dark:text-blue-300'
                }`}
              >
                {autoFollow ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{autoFollow ? 'Auto-follow' : 'Scroll Locked'}</span>
              </button>

              {state.messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  title="Clear chat history"
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Feed Body */}
          <div className="relative">
            <div
              ref={feedRef}
              onScroll={handleFeedScroll}
              className="h-[440px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/70"
            >
            {filteredMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
                <Radio className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-3" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {state.messages.length === 0
                    ? 'Waiting for live chat messages'
                    : 'No messages match your filter'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                  {state.messages.length === 0
                    ? 'Connect Twitch, YouTube Live, or Kick in Sources & Setup, or inject sample viewer messages to test one-click Lower-Third and Banner casting.'
                    : 'Clear the search filter or switch back to All platforms to view incoming chat.'}
                </p>
                {state.messages.length === 0 && (
                  <div className="flex items-center gap-3 mt-5">
                    <button
                      type="button"
                      onClick={onGoToSources}
                      className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
                    >
                      Connect Platform
                    </button>
                    <button
                      type="button"
                      onClick={injectSampleBatch}
                      className="px-4 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Load Sample Chat
                    </button>
                  </div>
                )}
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isLowerThirdActive =
                  state.featured?.id === `msg-${msg.id}-lower-third`;
                const isBannerActive =
                  state.featured?.id === `msg-${msg.id}-banner`;

                return (
                  <div
                    key={msg.id}
                    className={`px-4 py-3 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isLowerThirdActive || isBannerActive
                        ? 'bg-blue-600/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <PlatformIcon
                          platform={msg.platform}
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <span
                          className="font-bold text-slate-950 dark:text-white"
                          style={
                            theme === 'dark' && msg.authorColor
                              ? {color: msg.authorColor}
                              : undefined
                          }
                        >
                          {msg.authorName}
                        </span>
                        {msg.badges && msg.badges.length > 0 && (
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            · {msg.badges.join(' · ')}
                          </span>
                        )}
                        {msg.amountLabel && (
                          <span className="font-bold text-amber-600 dark:text-amber-300">
                            · {msg.amountLabel}
                          </span>
                        )}
                        <span className="text-slate-500 dark:text-slate-400 font-mono font-semibold tabular-nums">
                          · {formatTime(msg.timestamp)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-slate-900 dark:text-white mt-1 break-words leading-snug">
                        <MessageContent
                          text={msg.message}
                          parts={msg.messageParts}
                        />
                      </p>
                    </div>

                    {/* 1-Click Cast Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          isLowerThirdActive
                            ? onClearFeatured()
                            : onCastFeatured(
                                buildFeaturedFromMessage(msg, 'lower-third'),
                              )
                        }
                        className={`px-2.5 py-1.5 text-xs font-bold rounded-md border transition-colors whitespace-nowrap ${
                          isLowerThirdActive
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-blue-600 hover:border-blue-500 hover:text-white'
                        }`}
                      >
                        {isLowerThirdActive ? 'Hide L3' : 'Lower-Third'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isBannerActive
                            ? onClearFeatured()
                            : onCastFeatured(buildFeaturedFromMessage(msg, 'banner'))
                        }
                        className={`px-2.5 py-1.5 text-xs font-bold rounded-md border transition-colors whitespace-nowrap ${
                          isBannerActive
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-blue-600 hover:border-blue-500 hover:text-white'
                        }`}
                      >
                        {isBannerActive ? 'Hide Banner' : 'Banner'}
                      </button>

                      <button
                        type="button"
                        onClick={() => loadMessageIntoComposer(msg)}
                        title="Customize sender name & message before casting"
                        className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onEnqueue(buildFeaturedFromMessage(msg, 'lower-third'))
                        }
                        title="Add to Q&A Queue"
                        className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md transition-colors"
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteChat(msg.id)}
                        title="Remove message"
                        className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            </div>

            {newBelowCount > 0 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
                <button
                  type="button"
                  onClick={scrollToLatest}
                  className="px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-lg border border-blue-400/30 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>
                    {newBelowCount} new {newBelowCount === 1 ? 'message' : 'messages'} · Jump to latest
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* QUICK CUSTOM CAST COMPOSER */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Custom Sender &amp; Message Cast
            </h3>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Customize name, subtitle, or message and cast directly
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-2.5">
            <select
              value={customPlatform}
              onChange={(e) => setCustomPlatform(e.target.value as Platform)}
              aria-label="Platform"
              className="sm:col-span-3 px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            >
              <option value="custom">Studio</option>
              <option value="twitch">Twitch</option>
              <option value="youtube">YouTube</option>
              <option value="kick">Kick</option>
              <option value="tiktok">TikTok</option>
              <option value="discord">Discord</option>
            </select>

            <input
              type="text"
              value={customAuthor}
              onChange={(e) => setCustomAuthor(e.target.value)}
              placeholder="Sender Name"
              className="sm:col-span-4 px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />

            <input
              type="text"
              value={customSubtitle}
              onChange={(e) => setCustomSubtitle(e.target.value)}
              placeholder="Subtitle / Role (optional)"
              className="sm:col-span-3 px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />

            <input
              type="text"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="Tip / Badge"
              className="sm:col-span-2 px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleQuickCast('lower-third');
                }
              }}
              placeholder="Type customized message to cast on air..."
              className="flex-1 px-3 py-2 text-sm font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleQuickCast('lower-third')}
                disabled={!customMessage.trim()}
                className="px-3.5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                Cast Lower-Third
              </button>
              <button
                type="button"
                onClick={() => handleQuickCast('banner')}
                disabled={!customMessage.trim()}
                className="px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg transition-colors whitespace-nowrap"
              >
                Cast Banner
              </button>
              <button
                type="button"
                onClick={handleSendToFeed}
                disabled={!customMessage.trim()}
                title="Post message into Live Chat feed"
                className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* RIGHT: LIVE PROGRAM MONITOR + ON-AIR CONTROLS + QUEUE */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <ScaledPreview
          state={state}
          onClearFeatured={onClearFeatured}
          onChangeRatio={onChangeRatio}
        />

        {/* On-Air Timing & Active Card Controls */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-4 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                On-Air Timing &amp; Quick Switch
              </h3>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                Auto-clear overlays after a set duration or switch modes live.
              </p>
            </div>

            <select
              value={state.featuredConfig.autoHideSec}
              onChange={(e) => onUpdateAutoHide(Number(e.target.value))}
              aria-label="Auto-hide timer"
              className="px-2.5 py-1.5 text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            >
              <option value={0}>Manual Clear</option>
              <option value={8}>Auto-hide 8s</option>
              <option value={15}>Auto-hide 15s</option>
              <option value={30}>Auto-hide 30s</option>
            </select>
          </div>

          {state.featured ? (
            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <PlatformIcon
                    platform={state.featured.platform}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span className="font-bold text-slate-950 dark:text-white truncate">
                    {state.featured.authorName}
                  </span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    · {state.featured.mode === 'banner' ? 'Banner' : 'Lower-Third'}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate mt-1">
                  {state.featured.message}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onCastFeatured({
                      ...state.featured!,
                      mode:
                        state.featured!.mode === 'lower-third'
                          ? 'banner'
                          : 'lower-third',
                    })
                  }
                  className="px-2.5 py-1.5 text-xs font-bold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-white rounded-md transition-colors whitespace-nowrap"
                >
                  Switch to{' '}
                  {state.featured.mode === 'lower-third' ? 'Banner' : 'Lower-Third'}
                </button>
                <button
                  type="button"
                  onClick={onClearFeatured}
                  className="px-2.5 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-md transition-colors whitespace-nowrap"
                >
                  Off Air
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-700/80 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-between">
              <span>No lower-third or banner currently on air.</span>
              <span className="font-mono font-bold text-slate-500 dark:text-slate-400">ESC to clear</span>
            </div>
          )}
        </section>

        {/* Q&A Queue */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                Pinned Q&amp;A Queue
              </h3>
              <span className="text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {state.queue.length}
              </span>
            </div>

            <button
              type="button"
              onClick={onNextQueue}
              disabled={state.queue.length === 0}
              className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Cast Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {state.queue.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-3 flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              <span>
                Click the queue button on any chat message to line up viewer questions.
              </span>
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {state.queue.map((item, idx) => (
                <div
                  key={item.id}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-mono tabular-nums text-slate-500">
                        {idx + 1}.
                      </span>
                      <PlatformIcon
                        platform={item.platform}
                        className="w-3 h-3 shrink-0"
                      />
                      <span className="font-medium text-slate-900 dark:text-slate-200 truncate">
                        {item.authorName}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                      <MessageContent
                        text={item.message}
                        parts={item.messageParts}
                      />
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onCastFeatured(item);
                        onRemoveQueue(item.id);
                      }}
                      className="px-2 py-1 text-[11px] font-medium bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 text-slate-800 dark:text-slate-200 hover:text-white rounded transition-colors"
                    >
                      Cast
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveQueue(item.id)}
                      className="p-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
