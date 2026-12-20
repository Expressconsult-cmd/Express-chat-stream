import {Check, Copy, ExternalLink, Link2, Plug, Send, Unplug} from 'lucide-react';
import {useState} from 'react';
import {OUTPUT_RATIOS, type Platform, type RoomState} from '../types/stream';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';

interface SourcesViewProps {
  state: RoomState;
  onSendChat: (payload: {
    platform: Platform;
    authorName: string;
    badges?: string[];
    message: string;
    amountLabel?: string;
  }) => void;
}

export function SourcesView({state, onSendChat}: SourcesViewProps) {
  const [twitchInput, setTwitchInput] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [kickInput, setKickInput] = useState('');
  const [connecting, setConnecting] = useState<string | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Manual Event Tester state
  const [testPlatform, setTestPlatform] = useState<Platform>('twitch');
  const [testAuthor, setTestAuthor] = useState('JordanLive');
  const [testBadge, setTestBadge] = useState('Mod');
  const [testAmount, setTestAmount] = useState('');
  const [testMessage, setTestMessage] = useState(
    'Loving the multi-platform stream! Can you highlight this question on screen?',
  );

  const origin = window.location.origin;
  const activeRatio = state.featuredConfig.aspectRatio || '16:9';
  const ratioSpec = OUTPUT_RATIOS[activeRatio] || OUTPUT_RATIOS['16:9'];
  const ratioDim = `${ratioSpec.width}×${ratioSpec.height}`;

  const overlayUrls = [
    {
      key: 'all',
      label: 'All-in-One Master Overlay',
      description: `Includes Lower-Thirds, Banners, Live Chat Dock, and Ticker sized for ${ratioDim} (${ratioSpec.label}).`,
      url: `${origin}/overlay?room=${encodeURIComponent(state.roomId)}&view=all&ratio=${encodeURIComponent(activeRatio)}`,
    },
    {
      key: 'featured',
      label: 'Featured Lower-Third & Banner Only',
      description: `Dedicated transparent layer for highlighted viewer messages and banners (${ratioDim}).`,
      url: `${origin}/overlay?room=${encodeURIComponent(state.roomId)}&view=featured&ratio=${encodeURIComponent(activeRatio)}`,
    },
    {
      key: 'chat',
      label: 'Live Chat Dock Only',
      description: `Dedicated transparent layer for the scrolling on-screen chat box (${ratioDim}).`,
      url: `${origin}/overlay?room=${encodeURIComponent(state.roomId)}&view=chat&ratio=${encodeURIComponent(activeRatio)}`,
    },
    {
      key: 'ticker',
      label: 'Broadcast Ticker Only',
      description: `Dedicated transparent layer for your top or bottom marquee bar (${ratioDim}).`,
      url: `${origin}/overlay?room=${encodeURIComponent(state.roomId)}&view=ticker&ratio=${encodeURIComponent(activeRatio)}`,
    },
  ];

  const webhookUrl = `${origin}/api/rooms/${encodeURIComponent(state.roomId)}/ingest`;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleConnect = async (platform: 'twitch' | 'youtube' | 'kick', target: string) => {
    const cleaned = target.trim();
    if (!cleaned) return;
    setConnecting(platform);
    setConnectError(null);
    try {
      const res = await fetch(
        `/api/rooms/${encodeURIComponent(state.roomId)}/connect`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({platform, target: cleaned}),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setConnectError(data.error || 'Failed to connect platform');
      } else {
        if (platform === 'twitch') setTwitchInput('');
        if (platform === 'youtube') setYoutubeInput('');
        if (platform === 'kick') setKickInput('');
      }
    } catch {
      setConnectError('Network error while connecting platform');
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnect = async (id: string) => {
    await fetch(`/api/rooms/${encodeURIComponent(state.roomId)}/disconnect`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id}),
    });
  };

  const handleInjectTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testMessage.trim()) return;
    onSendChat({
      platform: testPlatform,
      authorName: testAuthor.trim() || 'Viewer',
      badges: testBadge.trim() ? [testBadge.trim()] : undefined,
      amountLabel: testAmount.trim() || undefined,
      message: testMessage.trim(),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: LIVE PLATFORM CONNECTORS */}
      <div className="lg:col-span-6 space-y-6">
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-5 shadow-sm dark:shadow-none">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
              Live Platform Chat Connectors
            </h2>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
              Stream real live messages directly from Twitch, YouTube Live, or Kick into your unified desk.
            </p>
          </div>

          {connectError && (
            <div className="px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg">
              {connectError}
            </div>
          )}

          {/* Twitch */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
            <div className="flex items-center gap-2">
              <PlatformIcon platform="twitch" className="w-4 h-4" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Twitch Live Chat (IRC WebSocket)
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={twitchInput}
                onChange={(e) => setTwitchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConnect('twitch', twitchInput);
                }}
                placeholder="Channel name (e.g. lofi_girl or twitch)"
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                disabled={!twitchInput.trim() || connecting === 'twitch'}
                onClick={() => handleConnect('twitch', twitchInput)}
                className="px-3.5 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plug className="w-3.5 h-3.5" />
                <span>{connecting === 'twitch' ? 'Connecting...' : 'Connect'}</span>
              </button>
            </div>
          </div>

          {/* YouTube */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
            <div className="flex items-center gap-2">
              <PlatformIcon platform="youtube" className="w-4 h-4" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                YouTube Live Stream Chat
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={youtubeInput}
                onChange={(e) => setYoutubeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConnect('youtube', youtubeInput);
                }}
                placeholder="YouTube Live URL, @handle/live, or Video ID"
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                disabled={!youtubeInput.trim() || connecting === 'youtube'}
                onClick={() => handleConnect('youtube', youtubeInput)}
                className="px-3.5 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plug className="w-3.5 h-3.5" />
                <span>{connecting === 'youtube' ? 'Connecting...' : 'Connect'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Use the public or unlisted stream URL (stream must be live or scheduled with Live Chat enabled).
            </p>
          </div>

          {/* Kick */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
            <div className="flex items-center gap-2">
              <PlatformIcon platform="kick" className="w-4 h-4" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Kick Live Chat
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={kickInput}
                onChange={(e) => setKickInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConnect('kick', kickInput);
                }}
                placeholder="Channel slug or numeric chatroom ID"
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                disabled={!kickInput.trim() || connecting === 'kick'}
                onClick={() => handleConnect('kick', kickInput)}
                className="px-3.5 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plug className="w-3.5 h-3.5" />
                <span>{connecting === 'kick' ? 'Connecting...' : 'Connect'}</span>
              </button>
            </div>
          </div>

          {/* Active Connections List */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Active Stream Connections
            </h3>
            {state.connections.length === 0 ? (
              <p className="text-xs text-slate-500">
                No active platform feeds connected to room{' '}
                <span className="font-mono text-slate-700 dark:text-slate-300">{state.roomId}</span>.
              </p>
            ) : (
              <div className="space-y-2">
                {state.connections.map((conn) => (
                  <div
                    key={conn.id}
                    className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <PlatformIcon
                          platform={conn.platform}
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {PLATFORM_META[conn.platform].label} · {conn.target}
                        </span>
                        <span
                          className={`font-medium ${
                            conn.status === 'connected'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : conn.status === 'error'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          · {conn.status === 'connected' ? 'Live' : conn.status}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          · {conn.messageCount} msgs
                        </span>
                      </div>
                      {conn.statusMessage && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {conn.statusMessage}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDisconnect(conn.id)}
                      className="px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-md flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <Unplug className="w-3 h-3" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Manual Test Injector */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-3 shadow-sm dark:shadow-none">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
              Test Message &amp; SuperChat Injector
            </h2>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
              Send a realistic message from any platform to test your OBS overlay layout before going live.
            </p>
          </div>

          <form onSubmit={handleInjectTest} className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select
                value={testPlatform}
                onChange={(e) => setTestPlatform(e.target.value as Platform)}
                aria-label="Test platform"
                className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="twitch">Twitch</option>
                <option value="youtube">YouTube</option>
                <option value="kick">Kick</option>
                <option value="tiktok">TikTok</option>
                <option value="discord">Discord</option>
                <option value="custom">Studio</option>
              </select>

              <input
                type="text"
                value={testAuthor}
                onChange={(e) => setTestAuthor(e.target.value)}
                placeholder="Sender Name"
                className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />

              <input
                type="text"
                value={testBadge}
                onChange={(e) => setTestBadge(e.target.value)}
                placeholder="Badge (Mod/Sub)"
                className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />

              <input
                type="text"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                placeholder="$10 / 500 Bits"
                className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                placeholder="Test chat message..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Test</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* RIGHT: OBS BROWSER SOURCE URLS & WEBHOOK API */}
      <div className="lg:col-span-6 space-y-6">
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                OBS &amp; Streamlabs Browser Source URLs
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                Add any URL below as a Browser Source at {ratioDim} ({ratioSpec.label}). Backgrounds are transparent automatically.
              </p>
            </div>
            <Link2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-1" />
          </div>

          <div className="space-y-3">
            {overlayUrls.map((item) => (
              <div
                key={item.key}
                className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(item.key, item.url)}
                      className="px-2.5 py-1 text-[11px] font-medium bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 text-slate-800 dark:text-slate-200 hover:text-white rounded transition-colors flex items-center gap-1"
                    >
                      {copiedKey === item.key ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-200 dark:bg-slate-800 rounded transition-colors"
                      title="Open overlay in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{item.description}</p>
                <div className="px-2.5 py-1.5 bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded text-[11px] font-mono text-slate-700 dark:text-slate-300 truncate">
                  {item.url}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Webhook / Bot Integration */}
        <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-3 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white tracking-tight">
                External Webhook Ingestion (TikTok, Discord &amp; Bots)
              </h2>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-0.5">
                Forward messages from TikTok Live bridges, Discord bots, StreamElements, or custom scripts via HTTP POST.
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText('webhook', webhookUrl)}
              className="px-2.5 py-1 text-[11px] font-medium bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 text-slate-800 dark:text-slate-200 hover:text-white rounded transition-colors flex items-center gap-1 shrink-0"
            >
              {copiedKey === 'webhook' ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Endpoint</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-3 bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-lg text-[11px] font-mono text-slate-800 dark:text-slate-300 overflow-x-auto leading-relaxed">
{`curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"platform":"tiktok","authorName":"ViewerName","message":"Hello from TikTok Live!"}'`}
          </pre>
        </section>
      </div>
    </div>
  );
}
