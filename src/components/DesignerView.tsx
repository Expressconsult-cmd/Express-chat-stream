import {
  OUTPUT_RATIOS,
  type AspectRatioPreset,
  type ChatDockConfig,
  type FeaturedConfig,
  type FeaturedOverlay,
  type OverlayAnimation,
  type OverlayThemePreset,
  type RoomState,
  type TickerConfig,
} from '../types/stream';
import {THEME_PRESETS} from './OverlayStage';
import {ScaledPreview} from './ScaledPreview';

interface DesignerViewProps {
  state: RoomState;
  onUpdateFeaturedConfig: (patch: Partial<FeaturedConfig>) => void;
  onUpdateChatConfig: (patch: Partial<ChatDockConfig>) => void;
  onUpdateTicker: (patch: Partial<TickerConfig>) => void;
  onCastFeatured: (overlay: FeaturedOverlay) => void;
  onClearFeatured: () => void;
  onChangeRatio: (ratio: AspectRatioPreset) => void;
}

export function DesignerView({
  state,
  onUpdateFeaturedConfig,
  onUpdateChatConfig,
  onUpdateTicker,
  onCastFeatured,
  onClearFeatured,
  onChangeRatio,
}: DesignerViewProps) {
  const {featuredConfig, chatConfig, ticker} = state;

  const applyThemePreset = (presetKey: OverlayThemePreset) => {
    const preset = THEME_PRESETS[presetKey];
    onUpdateFeaturedConfig({
      theme: presetKey,
      surfaceColor: preset.surfaceColor,
      textColor: preset.textColor,
      accentColor: preset.accentColor,
      surfaceOpacity: preset.surfaceOpacity,
      borderRadius: preset.borderRadius,
    });
  };

  const previewSample = (mode: 'lower-third' | 'banner') => {
    onCastFeatured({
      id: `designer-preview-${mode}`,
      mode,
      platform: 'twitch',
      authorName: 'Alex Rivera',
      subtitle: 'Twitch · Moderator',
      authorColor: '#9146FF',
      message:
        mode === 'banner'
          ? 'Live multi-platform stream Q&A is open — drop your questions in chat to appear on air.'
          : 'The new low-latency OBS overlay transitions look crisp! How fast is the WebSocket sync?',
      accentColor: featuredConfig.accentColor,
      timestamp: Date.now(),
      autoHideSec: 0,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: DESIGN CONTROLS */}
      <div className="lg:col-span-6 space-y-6">
        {/* Featured Lower-Third & Banner Style */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-5 shadow-sm dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                Lower-Third &amp; Banner Appearance
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                Every change updates connected OBS Browser Sources instantly.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => previewSample('lower-third')}
                className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-colors whitespace-nowrap"
              >
                Preview Lower-Third
              </button>
              <button
                type="button"
                onClick={() => previewSample('banner')}
                className="px-3.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-white border border-slate-300 dark:border-slate-600 rounded-md transition-colors whitespace-nowrap"
              >
                Preview Banner
              </button>
            </div>
          </div>

          {/* Output Ratio for Platform */}
          <div>
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-100 mb-2">
              Stream Output Ratio &amp; Platform Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(OUTPUT_RATIOS) as AspectRatioPreset[]).map((key) => {
                const spec = OUTPUT_RATIOS[key];
                const active = (featuredConfig.aspectRatio || '16:9') === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeRatio(key)}
                    className={`px-3 py-2 text-left rounded-lg border transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-600/10 dark:bg-blue-600/15 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">
                      {spec.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {spec.platforms}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Presets */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Theme Preset
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(THEME_PRESETS) as OverlayThemePreset[]).map((key) => {
                const preset = THEME_PRESETS[key];
                const active = featuredConfig.theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyThemePreset(key)}
                    className={`px-3 py-2 text-left rounded-lg border transition-colors flex items-center gap-2.5 ${
                      active
                        ? 'border-blue-500 bg-blue-600/10 dark:bg-blue-600/15 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15 dark:border-white/20"
                      style={{backgroundColor: preset.accentColor}}
                    />
                    <span className="text-xs font-medium truncate">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Positions & Font */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Lower-Third Position
              </label>
              <select
                value={featuredConfig.lowerThirdPosition}
                onChange={(e) =>
                  onUpdateFeaturedConfig({
                    lowerThirdPosition: e.target.value as FeaturedConfig['lowerThirdPosition'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Banner Position
              </label>
              <select
                value={featuredConfig.bannerPosition}
                onChange={(e) =>
                  onUpdateFeaturedConfig({
                    bannerPosition: e.target.value as FeaturedConfig['bannerPosition'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="bottom">Bottom Full Width</option>
                <option value="top">Top Full Width</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Entry Animation
              </label>
              <select
                value={featuredConfig.animation}
                onChange={(e) =>
                  onUpdateFeaturedConfig({
                    animation: e.target.value as OverlayAnimation,
                  })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="slide">Slide Up</option>
                <option value="wipe">Broadcast Wipe</option>
                <option value="pop">Scale Pop</option>
              </select>
            </div>
          </div>

          {/* Font & Colors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Typography
              </label>
              <select
                value={featuredConfig.fontFamily}
                onChange={(e) =>
                  onUpdateFeaturedConfig({
                    fontFamily: e.target.value as FeaturedConfig['fontFamily'],
                  })
                }
                className="w-full px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="Outfit">Outfit Display</option>
                <option value="Plus Jakarta Sans">Jakarta Sans</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Accent
              </label>
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg">
                <input
                  type="color"
                  value={featuredConfig.accentColor}
                  onChange={(e) =>
                    onUpdateFeaturedConfig({accentColor: e.target.value})
                  }
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  {featuredConfig.accentColor}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Surface
              </label>
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg">
                <input
                  type="color"
                  value={featuredConfig.surfaceColor}
                  onChange={(e) =>
                    onUpdateFeaturedConfig({surfaceColor: e.target.value})
                  }
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  {featuredConfig.surfaceColor}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Text
              </label>
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg">
                <input
                  type="color"
                  value={featuredConfig.textColor}
                  onChange={(e) =>
                    onUpdateFeaturedConfig({textColor: e.target.value})
                  }
                  className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  {featuredConfig.textColor}
                </span>
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Banner Size ({Math.round((featuredConfig.bannerScale || 1.15) * 100)}%)
              </label>
              <input
                type="range"
                min={0.8}
                max={2.6}
                step={0.05}
                value={featuredConfig.bannerScale || 1.15}
                onChange={(e) =>
                  onUpdateFeaturedConfig({bannerScale: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Lower-Third Size ({Math.round(featuredConfig.scale * 100)}%)
              </label>
              <input
                type="range"
                min={0.8}
                max={2.5}
                step={0.05}
                value={featuredConfig.scale}
                onChange={(e) =>
                  onUpdateFeaturedConfig({scale: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Scrolling Ticker Size ({Math.round((ticker.scale || 1) * 100)}%)
              </label>
              <input
                type="range"
                min={0.8}
                max={3.0}
                step={0.05}
                value={ticker.scale || 1}
                onChange={(e) =>
                  onUpdateTicker({scale: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Corner Radius ({featuredConfig.borderRadius}px)
              </label>
              <input
                type="range"
                min={0}
                max={24}
                step={1}
                value={featuredConfig.borderRadius}
                onChange={(e) =>
                  onUpdateFeaturedConfig({borderRadius: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Surface Opacity ({Math.round(featuredConfig.surfaceOpacity * 100)}%)
              </label>
              <input
                type="range"
                min={0.5}
                max={1}
                step={0.02}
                value={featuredConfig.surfaceOpacity}
                onChange={(e) =>
                  onUpdateFeaturedConfig({
                    surfaceOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          {/* Element Toggles */}
          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredConfig.showAvatar}
                onChange={(e) =>
                  onUpdateFeaturedConfig({showAvatar: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Sender Avatar</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredConfig.showPlatform}
                onChange={(e) =>
                  onUpdateFeaturedConfig({showPlatform: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Platform Icon</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredConfig.showTimestamp}
                onChange={(e) =>
                  onUpdateFeaturedConfig({showTimestamp: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Timestamp</span>
            </label>
          </div>
        </section>

        {/* Live Chat Dock Overlay */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                On-Screen Live Chat Dock
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                Configure how incoming Twitch, YouTube, and Kick chat stacks on stream.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onUpdateChatConfig({enabled: !chatConfig.enabled})}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                chatConfig.enabled
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
              }`}
            >
              {chatConfig.enabled ? 'Chat Dock Enabled' : 'Chat Dock Hidden'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                Corner Position
              </label>
              <select
                value={chatConfig.position}
                onChange={(e) =>
                  onUpdateChatConfig({
                    position: e.target.value as ChatDockConfig['position'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Layout Style
              </label>
              <select
                value={chatConfig.layout}
                onChange={(e) =>
                  onUpdateChatConfig({
                    layout: e.target.value as ChatDockConfig['layout'],
                  })
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="cards">Stacked Cards</option>
                <option value="compact">Compact Feed</option>
                <option value="minimal">Minimal Translucent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Auto-Fade Messages
              </label>
              <select
                value={chatConfig.fadeAfterSec}
                onChange={(e) =>
                  onUpdateChatConfig({fadeAfterSec: Number(e.target.value)})
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value={0}>Keep Visible</option>
                <option value={15}>After 15s</option>
                <option value={30}>After 30s</option>
                <option value={45}>After 45s</option>
                <option value={90}>After 90s</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Max Messages ({chatConfig.maxMessages})
              </label>
              <input
                type="range"
                min={2}
                max={12}
                value={chatConfig.maxMessages}
                onChange={(e) =>
                  onUpdateChatConfig({maxMessages: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Dock Width ({chatConfig.width}px)
              </label>
              <input
                type="range"
                min={280}
                max={540}
                step={10}
                value={chatConfig.width}
                onChange={(e) =>
                  onUpdateChatConfig({width: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                Font Size ({chatConfig.fontSize}px)
              </label>
              <input
                type="range"
                min={12}
                max={20}
                value={chatConfig.fontSize}
                onChange={(e) =>
                  onUpdateChatConfig({fontSize: Number(e.target.value)})
                }
                className="w-full accent-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={chatConfig.showAvatars}
                onChange={(e) =>
                  onUpdateChatConfig({showAvatars: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Avatars</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={chatConfig.showPlatform}
                onChange={(e) =>
                  onUpdateChatConfig({showPlatform: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Platform Icons</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={chatConfig.showTimestamps}
                onChange={(e) =>
                  onUpdateChatConfig({showTimestamps: e.target.checked})
                }
                className="rounded accent-blue-600"
              />
              <span>Show Timestamps</span>
            </label>
          </div>
        </section>
      </div>

      {/* RIGHT: STICKY LIVE PROGRAM MONITOR */}
      <div className="lg:col-span-6 lg:sticky lg:top-6 space-y-3">
        <ScaledPreview
          state={state}
          onClearFeatured={onClearFeatured}
          onChangeRatio={onChangeRatio}
        />
        <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
          Preview renders at exact{' '}
          <span className="font-mono text-slate-800 dark:text-slate-300">
            {OUTPUT_RATIOS[featuredConfig.aspectRatio || '16:9'].width}×
            {OUTPUT_RATIOS[featuredConfig.aspectRatio || '16:9'].height}
          </span>{' '}
          output proportions so banners and lower-thirds fit cleanly without clipping.
        </p>
      </div>
    </div>
  );
}
