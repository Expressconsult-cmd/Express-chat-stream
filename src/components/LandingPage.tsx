import {
  ArrowRight,
  AudioWaveform,
  CheckCircle2,
  Layers,
  MessageSquare,
  MonitorPlay,
  ShieldCheck,
  Sliders,
  Sparkles,
  Type,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {DESIGN_VARIANTS} from '../lib/lowerThirdPresets';
import type {LegalPageSlug} from '../types/platform';
import type {
  LowerThirdDesignVariant,
  ModularLowerThirdState,
  Platform,
} from '../types/stream';
import {MessageContent} from './MessageContent';
import {ModularLowerThirdContent} from './ModularLowerThirdCard';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';
import {ThemeToggleButton} from './ThemeToggleButton';

interface LandingPageProps {
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onOpenLegal: (slug: LegalPageSlug) => void;
  onEnterStudio?: () => void;
  onOpenGuestChat?: () => void;
}

interface DemoChatItem {
  id: string;
  platform: Platform;
  authorName: string;
  subtitle: string;
  message: string;
  accentColor: string;
}

const DEMO_COMMENTS: DemoChatItem[] = [
  {
    id: 'demo-1',
    platform: 'twitch',
    authorName: 'JordanPlays',
    subtitle: 'Twitch · Subscriber',
    message: 'That lower-third transition looked super clean! 🔥🙌',
    accentColor: '#9146FF',
  },
  {
    id: 'demo-2',
    platform: 'youtube',
    authorName: 'Maya Chen',
    subtitle: 'YouTube · Super Chat $10',
    message: 'Greeting from London! Can you show the 9:16 vertical mode next? 😂🚀',
    accentColor: '#FF0000',
  },
  {
    id: 'demo-3',
    platform: 'kick',
    authorName: 'KieranStudio',
    subtitle: 'Kick · Verified',
    message: 'Zero lag syncing Twitch and YouTube into OBS at the same time ✨',
    accentColor: '#53FC18',
  },
];

function useScrollReveal() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {threshold: 0.12},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return {ref, visible};
}

const DEMO_STYLE_PRESETS: Array<{
  id: LowerThirdDesignVariant;
  label: string;
  title: string;
  role: string;
  topic: string;
}> = [
  {
    id: 'obsidian-gold-plate',
    label: 'Obsidian Gold',
    title: 'REV. DR. DAVID OKONKWO',
    role: 'SENIOR PASTOR',
    topic: 'THEME: WALKING IN DIVINE PURPOSE & RESTORATION',
  },
  {
    id: 'amber-circle-split',
    label: 'Amber Split',
    title: 'PASTOR SARAH JENKINS',
    role: 'KEYNOTE SPEAKER',
    topic: 'LEADERSHIP SUMMIT • LIVE BROADCAST STUDIO',
  },
  {
    id: 'violet-kinetic-bars',
    label: 'Violet Kinetic',
    title: 'ELDER MARCUS CARTER',
    role: 'WORSHIP HOST',
    topic: 'EVENING WORSHIP & PRAISE ENCOUNTER',
  },
  {
    id: 'live-news-strap',
    label: 'Live News',
    title: 'GLOBAL BROADCAST DESK',
    role: 'LIVE STUDIO',
    topic: 'MULTI-PLATFORM STREAM • Q&A OPEN NOW',
  },
];

