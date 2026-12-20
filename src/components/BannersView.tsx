import {Pencil, Plus, RotateCcw, Trash2, X} from 'lucide-react';
import {useState} from 'react';
import type {
  AspectRatioPreset,
  FeaturedOverlay,
  OverlayMode,
  Platform,
  RoomState,
  SavedBanner,
  TickerConfig,
} from '../types/stream';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';
import {ScaledPreview} from './ScaledPreview';

const STARTER_PRESETS: SavedBanner[] = [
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

interface BannersViewProps {
  state: RoomState;
  onCastFeatured: (overlay: FeaturedOverlay) => void;
  onClearFeatured: () => void;
  onSaveBanner: (banner: SavedBanner) => void;
  onDeleteBanner: (id: string) => void;
  onUpdateTicker: (patch: Partial<TickerConfig>) => void;
  onChangeRatio: (ratio: AspectRatioPreset) => void;
}

export function BannersView({
  state,
  onCastFeatured,
  onClearFeatured,
  onSaveBanner,
  onDeleteBanner,
  onUpdateTicker,
  onChangeRatio,
}: BannersViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<OverlayMode>('banner');
  const [platform, setPlatform] = useState<Platform>('custom');
  const [accentColor, setAccentColor] = useState('#2563EB');

  const [newTickerLine, setNewTickerLine] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAuthorName('');
    setSubtitle('');
    setMessage('');
    setMode('banner');
    setPlatform('custom');
    setAccentColor('#2563EB');
  };

  const handleEdit = (banner: SavedBanner) => {
    setEditingId(banner.id);
    setTitle(banner.title);
    setAuthorName(banner.authorName);
    setSubtitle(banner.subtitle || '');
    setMessage(banner.message);
    setMode(banner.mode);
    setPlatform(banner.platform);
    setAccentColor(banner.accentColor);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !message.trim()) return;
    onSaveBanner({
      id: editingId || crypto.randomUUID(),
      title: title.trim() || authorName.trim(),
      authorName: authorName.trim(),
      subtitle: subtitle.trim() || undefined,
      message: message.trim(),
      mode,
      platform,
      accentColor,
    });
    resetForm();
  };

  const castBanner = (banner: SavedBanner, overrideMode?: OverlayMode) => {
    const activeId = `banner-${banner.id}`;
    onCastFeatured({
      id: activeId,
      mode: overrideMode || banner.mode,
      platform: banner.platform,
      authorName: banner.authorName,
      subtitle: banner.subtitle,
      authorColor: PLATFORM_META[banner.platform].color,
      message: banner.message,
      accentColor: banner.accentColor,
      timestamp: Date.now(),
      autoHideSec: state.featuredConfig.autoHideSec,
    });
  };

  const handleAddTickerLine = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTickerLine.trim();
    if (!cleaned) return;
    onUpdateTicker({
      items: [...state.ticker.items, cleaned],
    });
    setNewTickerLine('');
  };

  const handleRemoveTickerLine = (index: number) => {
    onUpdateTicker({
      items: state.ticker.items.filter((_, idx) => idx !== index),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: SAVED BANNERS + TICKER CONTROLS */}
      <div className="lg:col-span-7 space-y-6">
        {/* Banner Library */}
        <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 shadow-sm dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Saved Banners &amp; Lower-Third Presets
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Launch reusable stream announcements, sponsor callouts, or Q&amp;A prompts in one click.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                for (const preset of STARTER_PRESETS) {
                  if (!state.banners.some((b) => b.id === preset.id)) {
                    onSaveBanner(preset);
                  }
                }
              }}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Load Starter Pack</span>
            </button>
          </div>

          <div className="space-y-2.5 mb-6">
            {state.banners.map((banner) => {
              const isLive = state.featured?.id === `banner-${banner.id}`;
              return (
                <div
                  key={banner.id}
                  className={`p-3.5 rounded-lg border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isLive
                      ? 'bg-blue-600/10 border-blue-500/50'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{backgroundColor: banner.accentColor}}
                      />
                      <PlatformIcon
                        platform={banner.platform}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {banner.authorName}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        · {banner.mode === 'banner' ? 'Full Banner' : 'Lower-Third'}
                      </span>
                      {banner.subtitle && (
                        <span className="text-slate-500 truncate">
                          · {banner.subtitle}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 break-words">
                      {banner.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        isLive ? onClearFeatured() : castBanner(banner)
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        isLive
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      {isLive ? 'Hide' : 'Send On Air'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        castBanner(
                          banner,
                          banner.mode === 'banner' ? 'lower-third' : 'banner',
                        )
                      }
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-md transition-colors whitespace-nowrap"
                    >
                      As {banner.mode === 'banner' ? 'Lower-Third' : 'Banner'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEdit(banner)}
                      title="Edit preset"
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-200/80 dark:bg-slate-800/80 rounded-md transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBanner(banner.id)}
                      title="Delete preset"
                      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-200/80 dark:bg-slate-800/80 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Create / Edit Banner Form */}
          <form
            onSubmit={handleSave}
            className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {editingId ? 'Edit Banner Preset' : 'Create New Banner / Lower-Third'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Header / Sender Name (e.g. Live Q&A)"
                className="sm:col-span-5 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Subtitle (optional)"
                className="sm:col-span-4 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as OverlayMode)}
                aria-label="Default overlay mode"
                className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="banner">Full Banner</option>
                <option value="lower-third">Lower-Third</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Banner or lower-third body message..."
                className="sm:col-span-7 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                aria-label="Platform icon"
                className="sm:col-span-3 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="custom">Studio Icon</option>
                <option value="twitch">Twitch</option>
                <option value="youtube">YouTube</option>
                <option value="kick">Kick</option>
                <option value="tiktok">TikTok</option>
                <option value="discord">Discord</option>
              </select>
              <div className="sm:col-span-2 flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  aria-label="Banner accent color"
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {accentColor}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!authorName.trim() || !message.trim()}
                className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Update Preset' : 'Save Banner Preset'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Scrolling News Ticker Manager */}
        <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Scrolling Broadcast Ticker
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Continuous marquee bar pinned to the top or bottom of your stream canvas.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onUpdateTicker({enabled: !state.ticker.enabled})}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                state.ticker.enabled
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {state.ticker.enabled ? 'Turn Ticker Off' : 'Turn Ticker On'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Position
              </label>
              <select
                value={state.ticker.position}
                onChange={(e) =>
                  onUpdateTicker({position: e.target.value as 'top' | 'bottom'})
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="bottom">Bottom Edge</option>
                <option value="top">Top Edge</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Ticker Size ({Math.round((state.ticker.scale || 1) * 100)}%)
              </label>
              <input
                type="range"
                min={0.8}
                max={3.0}
                step={0.05}
                value={state.ticker.scale || 1}
                onChange={(e) =>
                  onUpdateTicker({scale: Number(e.target.value)})
                }
                className="w-full accent-blue-500 mt-2"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Loop Duration ({state.ticker.speedSec}s)
              </label>
              <input
                type="range"
                min={12}
                max={60}
                value={state.ticker.speedSec}
                onChange={(e) =>
                  onUpdateTicker({speedSec: Number(e.target.value)})
                }
                className="w-full accent-blue-500 mt-2"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Accent Color
              </label>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg">
                <input
                  type="color"
                  value={state.ticker.accentColor}
                  onChange={(e) =>
                    onUpdateTicker({accentColor: e.target.value})
                  }
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                  {state.ticker.accentColor}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {state.ticker.items.map((item, idx) => (
              <div
                key={idx}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-3"
              >
                <span className="text-xs text-slate-800 dark:text-slate-200 truncate">{item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTickerLine(idx)}
                  className="text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddTickerLine} className="flex gap-2">
            <input
              type="text"
              value={newTickerLine}
              onChange={(e) => setNewTickerLine(e.target.value)}
              placeholder="Add headline or announcement to ticker..."
              className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!newTickerLine.trim()}
              className="px-3.5 py-2 text-xs font-medium bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-900 dark:text-slate-100 rounded-lg transition-colors whitespace-nowrap"
            >
              Add Line
            </button>
          </form>
        </section>
      </div>

      {/* RIGHT: LIVE PREVIEW */}
      <div className="lg:col-span-5 lg:sticky lg:top-6">
        <ScaledPreview
          state={state}
          onClearFeatured={onClearFeatured}
          onChangeRatio={onChangeRatio}
        />
      </div>
    </div>
  );
}
