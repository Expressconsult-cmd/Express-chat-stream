import {
  AlertTriangle,
  Ban,
  BellRing,
  Check,
  Copy,
  Edit3,
  Globe,
  LogOut,
  MailCheck,
  Megaphone,
  MessageSquare,
  ShieldAlert,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {AdminDashboardView} from './components/AdminDashboardView';
import {AuthModal} from './components/AuthModal';
import {ChatView} from './components/ChatView';
import {DesignerView} from './components/DesignerView';
import {ErrorBoundary} from './components/ErrorBoundary';
import {GuestChatPage} from './components/GuestChatPage';
import {LandingPage} from './components/LandingPage';
import {LegalModal} from './components/LegalModal';
import {LiveDeskView} from './components/LiveDeskView';
import {OverlayPage} from './components/OverlayPage';
import {SourcesView} from './components/SourcesView';
import {StudioLowerThirdView} from './components/StudioLowerThirdView';
import {ThemeToggleButton} from './components/ThemeToggleButton';
import {AuthProvider, useAuth} from './context/AuthContext';
import {ThemeProvider} from './context/ThemeContext';
import {
  extractPasscodeFromInput,
  extractThreadIdFromInput,
  useDirectChat,
} from './hooks/useDirectChat';
import {useRoomSocket} from './hooks/useRoomSocket';
import {sanitizeRoomSlug} from './lib/defaults';
import type {LegalPageSlug} from './types/platform';

type StudioTab = 'desk' | 'banners' | 'designer' | 'sources' | 'chat' | 'admin';

function DashboardApp({
  onViewLanding,
  onOpenLegal,
  initialJoinTarget,
  initialPasscode,
  onClearInitialJoin,
}: {
  onViewLanding: () => void;
  onOpenLegal: (slug: LegalPageSlug) => void;
  initialJoinTarget: string | null;
  initialPasscode: string | null;
  onClearInitialJoin: () => void;
}) {
  const {
    firebaseUser,
    profile,
    isAdmin,
    studioRoomConfig,
    activeBroadcasts,
    logout,
    updateOwnDisplayName,
    updateOwnStudioConfig,
    dismissBroadcast,
  } = useAuth();

  const urlRoomParam = new URLSearchParams(window.location.search).get('room');
  const initialRoom = sanitizeRoomSlug(
    urlRoomParam ||
      profile?.roomId ||
      studioRoomConfig?.roomId ||
      localStorage.getItem('streamchat_room') ||
      localStorage.getItem('cuestream_room') ||
      'studio-live',
  );

  const [roomId, setRoomId] = useState(initialRoom);
  const [roomDraft, setRoomDraft] = useState(initialRoom);
  const [activeTab, setActiveTab] = useState<StudioTab>(() =>
    initialJoinTarget || initialPasscode ? 'chat' : 'desk',
  );
  const [copiedObs, setCopiedObs] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(
    profile?.displayName || firebaseUser?.displayName || '',
  );

  const isRestricted = profile?.status === 'restricted' && !isAdmin;
  const userRoomInitializedRef = useRef(false);
  const lastAppliedCloudStampRef = useRef<string>('');
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const directChat = useDirectChat({isChatTabActive: activeTab === 'chat'});

  // Auto-switch to Chat tab whenever a chat join link or passcode is present
  useEffect(() => {
    if (initialJoinTarget || initialPasscode) {
      setActiveTab('chat');
    }
  }, [initialJoinTarget, initialPasscode]);

  // Reflect unread chat count in browser tab title
  useEffect(() => {
    const baseTitle = 'StreamChat — Multi-Platform Live Chat & Broadcast Overlay Studio';
    document.title =
      directChat.totalUnread > 0
        ? `(${directChat.totalUnread}) New Chat · StreamChat`
        : baseTitle;
    return () => {
      document.title = baseTitle;
    };
  }, [directChat.totalUnread]);

  const {
    state,
    socketStatus,
    castFeatured,
    clearFeatured,
    enqueueItem,
    removeQueueItem,
    nextQueueItem,
    updateFeaturedConfig,
    updateChatConfig,
    saveBanner,
    deleteBanner,
    updateTicker,
    updateModularLowerThird,
    enqueueVoiceNote,
    removeVoiceQueueItem,
    updateVoiceQueueCaption,
    startVoiceOnAir,
    stopVoiceOnAir,
    updateVoiceOnAirCaption,
    sendChatMessage,
    deleteChatMessage,
    clearChat,
  } = useRoomSocket(roomId, 'dashboard');

  useEffect(() => {
    setNameDraft(profile?.displayName || firebaseUser?.displayName || '');
  }, [profile?.displayName, firebaseUser?.displayName]);

  // Sync user's assigned roomId once loaded (unless ?room= query explicitly overrides)
  useEffect(() => {
    if (!urlRoomParam && profile?.roomId && !userRoomInitializedRef.current) {
      userRoomInitializedRef.current = true;
      setRoomId(profile.roomId);
      setRoomDraft(profile.roomId);
    }
  }, [urlRoomParam, profile?.roomId]);

  // Apply cloud studioRoomConfig updates (including admin overrides)
  useEffect(() => {
    if (!studioRoomConfig || !state) return;
    const stamp = JSON.stringify({
      r: studioRoomConfig.roomId,
      a: studioRoomConfig.aspectRatio,
      t: studioRoomConfig.theme,
      l: studioRoomConfig.lowerThirdScale,
      b: studioRoomConfig.bannerScale,
      ts: studioRoomConfig.tickerScale,
      te: studioRoomConfig.tickerEnabled,
      cd: studioRoomConfig.chatDockEnabled,
    });
    if (lastAppliedCloudStampRef.current === stamp) return;
    lastAppliedCloudStampRef.current = stamp;

    if (!urlRoomParam && studioRoomConfig.roomId && studioRoomConfig.roomId !== roomId) {
      setRoomId(studioRoomConfig.roomId);
      setRoomDraft(studioRoomConfig.roomId);
    }
    if (
      state.featuredConfig.aspectRatio !== studioRoomConfig.aspectRatio ||
      state.featuredConfig.theme !== studioRoomConfig.theme ||
      state.featuredConfig.scale !== studioRoomConfig.lowerThirdScale ||
      state.featuredConfig.bannerScale !== studioRoomConfig.bannerScale
    ) {
      updateFeaturedConfig({
        aspectRatio: studioRoomConfig.aspectRatio,
        theme: studioRoomConfig.theme,
        scale: studioRoomConfig.lowerThirdScale,
        bannerScale: studioRoomConfig.bannerScale,
      });
    }
    if (
      state.ticker.scale !== studioRoomConfig.tickerScale ||
      state.ticker.enabled !== studioRoomConfig.tickerEnabled
    ) {
      updateTicker({
        scale: studioRoomConfig.tickerScale,
        enabled: studioRoomConfig.tickerEnabled,
      });
    }
    if (state.chatConfig.enabled !== studioRoomConfig.chatDockEnabled) {
      updateChatConfig({enabled: studioRoomConfig.chatDockEnabled});
    }
  }, [
    studioRoomConfig,
    state,
    urlRoomParam,
    roomId,
    updateFeaturedConfig,
    updateTicker,
    updateChatConfig,
  ]);

  // Debounced persist of user studio config changes to Firestore
  useEffect(() => {
    if (!state || isRestricted || profile?.status !== 'active') return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      const nextStamp = JSON.stringify({
        r: roomId,
        a: state.featuredConfig.aspectRatio,
        t: state.featuredConfig.theme,
        l: state.featuredConfig.scale,
        b: state.featuredConfig.bannerScale,
        ts: state.ticker.scale,
        te: state.ticker.enabled,
        cd: state.chatConfig.enabled,
      });
      if (nextStamp === lastAppliedCloudStampRef.current) return;
      lastAppliedCloudStampRef.current = nextStamp;
      void updateOwnStudioConfig({
        roomId,
        aspectRatio: state.featuredConfig.aspectRatio,
        theme: state.featuredConfig.theme,
        lowerThirdScale: state.featuredConfig.scale,
        bannerScale: state.featuredConfig.bannerScale,
        tickerScale: state.ticker.scale,
        tickerEnabled: state.ticker.enabled,
        chatDockEnabled: state.chatConfig.enabled,
      });
    }, 1200);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [
    roomId,
    state?.featuredConfig.aspectRatio,
    state?.featuredConfig.theme,
    state?.featuredConfig.scale,
    state?.featuredConfig.bannerScale,
    state?.ticker.scale,
    state?.ticker.enabled,
    state?.chatConfig.enabled,
    isRestricted,
    profile?.status,
    updateOwnStudioConfig,
  ]);

  useEffect(() => {
    localStorage.setItem('streamchat_room', roomId);
  }, [roomId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearFeatured();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearFeatured]);

  const handleRoomSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeRoomSlug(roomDraft, '');
    if (cleaned) {
      setRoomId(cleaned);
      setRoomDraft(cleaned);
    }
  };

  const handleCopyMasterObs = async () => {
    const ratio = state?.featuredConfig.aspectRatio || '16:9';
    const url = `${window.location.origin}/overlay?room=${encodeURIComponent(roomId)}&view=all&ratio=${encodeURIComponent(ratio)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedObs(true);
      setTimeout(() => setCopiedObs(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) return;
    await updateOwnDisplayName(nameDraft.trim());
    setEditingName(false);
  };

  const displayName =
    profile?.displayName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Creator';

  const navItems: Array<{id: StudioTab; label: string}> = [
    {id: 'desk', label: 'Live Desk'},
    {id: 'banners', label: 'Lower Thirds & Ticker'},
    {id: 'designer', label: 'Overlay Designer'},
    {id: 'sources', label: 'Sources & Setup'},
    ...(isAdmin ? [{id: 'admin' as const, label: 'Admin Console'}] : []),
  ];

  const liveConnectionsCount =
    state?.connections.filter((c) => c.status === 'connected').length || 0;

  // Guard mutation callbacks when account is restricted
  const guardedCast = isRestricted ? () => undefined : castFeatured;
  const guardedUpdateFeatured = isRestricted
    ? () => undefined
    : updateFeaturedConfig;
  const guardedUpdateChat = isRestricted ? () => undefined : updateChatConfig;
  const guardedSaveBanner = isRestricted ? () => undefined : saveBanner;
  const guardedDeleteBanner = isRestricted ? () => undefined : deleteBanner;
  const guardedUpdateTicker = isRestricted ? () => undefined : updateTicker;
  const guardedUpdateModularL3 = isRestricted
    ? () => undefined
    : updateModularLowerThird;
  const guardedEnqueueVoice = isRestricted ? () => undefined : enqueueVoiceNote;
  const guardedRemoveVoice = isRestricted
    ? () => undefined
    : removeVoiceQueueItem;
  const guardedUpdateVoiceCap = isRestricted
    ? () => undefined
    : updateVoiceQueueCaption;
  const guardedStartVoiceOnAir = isRestricted
    ? () => undefined
    : startVoiceOnAir;
  const guardedStopVoiceOnAir = isRestricted
    ? () => undefined
    : stopVoiceOnAir;
  const guardedUpdateOnAirCap = isRestricted
    ? () => undefined
    : updateVoiceOnAirCaption;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* TOP BAR CONTRACT: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1420]">
        <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Lockup */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('desk');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/STREAMCHATLOGO_32b03311.jpg"
              alt="StreamChat"
              referrerPolicy="no-referrer"
              className="h-9 w-auto rounded-md object-contain shrink-0 border border-slate-300 dark:border-slate-700/70"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              StreamChat
            </span>
          </a>

          {/* Zone 2: Single-line navigation links */}
          <nav className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-bold transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  activeTab === item.id
                    ? 'text-slate-950 dark:text-white border-blue-600 dark:border-blue-400'
                    : 'text-slate-700 dark:text-slate-300 border-transparent hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: CHAT Button + Theme Toggle + Copy OBS URL */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              aria-label={
                directChat.totalUnread > 0
                  ? `Open Chat (${directChat.totalUnread} unread messages)`
                  : 'Open Direct & Group Chat'
              }
              className={`px-3.5 py-2 text-xs font-bold tracking-wide rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'chat'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : directChat.totalUnread > 0
                    ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-blue-200 dark:border-blue-700'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-100 dark:border-slate-700'
              }`}
            >
              {directChat.totalUnread > 0 ? (
                <BellRing className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 animate-bounce" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5" />
              )}
              <span>CHAT</span>
              {directChat.totalUnread > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 min-w-[18px] text-center text-[10px] font-mono font-bold tabular-nums rounded-full bg-rose-600 text-white leading-none">
                  {directChat.totalUnread > 99 ? '99+' : directChat.totalUnread}
                </span>
              )}
            </button>
            <ThemeToggleButton />
            <button
              type="button"
              onClick={handleCopyMasterObs}
              className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
            >
              {copiedObs ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>OBS URL Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy OBS URL</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Welcome & Workspace Toolbar */}
      <div className="border-b border-slate-300 dark:border-slate-800 bg-slate-100/90 dark:bg-[#0D131F]">
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-700 dark:text-slate-200 font-semibold">
            {editingName ? (
              <form
                onSubmit={handleSaveName}
                className="flex items-center gap-1.5"
              >
                <span className="text-slate-800 dark:text-slate-200 font-bold">
                  Welcome,
                </span>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={80}
                  className="px-2 py-0.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 w-36"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 bg-blue-600 text-white rounded text-[11px] font-bold"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  className="px-1.5 py-0.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-extrabold text-slate-950 dark:text-white">
                  Welcome, {displayName}
                </span>
                {isAdmin && (
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    · Admin
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  title="Edit display name"
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <span aria-hidden="true">·</span>

            <span className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-bold">
              <span
                className={`w-2 h-2 rounded-full ${
                  socketStatus === 'connected'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span>
                {socketStatus === 'connected'
                  ? 'WebSocket Synced'
                  : 'Reconnecting...'}
              </span>
            </span>

            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
              {liveConnectionsCount}{' '}
              {liveConnectionsCount === 1 ? 'platform live' : 'platforms live'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
              {state?.messages.length || 0} messages
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <form
              onSubmit={handleRoomSwitch}
              className="flex items-center gap-2"
            >
              <label htmlFor="room-input" className="font-bold text-slate-800 dark:text-slate-200">
                Studio Room
              </label>
              <input
                id="room-input"
                type="text"
                value={roomDraft}
                onChange={(e) => setRoomDraft(e.target.value)}
                className="px-2.5 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 w-36"
              />
              {roomDraft !== roomId && (
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs font-bold bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-md transition-colors"
                >
                  Switch
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={onViewLanding}
              className="px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Landing Page</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Privacy &amp; Terms
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Admin In-App Broadcast Messages + Account Restriction Banner */}
      {(activeBroadcasts.length > 0 || isRestricted) && (
        <div className="max-w-[1440px] w-full mx-auto px-6 pt-4 space-y-2.5">
          {isRestricted && (
            <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">
                  Account Restricted — Read-Only Studio Mode
                </div>
                <p className="text-amber-800 dark:text-amber-200/85 mt-0.5">
                  {profile?.statusReason ||
                    'An administrator has temporarily restricted overlay customization and casting on this account.'}
                </p>
              </div>
            </div>
          )}

          {activeBroadcasts.map((notice) => (
            <div
              key={notice.id}
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-4 text-xs ${
                notice.severity === 'urgent'
                  ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/45 text-rose-900 dark:text-rose-100'
                  : notice.severity === 'warning'
                    ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
                    : 'border-blue-300 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {notice.severity === 'urgent' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0 mt-0.5" />
                ) : (
                  <Megaphone className="w-4 h-4 text-blue-600 dark:text-blue-300 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold">
                    {notice.title}
                    <span className="font-normal opacity-75">
                      {' '}
                      · From {notice.senderName}
                    </span>
                  </div>
                  <p className="opacity-90 mt-0.5 leading-relaxed">
                    {notice.body}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void dismissBroadcast(notice.id)}
                aria-label="Dismiss announcement"
                className="p-1 opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {activeTab === 'chat' ? (
          <ChatView
            chat={directChat}
            initialJoinTarget={initialJoinTarget}
            initialPasscode={initialPasscode}
            onClearInitialJoin={onClearInitialJoin}
            onQueueVoiceNoteForAir={
              isRestricted ? undefined : guardedEnqueueVoice
            }
          />
        ) : activeTab === 'admin' && isAdmin ? (
          <AdminDashboardView />
        ) : !state ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 h-[520px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl animate-pulse" />
            <div className="lg:col-span-5 h-[360px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'desk' && (
              <LiveDeskView
                state={state}
                onCastFeatured={guardedCast}
                onClearFeatured={clearFeatured}
                onEnqueue={isRestricted ? () => undefined : enqueueItem}
                onRemoveQueue={removeQueueItem}
                onNextQueue={isRestricted ? () => undefined : nextQueueItem}
                onSendChat={sendChatMessage}
                onDeleteChat={deleteChatMessage}
                onClearChat={clearChat}
                onUpdateAutoHide={(sec) =>
                  guardedUpdateFeatured({autoHideSec: sec})
                }
                onChangeRatio={(aspectRatio) =>
                  guardedUpdateFeatured({aspectRatio})
                }
                onGoToSources={() => setActiveTab('sources')}
              />
            )}

            {activeTab === 'banners' && (
              <StudioLowerThirdView
                state={state}
                roomId={roomId}
                senderDisplayName={displayName}
                senderAvatar={profile?.photoURL || firebaseUser?.photoURL || undefined}
                onUpdateModularLowerThird={guardedUpdateModularL3}
                onUpdateTicker={guardedUpdateTicker}
                onEnqueueVoiceNote={guardedEnqueueVoice}
                onRemoveVoiceQueueItem={guardedRemoveVoice}
                onUpdateVoiceQueueCaption={guardedUpdateVoiceCap}
                onStartVoiceOnAir={guardedStartVoiceOnAir}
                onStopVoiceOnAir={guardedStopVoiceOnAir}
                onUpdateVoiceOnAirCaption={guardedUpdateOnAirCap}
                onUploadAudioClip={(blob, fileName, mimeType) =>
                  directChat.uploadChatMedia(blob, fileName, mimeType)
                }
                onCastFeatured={guardedCast}
                onClearFeatured={clearFeatured}
                onSaveBanner={guardedSaveBanner}
                onDeleteBanner={guardedDeleteBanner}
                onChangeRatio={(aspectRatio) =>
                  guardedUpdateFeatured({aspectRatio})
                }
              />
            )}

            {activeTab === 'designer' && (
              <DesignerView
                state={state}
                onUpdateFeaturedConfig={guardedUpdateFeatured}
                onUpdateChatConfig={guardedUpdateChat}
                onUpdateTicker={guardedUpdateTicker}
                onCastFeatured={guardedCast}
                onClearFeatured={clearFeatured}
                onChangeRatio={(aspectRatio) =>
                  guardedUpdateFeatured({aspectRatio})
                }
              />
            )}

            {activeTab === 'sources' && (
              <SourcesView state={state} onSendChat={sendChatMessage} />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function StreamChatRoot() {
  const {
    authReady,
    firebaseUser,
    profile,
    profileLoading,
    isAdmin,
    needsVerification,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
  } = useAuth();

  const [viewSurface, setViewSurface] = useState<'auto' | 'landing'>('auto');
  const [initialJoinTarget, setInitialJoinTarget] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const rawJoin = params.get('join') || params.get('thread') || '';
    const cleaned = extractThreadIdFromInput(rawJoin);
    return cleaned || null;
  });
  const [initialPasscode, setInitialPasscode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const rawCode = params.get('passcode') || params.get('chatCode') || '';
    const cleaned = extractPasscodeFromInput(rawCode);
    return cleaned.length >= 4 ? cleaned : null;
  });
  const [guestJoinActive, setGuestJoinActive] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(
      params.get('join') ||
        params.get('thread') ||
        params.get('passcode') ||
        params.get('chatCode'),
    );
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>(
    'signin',
  );
  const [legalSlug, setLegalSlug] = useState<LegalPageSlug | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const clearInitialJoinParams = () => {
    setInitialJoinTarget(null);
    setInitialPasscode(null);
    const url = new URL(window.location.href);
    let changed = false;
    for (const k of ['join', 'thread', 'passcode', 'chatCode']) {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        changed = true;
      }
    }
    if (changed) {
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  };

  const openAuth = (mode: 'signin' | 'signup') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-center p-6">
        <div className="w-full max-w-md h-48 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl animate-pulse" />
      </div>
    );
  }

  // Email verification gate for unverified email/password signups
  if (needsVerification && firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-6 space-y-4 shadow-lg dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400">
              <MailCheck className="w-5 h-5" />
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Verify your email to enter StreamChat
              </h1>
            </div>
            <ThemeToggleButton />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            We sent a verification link to{' '}
            <span className="font-mono text-slate-900 dark:text-white">
              {firebaseUser.email}
            </span>
            . Click the link in your inbox, then press Continue below.
          </p>
          {verifyMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-300">
              {verifyMsg}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={async () => {
                await refreshAuthUser();
                setVerifyMsg(
                  'Checked verification status. If you already clicked the email link, wait a second and try again.',
                );
              }}
              className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
            >
              I&apos;ve Verified — Continue
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                setVerifyMsg('Verification email resent.');
              }}
              className="px-3.5 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg transition-colors"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white ml-auto"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Guest Passcode Chat route (no sign-in required for shared chat links)
  if (!firebaseUser && guestJoinActive) {
    return (
      <>
        <GuestChatPage
          initialJoinTarget={initialJoinTarget}
          initialPasscode={initialPasscode}
          onExitToLanding={() => {
            setGuestJoinActive(false);
            clearInitialJoinParams();
          }}
          onOpenSignIn={() => openAuth('signin')}
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
          onOpenLegal={(slug) => setLegalSlug(slug)}
        />
        <LegalModal
          activeSlug={legalSlug}
          onSelectSlug={(slug) => setLegalSlug(slug)}
          onClose={() => setLegalSlug(null)}
        />
      </>
    );
  }

  // Show landing page for visitors or when signed-in user chooses "Landing Page"
  if (!firebaseUser || viewSurface === 'landing') {
    return (
      <>
        <LandingPage
          onOpenAuth={openAuth}
          onOpenLegal={(slug) => setLegalSlug(slug)}
          onEnterStudio={
            firebaseUser ? () => setViewSurface('auto') : undefined
          }
          onOpenGuestChat={
            !firebaseUser ? () => setGuestJoinActive(true) : undefined
          }
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authInitialMode}
          onClose={() => setAuthModalOpen(false)}
          onOpenLegal={(slug) => setLegalSlug(slug)}
        />
        <LegalModal
          activeSlug={legalSlug}
          onSelectSlug={(slug) => setLegalSlug(slug)}
          onClose={() => setLegalSlug(null)}
        />
      </>
    );
  }

  if (profileLoading && !profile) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-center p-6">
        <div className="w-full max-w-2xl h-64 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl animate-pulse" />
      </div>
    );
  }

  // Blocked account gate
  if (profile?.status === 'blocked' && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-[#111827] rounded-xl p-6 space-y-4 shadow-lg dark:shadow-none">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <Ban className="w-5 h-5" />
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Account Access Suspended
              </h1>
            </div>
            <ThemeToggleButton />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {profile.statusReason ||
              'Your StreamChat account has been blocked by an administrator.'}
          </p>
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setLegalSlug('terms')}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline"
            >
              View Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
        <LegalModal
          activeSlug={legalSlug}
          onSelectSlug={(slug) => setLegalSlug(slug)}
          onClose={() => setLegalSlug(null)}
        />
      </div>
    );
  }

  return (
    <>
      <DashboardApp
        onViewLanding={() => setViewSurface('landing')}
        onOpenLegal={(slug) => setLegalSlug(slug)}
        initialJoinTarget={initialJoinTarget}
        initialPasscode={initialPasscode}
        onClearInitialJoin={clearInitialJoinParams}
      />
      <LegalModal
        activeSlug={legalSlug}
        onSelectSlug={(slug) => setLegalSlug(slug)}
        onClose={() => setLegalSlug(null)}
      />
    </>
  );
}

export default function App() {
  const isOverlayRoute = window.location.pathname.startsWith('/overlay');
  if (isOverlayRoute) {
    return <OverlayPage />;
  }

  return (
    <ThemeProvider>
      <ErrorBoundary>
        <AuthProvider>
          <StreamChatRoot />
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