export function LandingPage({
  onOpenAuth,
  onOpenLegal,
  onEnterStudio,
  onOpenGuestChat,
}: LandingPageProps) {
  const {landingConfig, firebaseUser, accountDeletedNotice} = useAuth();
  const [demoMode, setDemoMode] = useState<'lower-third' | 'banner' | 'ticker'>('lower-third');
  const [demoRatio, setDemoRatio] = useState<'16:9' | '9:16'>('16:9');
  const [demoVariantIdx, setDemoVariantIdx] = useState(0);
  const [demoAnimated, setDemoAnimated] = useState(true);
  const [activeCommentIdx, setActiveCommentIdx] = useState(0);
  const [studioImgFailed, setStudioImgFailed] = useState(false);
  const [suiteImgFailed, setSuiteImgFailed] = useState(false);

  const featuresReveal = useScrollReveal();
  const workflowReveal = useScrollReveal();
  const securityReveal = useScrollReveal();

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveCommentIdx((prev) => (prev + 1) % DEMO_COMMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const activeDemo = DEMO_COMMENTS[activeCommentIdx];
  const activeStylePreset = DEMO_STYLE_PRESETS[demoVariantIdx];
  const activeVariantMeta = DESIGN_VARIANTS[activeStylePreset.id];
  const heroModularConfig: ModularLowerThirdState = {
    visible: true,
    modeLayout: 'preacher',
    designVariant: activeStylePreset.id,
    paletteId: 'hero-demo',
    primaryColor: activeVariantMeta.defaultPrimary,
    accentColor: activeVariantMeta.defaultAccent,
    textColor: activeVariantMeta.defaultText,
    fontPairing: activeVariantMeta.defaultFont,
    logoShape: activeVariantMeta.defaultLogoShape,
    emblemIcon: activeVariantMeta.defaultEmblem,
    logoDataUrl: '',
    logoSourceMode: 'auto',
    logoTransparentBg: false,
    showLogo: true,
    showBadge: true,
    showSecondary: true,
    showSubtitle: false,
    showOrgTag: false,
    cornerStyle: activeVariantMeta.defaultCornerStyle,
    cardOpacity: 0.96,
    primaryTitle: activeStylePreset.title,
    roleBadge: activeStylePreset.role,
    secondaryBar: activeStylePreset.topic,
    subtitle: '',
    organizationName: 'StreamChat Live',
    placement: 'bottom-left',
    transition: 'slide-left',
    animatedEffect: demoAnimated,
    autoHideSec: 0,
    shownAt: 0,
    customScale: 1,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* TOP BAR CONTRACT: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0E1420]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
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

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-blue-500"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-blue-500"
            >
              Workflow
            </a>
            <a
              href="#security"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-blue-500"
            >
              Security
            </a>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-blue-500"
            >
              Privacy &amp; Terms
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            {firebaseUser && onEnterStudio ? (
              <button
                type="button"
                onClick={onEnterStudio}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Optional Admin-Controlled Notice Strip */}
      {landingConfig.announcementBarEnabled &&
        landingConfig.announcementBarText.trim() && (
          <div className="border-b border-blue-200 dark:border-blue-500/20 bg-blue-50 dark:bg-blue-950/35 px-6 py-2 text-center text-xs text-blue-900 dark:text-blue-100">
            {landingConfig.announcementBarText}
          </div>
        )}

      {accountDeletedNotice && (
        <div className="border-b border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/50 px-6 py-2.5 text-center text-xs text-rose-800 dark:text-rose-200">
          {accountDeletedNotice}
        </div>
      )}

      {/* HERO SECTION */}
      <section id="top" className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/70">
        <div className="max-w-[1440px] mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 animate-page-rise">
            <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
              {landingConfig.heroEyebrow}
            </p>

            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{
                fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                textWrap: 'balance',
              }}
            >
              {landingConfig.heroTitle}
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {landingConfig.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {firebaseUser && onEnterStudio ? (
                <button
                  type="button"
                  onClick={onEnterStudio}
                  className="px-6 py-3 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Go to Studio Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="px-6 py-3 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>{landingConfig.primaryCtaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signin')}
                    className="px-5 py-3 text-sm font-semibold bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {landingConfig.secondaryCtaLabel}
                  </button>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Twitch</span>
              <span aria-hidden="true">·</span>
              <span>YouTube Live</span>
              <span aria-hidden="true">·</span>
              <span>Kick</span>
              <span aria-hidden="true">·</span>
              <span>TikTok</span>
              <span aria-hidden="true">·</span>
              <span>Discord</span>
              <span aria-hidden="true">·</span>
              <span>OBS Studio</span>
            </div>
          </div>

          {/* Interactive Live Broadcast Stage Preview */}
          <div className="lg:col-span-6 flex flex-col justify-center animate-page-rise-delay">
            <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden shadow-xl dark:shadow-2xl animate-stage-float">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-[#0E1420]">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
                  <span>Interactive Broadcast Preview</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-md p-0.5">
                    {(['lower-third', 'banner', 'ticker'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDemoMode(m)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                          demoMode === m
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {m === 'lower-third'
                          ? 'Lower-Third'
                          : m === 'banner'
                            ? 'Banner'
                            : 'Ticker'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center bg-white dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-md p-0.5">
                    {(['16:9', '9:16'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setDemoRatio(r)}
                        className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap ${
                          demoRatio === r
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Simulated Broadcast Canvas */}
              <div className="p-5 bg-[#070A11] flex flex-col items-center justify-center">
                <div
                  className={`relative checkerboard-bg border border-slate-800 rounded-lg overflow-hidden transition-all duration-300 flex items-center justify-center ${
                    demoRatio === '9:16'
                      ? 'w-[240px] h-[360px]'
                      : 'w-full h-[270px] sm:h-[300px]'
                  }`}
                >
                  {/* Simulated Live Chat Dock */}
                  <div className="absolute top-3 right-3 w-52 space-y-1.5 hidden sm:block">
                    {DEMO_COMMENTS.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveCommentIdx(idx)}
                        className={`w-full text-left px-2.5 py-2 rounded-md border backdrop-blur-md transition-all ${
                          idx === activeCommentIdx
                            ? 'bg-slate-900/95 border-blue-500/70'
                            : 'bg-slate-950/80 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <PlatformIcon
                            platform={item.platform}
                            className="w-3 h-3 shrink-0"
                          />
                          <span
                            className="font-semibold truncate"
                            style={{color: PLATFORM_META[item.platform].color}}
                          >
                            {item.authorName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-200 truncate mt-0.5">
                          <MessageContent text={item.message} />
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Active Cast Overlay */}
                  {demoMode === 'lower-third' && (
                    <div
                      key={`${activeStylePreset.id}-${demoAnimated ? 'anim' : 'static'}`}
                      className="absolute bottom-3 left-3 right-3 pointer-events-none select-none overflow-hidden"
                    >
                      <div
                        style={{
                          transform:
                            demoRatio === '9:16' ? 'scale(0.42)' : 'scale(0.66)',
                          transformOrigin: 'bottom left',
                          width: demoRatio === '9:16' ? '230%' : '148%',
                        }}
                      >
                        <ModularLowerThirdContent
                          config={heroModularConfig}
                          scale={1}
                          animate={demoAnimated}
                        />
                      </div>
                    </div>
                  )}

                  {demoMode === 'banner' && (
                    <div
                      key={`${activeDemo.id}-banner`}
                      className="animate-overlay-wipe absolute bottom-4 left-4 right-4 bg-[#0F172A]/95 border border-white/15 rounded-lg overflow-hidden shadow-2xl flex flex-col sm:flex-row items-stretch"
                    >
                      <div
                        className="px-4 py-2.5 flex items-center gap-2 shrink-0 text-white"
                        style={{backgroundColor: activeDemo.accentColor}}
                      >
                        <PlatformIcon
                          platform={activeDemo.platform}
                          className="w-4 h-4 shrink-0"
                        />
                        <div className="text-xs font-bold whitespace-nowrap">
                          {activeDemo.authorName}
                        </div>
                      </div>
                      <div className="px-4 py-2.5 text-xs sm:text-sm text-slate-100 flex items-center">
                        <MessageContent text={activeDemo.message} />
                      </div>
                    </div>
                  )}

                  {demoMode === 'ticker' && (
                    <div className="absolute bottom-0 left-0 right-0 h-10 bg-[#090D16]/95 border-t border-white/15 flex items-center overflow-hidden">
                      <div className="h-full px-3 bg-blue-600 text-white text-[11px] font-bold uppercase tracking-wide flex items-center shrink-0">
                        Live Feed
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div
                          className="animate-ticker-scroll text-xs text-slate-100 whitespace-nowrap"
                          style={{'--ticker-duration': '18s'} as React.CSSProperties}
                        >
                          {[...DEMO_COMMENTS, ...DEMO_COMMENTS].map((c, idx) => (
                            <span key={idx} className="inline-flex items-center gap-3 px-4">
                              <span>
                                {c.authorName}: <MessageContent text={c.message} />
                              </span>
                              <span className="text-slate-500">·</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Lower-Third Style & Animation Controls OR Comment Selector Bar */}
                {demoMode === 'lower-third' ? (
                  <div className="w-full mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {DEMO_STYLE_PRESETS.map((preset, idx) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setDemoVariantIdx(idx)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                            idx === demoVariantIdx
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-bold text-white cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={demoAnimated}
                        onChange={(e) => setDemoAnimated(e.target.checked)}
                        className="w-3.5 h-3.5 accent-blue-500 rounded"
                      />
                      <span>Animated Effect</span>
                    </label>
                  </div>
                ) : (
                  <div className="w-full mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>Click any chat card above to cast it onto the stage preview</span>
                    <div className="flex items-center gap-1.5">
                      {DEMO_COMMENTS.map((c, idx) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setActiveCommentIdx(idx)}
                          className={`px-2 py-1 rounded text-[11px] font-bold transition-colors ${
                            idx === activeCommentIdx
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {c.authorName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES */}
      <section
        id="features"
        ref={featuresReveal.ref}
        className={`max-w-[1440px] mx-auto px-6 py-16 lg:py-20 reveal-section ${
          featuresReveal.visible ? 'reveal-visible' : ''
        }`}
      >
        <div className="max-w-2xl space-y-3 mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {landingConfig.capabilitiesHeading}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {landingConfig.capabilitiesSubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {landingConfig.capabilities.map((cap, idx) => (
            <div
              key={cap.id}
              className={`border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-6 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5 shadow-sm dark:shadow-none ${
                idx === 0 ? 'md:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
                    {cap.title}
                  </h3>
                  <span className="text-xs font-mono font-bold tabular-nums text-blue-600 dark:text-blue-400 shrink-0">
                    {cap.metric}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                  {cap.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Studio Effects, Lower-Thirds, Voice On Air & Chat Showcase */}
        <div className="mt-12 pt-10 border-t border-slate-200 dark:border-slate-800/80 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Latest Broadcast Studio Releases
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              Animated lower-third graphics, live voice waveforms, tickers, and passcode chat
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h4 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                18+ Templates &amp; Effects
              </h4>
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                Switch between Obsidian Gold Plate, Skewed Amber Split, Violet Kinetic Bars, Orbital Ring Fold, and Live News Straps. Toggle animated light-sweep sheen, slide, wipe, and fade transitions in one tick.
              </p>
            </div>

            <div className="border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <AudioWaveform className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h4 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                Voice Notes Play On Air
              </h4>
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                Preview incoming chat or studio voice notes in a private Ready-to-Air queue, attach dictated or typed live captions, and push an animated real-time Web Audio waveform straight to stream.
              </p>
            </div>

            <div className="border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <Type className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h4 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                Scrolling Ticker &amp; Alerts
              </h4>
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                Broadcast smooth multi-item marquees along the top or bottom edge with live speed presets, reverse scroll direction, custom tag colors, and high-contrast flashing Priority Alert overrides.
              </p>
            </div>

            <div className="border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-2.5 shadow-sm dark:shadow-none">
              <MessageSquare className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h4 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                Passcode Direct &amp; Group Chat
              </h4>
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                Connect guests and production teams privately with emojis, stickers, files, and voice notes—or share an invite link with a passcode so anyone can join immediately without signing in.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* WORKFLOW & STUDIO SHOWCASE */}
      <section
        id="workflow"
        ref={workflowReveal.ref}
        className={`border-y border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#0E1420]/70 reveal-section ${
          workflowReveal.visible ? 'reveal-visible' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 py-16 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {landingConfig.workflowHeading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {landingConfig.workflowSubheading}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden flex flex-col shadow-sm dark:shadow-none">
              <div className="relative h-64 sm:h-80 bg-slate-900 overflow-hidden">
                {!studioImgFailed ? (
                  <img
                    src="/src/assets/images/studio_broadcast_desk_1797516573981.jpg"
                    alt="Creator multi-monitor live broadcast studio desk running StreamChat"
                    referrerPolicy="no-referrer"
                    onError={() => setStudioImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950/50 text-slate-300 gap-2">
                    <MonitorPlay className="w-8 h-8 text-blue-400" />
                    <span className="text-xs font-medium">
                      Multi-Monitor Broadcast Studio
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 dark:from-[#111827] via-black/15 to-transparent" />
              </div>
              <div className="p-6 space-y-3 flex-1">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Scroll-locked moderation meets instant OBS routing
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Read viewer comments at your own pace without incoming messages hijacking your scroll bar. Queue standout questions, customize your banner preset pack, and push overlays live to OBS in milliseconds.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden flex flex-col shadow-sm dark:shadow-none">
              <div className="relative h-64 sm:h-80 bg-slate-900 overflow-hidden">
                {!suiteImgFailed ? (
                  <img
                    src="/src/assets/images/creator_production_suite_1797516574139.jpg"
                    alt="Broadcast producer switching landscape and vertical stream overlays"
                    referrerPolicy="no-referrer"
                    onError={() => setSuiteImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-slate-300 gap-2">
                    <Sliders className="w-8 h-8 text-blue-400" />
                    <span className="text-xs font-medium">
                      Portrait &amp; Landscape Production Control
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 dark:from-[#111827] via-black/15 to-transparent" />
              </div>
              <div className="p-6 space-y-4 flex-1">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Tailored for every screen geometry
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                    <span>
                      Separate browser source URLs for Master Composite, Featured Banners, Chat Dock, and Ticker
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                    <span>
                      Native support for Unicode emojis and Twitch, YouTube, Kick, and Discord emotes
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECURITY & GOVERNANCE */}
      <section
        id="security"
        ref={securityReveal.ref}
        className={`max-w-[1440px] mx-auto px-6 py-16 lg:py-20 reveal-section ${
          securityReveal.visible ? 'reveal-visible' : ''
        }`}
      >
        <div className="mb-10">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {landingConfig.securityHeading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {landingConfig.securitySubheading}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {landingConfig.securityItems.map((item, idx) => (
            <div
              key={idx}
              className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-6 space-y-2.5 shadow-sm dark:shadow-none"
            >
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm dark:shadow-none">
          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Ready to run your next live broadcast?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Create your StreamChat studio workspace in seconds and sync your OBS sources immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {firebaseUser && onEnterStudio ? (
              <button
                type="button"
                onClick={onEnterStudio}
                className="px-5 py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                Open Studio
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="px-5 py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
                >
                  Create Free Account
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="px-4 py-2.5 text-sm font-semibold bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1420] mt-auto">
        <div className="max-w-[1440px] mx-auto px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/STREAMCHATLOGO_32b03311.jpg"
                alt="StreamChat"
                referrerPolicy="no-referrer"
                className="h-7 w-auto rounded object-contain border border-slate-300 dark:border-slate-700/70"
              />
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                StreamChat
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              {landingConfig.footerTagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
            {onOpenGuestChat && (
              <button
                type="button"
                onClick={onOpenGuestChat}
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline transition-colors"
              >
                Join Chat with Passcode
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('security')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Security
            </button>
            <a
              href={`mailto:${landingConfig.supportEmail}`}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {landingConfig.supportEmail}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
