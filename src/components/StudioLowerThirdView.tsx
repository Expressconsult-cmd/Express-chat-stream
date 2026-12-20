import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutTemplate,
  Megaphone,
  Mic,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  COLOR_PALETTE_PRESETS,
  type ColorPalettePreset,
  DESIGN_VARIANTS,
  EMBLEM_PRESETS,
  FONT_PAIRINGS,
  MODE_LAYOUTS,
  type VariantCategory,
  loadPersistedStudioData,
  readLogoFileSafely,
  savePersistedStudioData,
} from '../lib/lowerThirdPresets';
import type {
  ActiveVoiceOnAir,
  AspectRatioPreset,
  FeaturedOverlay,
  LowerThirdDesignVariant,
  LowerThirdEmblemId,
  LowerThirdFontPairing,
  LowerThirdLogoShape,
  LowerThirdModeLayout,
  LowerThirdTransition,
  ModularLowerThirdState,
  OverlayMode,
  Platform,
  RoomState,
  SavedBanner,
  TickerConfig,
  VoiceNoteQueueItem,
} from '../types/stream';
import {LowerThirdEmblemSvg} from './LowerThirdEmblem';
import {ModularLowerThirdContent} from './ModularLowerThirdCard';
import {PLATFORM_META, PlatformIcon} from './PlatformIcon';
import {ScaledPreview} from './ScaledPreview';

type ControlTab = 'content' | 'design' | 'ticker' | 'voice';

const STARTER_PRESETS: SavedBanner[] = [
  {
    id: 'preset-welcome',
    title: 'Show Opener Lower-Third',
    authorName: 'Welcome to the Live Broadcast',
    subtitle: 'Host & Production Desk',
    message: 'Join us live across all channels — drop your greetings and prayer requests in chat.',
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
    id: 'preset-guest-intro',
    title: 'Guest Speaker Intro',
    authorName: 'Special Guest · Live Interview',
    subtitle: 'Featured Speaker',
    message: 'Joining us live today to share insights and answer your questions from the audience.',
    mode: 'lower-third',
    platform: 'custom',
    accentColor: '#0D9488',
  },
];

function parseTickerTextarea(raw: string): string[] {
  return raw
    .split(/\r?\n|\|/)
    .map((line) => line.trim())
    .filter(Boolean);
}

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: {results: ArrayLike<{0: {transcript: string}}>}) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface StudioLowerThirdViewProps {
  state: RoomState;
  roomId: string;
  senderDisplayName: string;
  senderAvatar?: string;
  onUpdateModularLowerThird: (patch: Partial<ModularLowerThirdState>) => void;
  onUpdateTicker: (patch: Partial<TickerConfig>) => void;
  onEnqueueVoiceNote: (item: VoiceNoteQueueItem) => void;
  onRemoveVoiceQueueItem: (id: string) => void;
  onUpdateVoiceQueueCaption: (id: string, caption: string) => void;
  onStartVoiceOnAir: (voice: ActiveVoiceOnAir) => void;
  onStopVoiceOnAir: () => void;
  onUpdateVoiceOnAirCaption: (caption: string) => void;
  onUploadAudioClip?: (
    blob: Blob,
    fileName: string,
    mimeType: string,
  ) => Promise<{url: string; name: string; mime: string; size: number}>;
  onCastFeatured: (overlay: FeaturedOverlay) => void;
  onClearFeatured: () => void;
  onSaveBanner: (banner: SavedBanner) => void;
  onDeleteBanner: (id: string) => void;
  onChangeRatio: (ratio: AspectRatioPreset) => void;
}

export function StudioLowerThirdView({
  state,
  roomId,
  senderDisplayName,
  senderAvatar,
  onUpdateModularLowerThird,
  onUpdateTicker,
  onEnqueueVoiceNote,
  onRemoveVoiceQueueItem,
  onUpdateVoiceQueueCaption,
  onStartVoiceOnAir,
  onStopVoiceOnAir,
  onUpdateVoiceOnAirCaption,
  onUploadAudioClip,
  onCastFeatured,
  onClearFeatured,
  onSaveBanner,
  onDeleteBanner,
  onChangeRatio,
}: StudioLowerThirdViewProps) {
  const [activeTab, setActiveTab] = useState<ControlTab>('design');
  const [variantCategory, setVariantCategory] = useState<VariantCategory>('all');
  const [copiedObs, setCopiedObs] = useState(false);

  // Content & Logo uploader state
  const [logoDragOver, setLogoDragOver] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Custom saved color themes persisted in localStorage
  const [savedThemes, setSavedThemes] = useState<ColorPalettePreset[]>(() => {
    return loadPersistedStudioData().savedThemes || [];
  });
  const [newThemeName, setNewThemeName] = useState('');

  // Ticker editor text + priority alert draft
  const [tickerDraft, setTickerDraft] = useState(() =>
    state.ticker.items.join('\n'),
  );
  const [alertDraft, setAlertDraft] = useState(
    () => state.ticker.priorityAlert || '',
  );
  const [alertFlashing, setAlertFlashing] = useState(
    () => Boolean(state.ticker.priorityAlertFlashing ?? true),
  );
  const lastRemoteTickerJoinRef = useRef(state.ticker.items.join('\n'));

  // Voice Note / Audio studio upload & recorder
  const [audioClipSender, setAudioClipSender] = useState(senderDisplayName || 'Studio Guest');
  const [audioClipCaption, setAudioClipCaption] = useState('');
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const audioUploadRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recStreamRef = useRef<MediaStream | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<number | null>(null);
  const recStartRef = useRef<number>(0);

  // Web Speech API live caption dictation helper (optional, graceful fallback)
  const [dictatingTarget, setDictatingTarget] = useState<string | null>(null);
  const speechRecRef = useRef<SpeechRecLike | null>(null);

  // Collapsible legacy Saved Banner Presets shelf inside Content tab
  const [showLegacyPresets, setShowLegacyPresets] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerAuthor, setBannerAuthor] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerMode, setBannerMode] = useState<OverlayMode>('lower-third');
  const [bannerPlatform, setBannerPlatform] = useState<Platform>('custom');
  const [bannerAccent, setBannerAccent] = useState('#2563EB');

  const cfg = state.modularLowerThird;
  const hydratedRef = useRef(false);

  // Instant local input drafts for lower-third text fields so typing never lags or resets
  const [textDrafts, setTextDrafts] = useState(() => ({
    primaryTitle: cfg.primaryTitle,
    roleBadge: cfg.roleBadge,
    secondaryBar: cfg.secondaryBar,
    subtitle: cfg.subtitle,
    organizationName: cfg.organizationName,
  }));
  const pendingPatchRef = useRef<Partial<ModularLowerThirdState>>({});
  const draftFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftEditingUntilRef = useRef<number>(0);
  const localSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPendingTextDrafts = useCallback(() => {
    if (draftFlushTimerRef.current) {
      clearTimeout(draftFlushTimerRef.current);
      draftFlushTimerRef.current = null;
    }
    const patch = pendingPatchRef.current;
    if (Object.keys(patch).length > 0) {
      pendingPatchRef.current = {};
      onUpdateModularLowerThird(patch);
    }
  }, [onUpdateModularLowerThird]);

  const handleTextFieldChange = useCallback(
    (
      field:
        | 'primaryTitle'
        | 'roleBadge'
        | 'secondaryBar'
        | 'subtitle'
        | 'organizationName',
      value: string,
    ) => {
      draftEditingUntilRef.current = Date.now() + 700;
      setTextDrafts((prev) => ({...prev, [field]: value}));
      pendingPatchRef.current = {...pendingPatchRef.current, [field]: value};
      if (draftFlushTimerRef.current) {
        clearTimeout(draftFlushTimerRef.current);
      }
      draftFlushTimerRef.current = setTimeout(() => {
        draftFlushTimerRef.current = null;
        const patch = pendingPatchRef.current;
        if (Object.keys(patch).length > 0) {
          pendingPatchRef.current = {};
          onUpdateModularLowerThird(patch);
        }
      }, 150);
    },
    [onUpdateModularLowerThird],
  );

  // Sync local textDrafts from cfg only when user is not actively typing
  useEffect(() => {
    if (Date.now() < draftEditingUntilRef.current) return;
    setTextDrafts((prev) => {
      if (
        prev.primaryTitle === cfg.primaryTitle &&
        prev.roleBadge === cfg.roleBadge &&
        prev.secondaryBar === cfg.secondaryBar &&
        prev.subtitle === cfg.subtitle &&
        prev.organizationName === cfg.organizationName
      ) {
        return prev;
      }
      return {
        primaryTitle: cfg.primaryTitle,
        roleBadge: cfg.roleBadge,
        secondaryBar: cfg.secondaryBar,
        subtitle: cfg.subtitle,
        organizationName: cfg.organizationName,
      };
    });
  }, [
    cfg.primaryTitle,
    cfg.roleBadge,
    cfg.secondaryBar,
    cfg.subtitle,
    cfg.organizationName,
  ]);

  // Hydrate saved studio customizations (logo, palette, variant, ticker items) from localStorage on initial load
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const saved = loadPersistedStudioData();
    if (saved.modularLowerThird) {
      const {shownAt: _s, ...rest} = saved.modularLowerThird;
      if (Object.keys(rest).length > 0) {
        onUpdateModularLowerThird(rest);
        setTextDrafts((prev) => ({
          primaryTitle: rest.primaryTitle ?? prev.primaryTitle,
          roleBadge: rest.roleBadge ?? prev.roleBadge,
          secondaryBar: rest.secondaryBar ?? prev.secondaryBar,
          subtitle: rest.subtitle ?? prev.subtitle,
          organizationName: rest.organizationName ?? prev.organizationName,
        }));
      }
    }
    if (saved.ticker) {
      onUpdateTicker(saved.ticker);
      if (saved.ticker.items) {
        const joined = saved.ticker.items.join('\n');
        lastRemoteTickerJoinRef.current = joined;
        setTickerDraft(joined);
      }
      if (typeof saved.ticker.priorityAlert === 'string') {
        setAlertDraft(saved.ticker.priorityAlert);
      }
    }
  }, [onUpdateModularLowerThird, onUpdateTicker]);

  // Debounced persist of Modular Lower Third & Ticker updates to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (localSaveTimerRef.current) clearTimeout(localSaveTimerRef.current);
    localSaveTimerRef.current = setTimeout(() => {
      savePersistedStudioData({
        modularLowerThird: {
          modeLayout: cfg.modeLayout,
          designVariant: cfg.designVariant,
          primaryTitle: cfg.primaryTitle,
          roleBadge: cfg.roleBadge,
          secondaryBar: cfg.secondaryBar,
          subtitle: cfg.subtitle,
          organizationName: cfg.organizationName,
          logoDataUrl: cfg.logoDataUrl,
          logoShape: cfg.logoShape,
          logoTransparentBg: cfg.logoTransparentBg,
          emblemIcon: cfg.emblemIcon,
          logoSourceMode: cfg.logoSourceMode,
          showLogo: cfg.showLogo,
          showBadge: cfg.showBadge,
          showSecondary: cfg.showSecondary,
          showSubtitle: cfg.showSubtitle,
          showOrgTag: cfg.showOrgTag,
          paletteId: cfg.paletteId,
          primaryColor: cfg.primaryColor,
          accentColor: cfg.accentColor,
          textColor: cfg.textColor,
          fontPairing: cfg.fontPairing,
          transition: cfg.transition,
          animatedEffect: cfg.animatedEffect,
          autoHideSec: cfg.autoHideSec,
          cardOpacity: cfg.cardOpacity,
          cornerStyle: cfg.cornerStyle,
          placement: cfg.placement,
          customScale: cfg.customScale,
        },
        ticker: {
          enabled: state.ticker.enabled,
          position: state.ticker.position,
          speedSec: state.ticker.speedSec,
          scale: state.ticker.scale,
          accentColor: state.ticker.accentColor,
          items: state.ticker.items,
          paused: state.ticker.paused,
          direction: state.ticker.direction,
          labelText: state.ticker.labelText,
        },
      });
    }, 450);
    return () => {
      if (localSaveTimerRef.current) clearTimeout(localSaveTimerRef.current);
    };
  }, [cfg, state.ticker]);

  // Keep ticker textarea synced if remote room state updates ticker from another producer tab
  useEffect(() => {
    const joined = state.ticker.items.join('\n');
    if (joined !== lastRemoteTickerJoinRef.current) {
      lastRemoteTickerJoinRef.current = joined;
      setTickerDraft(joined);
    }
  }, [state.ticker.items]);

  // Sync alert draft when remote state changes
  useEffect(() => {
    setAlertDraft(state.ticker.priorityAlert || '');
  }, [state.ticker.priorityAlert]);

  const toggleLiveLowerThird = useCallback(() => {
    onUpdateModularLowerThird({
      visible: !cfg.visible,
      ...(!cfg.visible ? {shownAt: Date.now()} : {}),
    });
  }, [cfg.visible, onUpdateModularLowerThird]);

  // Global Keyboard Shortcut: Space (when not inside input/textarea) OR Ctrl+Shift+L
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLiveLowerThird();
        return;
      }

      if (!isTyping && e.code === 'Space') {
        e.preventDefault();
        toggleLiveLowerThird();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [toggleLiveLowerThird]);

  // Cleanup recorder, timers & speech recognition on unmount
  useEffect(() => {
    return () => {
      if (draftFlushTimerRef.current) clearTimeout(draftFlushTimerRef.current);
      if (localSaveTimerRef.current) clearTimeout(localSaveTimerRef.current);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      recStreamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        speechRecRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const obsOutputUrl = useMemo(() => {
    const ratio = state.featuredConfig.aspectRatio || '16:9';
    return `${window.location.origin}/overlay?room=${encodeURIComponent(roomId)}&view=all&ratio=${encodeURIComponent(ratio)}`;
  }, [roomId, state.featuredConfig.aspectRatio]);

  const handleCopyObsUrl = async () => {
    try {
      await navigator.clipboard.writeText(obsOutputUrl);
      setCopiedObs(true);
      setTimeout(() => setCopiedObs(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleLogoFile = async (file: File) => {
    setLogoError(null);
    try {
      const dataUrl = await readLogoFileSafely(file);
      onUpdateModularLowerThird({
        logoDataUrl: dataUrl,
        logoSourceMode: 'custom',
        showLogo: true,
      });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Logo upload failed.');
    }
  };

  const handleSelectModeLayout = (mode: LowerThirdModeLayout) => {
    onUpdateModularLowerThird({
      modeLayout: mode,
      showBadge: mode !== 'announcement',
      showSubtitle: mode !== 'announcement',
    });
  };

  const handleLoadModeSample = (mode: LowerThirdModeLayout) => {
    const spec = MODE_LAYOUTS[mode];
    if (draftFlushTimerRef.current) {
      clearTimeout(draftFlushTimerRef.current);
      draftFlushTimerRef.current = null;
    }
    pendingPatchRef.current = {};
    draftEditingUntilRef.current = 0;
    setTextDrafts({
      primaryTitle: spec.sample.primaryTitle ?? cfg.primaryTitle,
      roleBadge: spec.sample.roleBadge ?? cfg.roleBadge,
      secondaryBar: spec.sample.secondaryBar ?? cfg.secondaryBar,
      subtitle: spec.sample.subtitle ?? cfg.subtitle,
      organizationName: cfg.organizationName,
    });
    onUpdateModularLowerThird({
      modeLayout: mode,
      ...spec.sample,
    });
  };

  const handleSelectDesignVariant = (variantId: LowerThirdDesignVariant) => {
    const meta = DESIGN_VARIANTS[variantId];
    onUpdateModularLowerThird({
      designVariant: variantId,
      paletteId: meta.defaultPaletteId,
      primaryColor: meta.defaultPrimary,
      accentColor: meta.defaultAccent,
      textColor: meta.defaultText,
      fontPairing: meta.defaultFont,
      logoShape: meta.defaultLogoShape,
      emblemIcon: cfg.logoDataUrl ? cfg.emblemIcon : meta.defaultEmblem,
      cornerStyle: meta.defaultCornerStyle,
    });
  };

  const handleSaveCustomTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newThemeName.trim() || `Custom Theme ${savedThemes.length + 1}`;
    const theme: ColorPalettePreset = {
      id: `custom-${Date.now()}`,
      name: label,
      primaryColor: cfg.primaryColor,
      accentColor: cfg.accentColor,
      textColor: cfg.textColor,
    };
    const next = [theme, ...savedThemes].slice(0, 10);
    setSavedThemes(next);
    savePersistedStudioData({savedThemes: next});
    onUpdateModularLowerThird({paletteId: theme.id});
    setNewThemeName('');
  };

  const handleDeleteCustomTheme = (id: string) => {
    const next = savedThemes.filter((t) => t.id !== id);
    setSavedThemes(next);
    savePersistedStudioData({savedThemes: next});
  };

  const handleTickerDraftChange = (nextText: string) => {
    setTickerDraft(nextText);
    const parsed = parseTickerTextarea(nextText);
    lastRemoteTickerJoinRef.current = parsed.join('\n');
    onUpdateTicker({items: parsed});
  };

  const handleAudioFileUpload = async (file: File) => {
    if (!onUploadAudioClip) {
      setAudioError('Audio upload requires an active studio session.');
      return;
    }
    setAudioBusy(true);
    setAudioError(null);
    try {
      const uploaded = await onUploadAudioClip(
        file,
        file.name,
        file.type || 'audio/mpeg',
      );
      onEnqueueVoiceNote({
        id: crypto.randomUUID(),
        senderName: audioClipSender.trim() || senderDisplayName || 'Guest Caller',
        senderAvatar,
        audioUrl: uploaded.url,
        durationSec: 15,
        caption: audioClipCaption.trim() || undefined,
        addedAt: Date.now(),
      });
      setAudioClipCaption('');
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setAudioBusy(false);
    }
  };

  const startStudioRecording = async () => {
    if (isRecording || !onUploadAudioClip) return;
    setAudioError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setAudioError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      recStreamRef.current = stream;
      const mimeCandidate = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ].find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = mimeCandidate
        ? new MediaRecorder(stream, {mimeType: mimeCandidate})
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recChunksRef.current = [];
      recStartRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);

      recTimerRef.current = window.setInterval(() => {
        setRecordingSec(Math.floor((Date.now() - recStartRef.current) / 1000));
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        if (recTimerRef.current) {
          clearInterval(recTimerRef.current);
          recTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        recStreamRef.current = null;
        setIsRecording(false);

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recStartRef.current) / 1000),
        );
        const finalMime = recorder.mimeType || 'audio/webm';
        const ext = finalMime.includes('mp4')
          ? 'm4a'
          : finalMime.includes('ogg')
            ? 'ogg'
            : 'webm';
        const blob = new Blob(recChunksRef.current, {type: finalMime});
        recChunksRef.current = [];
        if (blob.size < 256) return;

        setAudioBusy(true);
        try {
          const uploaded = await onUploadAudioClip(
            blob,
            `studio-voice-${Date.now()}.${ext}`,
            finalMime,
          );
          onEnqueueVoiceNote({
            id: crypto.randomUUID(),
            senderName:
              audioClipSender.trim() || senderDisplayName || 'Studio Voice',
            senderAvatar,
            audioUrl: uploaded.url,
            durationSec,
            caption: audioClipCaption.trim() || undefined,
            addedAt: Date.now(),
          });
          setAudioClipCaption('');
        } catch (err) {
          setAudioError(
            err instanceof Error ? err.message : 'Failed to save recording.',
          );
        } finally {
          setAudioBusy(false);
        }
      };

      recorder.start(250);
    } catch {
      setAudioError('Microphone access was blocked by the browser.');
      setIsRecording(false);
    }
  };

  const stopStudioRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      setIsRecording(false);
    }
  };

  const toggleSpeechDictation = (
    targetKey: string,
    onTranscript: (text: string) => void,
    currentValue: string,
  ) => {
    if (dictatingTarget === targetKey) {
      try {
        speechRecRef.current?.stop();
      } catch {
        // ignore
      }
      setDictatingTarget(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecCtor) {
      setAudioError(
        'Live Speech Recognition is not available in this browser — type your caption directly below.',
      );
      return;
    }

    try {
      speechRecRef.current?.stop();
    } catch {
      // ignore
    }

    const rec = new SpeechRecCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    const prefix = currentValue.trim();

    rec.onresult = (ev) => {
      let combined = '';
      for (let i = 0; i < ev.results.length; i++) {
        combined += ev.results[i][0]?.transcript || '';
      }
      const next = [prefix, combined.trim()].filter(Boolean).join(' ');
      onTranscript(next);
    };
    rec.onerror = () => setDictatingTarget(null);
    rec.onend = () => setDictatingTarget(null);

    speechRecRef.current = rec;
    setDictatingTarget(targetKey);
    rec.start();
  };

  const activeLayoutMeta = MODE_LAYOUTS[cfg.modeLayout] || MODE_LAYOUTS.preacher;
  const activeTickerCount = parseTickerTextarea(tickerDraft).length;

  const handleSaveLegacyBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerAuthor.trim() || !bannerMsg.trim()) return;
    onSaveBanner({
      id: editingBannerId || crypto.randomUUID(),
      title: bannerAuthor.trim(),
      authorName: bannerAuthor.trim(),
      subtitle: bannerSubtitle.trim() || undefined,
      message: bannerMsg.trim(),
      mode: bannerMode,
      platform: bannerPlatform,
      accentColor: bannerAccent,
    });
    setEditingBannerId(null);
    setBannerAuthor('');
    setBannerSubtitle('');
    setBannerMsg('');
  };

  const allPalettes = [...savedThemes, ...COLOR_PALETTE_PRESETS];

  return (
    <div className="space-y-5">
      {/* TOP BROADCAST ACTION HEADER */}
      <div className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm dark:shadow-none">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              flushPendingTextDrafts();
              toggleLiveLowerThird();
            }}
            className={`px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2 shadow-sm whitespace-nowrap ${
              cfg.visible
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/25'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/25'
            }`}
          >
            {cfg.visible ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>HIDE LOWER THIRD</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>SHOW ON AIR</span>
              </>
            )}
          </button>

          <label className="px-3.5 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none hover:border-blue-500 transition-colors">
            <input
              type="checkbox"
              checked={cfg.animatedEffect !== false}
              onChange={(e) =>
                onUpdateModularLowerThird({
                  animatedEffect: e.target.checked,
                })
              }
              className="w-4 h-4 accent-blue-600 rounded border-slate-400 dark:border-slate-600 cursor-pointer"
            />
            <span>Animated Effect</span>
          </label>

          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 hidden sm:flex items-center gap-2">
            <span>Shortcut:</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-mono font-bold text-[11px] text-slate-900 dark:text-white">
              Space
            </kbd>
            <span>or</span>
            <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-mono font-bold text-[11px] text-slate-900 dark:text-white">
              Ctrl+Shift+L
            </kbd>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateTicker({enabled: !state.ticker.enabled})
            }
            className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
              state.ticker.enabled
                ? 'bg-blue-600/15 border-blue-500/60 text-blue-800 dark:text-blue-200'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
            }`}
          >
            Ticker: {state.ticker.enabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyObsUrl()}
            className="px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedObs ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Transparent URL Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Transparent OBS URL</span>
              </>
            )}
          </button>

          <a
            href={obsOutputUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Output</span>
          </a>
        </div>
      </div>

      {/* MAIN STUDIO WORKSPACE: 4-TAB CONTROL PANEL (LEFT) + LIVE 16:9 MONITOR (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* 4-TAB BAR */}
          <div
            role="tablist"
            aria-label="Broadcast Control Sections"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-xl border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827]"
          >
            {[
              {id: 'content' as const, label: 'Content', icon: LayoutTemplate},
              {id: 'design' as const, label: 'Design & Variants', icon: Palette},
              {id: 'ticker' as const, label: 'Ticker', icon: Type},
              {
                id: 'voice' as const,
                label: `Voice Notes${state.voiceQueue.length > 0 ? ` (${state.voiceQueue.length})` : ''}`,
                icon: Radio,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2.5 rounded-lg text-xs font-extrabold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    selected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* ============================================================== */}
          {/* TAB 1: CONTENT (MODE LAYOUTS, LOGO UPLOAD, TEXT FIELDS)         */}
          {/* ============================================================== */}
          {activeTab === 'content' && (
            <div className="space-y-5">
              {/* Mode Layout Selector */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-3.5 shadow-sm dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                      1. Broadcast Mode Layout
                    </h2>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Switch layout roles cleanly for sermons, worship songs, guests, or announcements.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLoadModeSample(cfg.modeLayout)}
                    className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                    <span>Fill Sample Text</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(MODE_LAYOUTS) as LowerThirdModeLayout[]).map(
                    (modeId) => {
                      const meta = MODE_LAYOUTS[modeId];
                      const active = cfg.modeLayout === modeId;
                      return (
                        <button
                          key={modeId}
                          type="button"
                          onClick={() => handleSelectModeLayout(modeId)}
                          className={`text-left p-3.5 rounded-xl border-2 transition-colors ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 ring-1 ring-blue-500/40'
                              : 'bg-slate-50 dark:bg-slate-900/70 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="text-xs font-extrabold text-slate-950 dark:text-white">
                            {meta.label}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                            {meta.description}
                          </div>
                        </button>
                      );
                    },
                  )}
                </div>
              </section>

              {/* Logo Upload & Shape Controls */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                      2. Organization / Ministry / Show Logo
                    </h2>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Drag &amp; drop a PNG, SVG, JPG, or WebP emblem (saved locally).
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfg.showLogo}
                      onChange={(e) =>
                        onUpdateModularLowerThird({showLogo: e.target.checked})
                      }
                      className="w-4 h-4 accent-blue-600 rounded border-slate-300 dark:border-slate-600"
                    />
                    <span>Show Logo</span>
                  </label>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept=".png,.svg,.jpg,.jpeg,.webp,image/png,image/svg+xml,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void handleLogoFile(f);
                  }}
                />

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setLogoDragOver(true);
                    }}
                    onDragLeave={() => setLogoDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setLogoDragOver(false);
                      const dropped = e.dataTransfer?.files?.[0];
                      if (dropped) void handleLogoFile(dropped);
                    }}
                    onClick={() => logoInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        logoInputRef.current?.click();
                      }
                    }}
                    className={`sm:col-span-6 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors flex items-center gap-3.5 ${
                      logoDragOver
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                        : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 bg-slate-50 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                      {cfg.logoDataUrl ? (
                        <img
                          src={cfg.logoDataUrl}
                          alt="Uploaded logo"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <ImagePlus className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {cfg.logoDataUrl
                          ? 'Replace Logo File'
                          : 'Drop PNG / SVG Logo Here'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Click or drag file · Max 512 KB
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-6 space-y-2.5">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Logo Frame Shape
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            {id: 'circle', label: 'Circle'},
                            {id: 'rounded', label: 'Rounded'},
                            {id: 'none', label: 'None'},
                          ] as Array<{id: LowerThirdLogoShape; label: string}>
                        ).map((shape) => (
                          <button
                            key={shape.id}
                            type="button"
                            onClick={() =>
                              onUpdateModularLowerThird({logoShape: shape.id})
                            }
                            className={`py-1.5 text-[11px] font-semibold rounded-lg border transition-colors ${
                              cfg.logoShape === shape.id
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {shape.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.logoTransparentBg}
                          onChange={(e) =>
                            onUpdateModularLowerThird({
                              logoTransparentBg: e.target.checked,
                            })
                          }
                          className="rounded border-slate-300 dark:border-slate-700"
                        />
                        <span>Transparent logo backing</span>
                      </label>

                      {cfg.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateModularLowerThird({
                              logoDataUrl: '',
                              logoSourceMode: 'auto',
                            })
                          }
                          className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
                        >
                          Remove Custom
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Built-in Emblem Picker */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Built-In Broadcast Emblems
                    </span>
                    {cfg.logoDataUrl && (
                      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                        {(
                          [
                            {id: 'custom', label: 'Use Uploaded Logo'},
                            {id: 'emblem', label: 'Use Built-In Emblem'},
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              onUpdateModularLowerThird({logoSourceMode: m.id})
                            }
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                              (cfg.logoSourceMode === 'emblem' ? 'emblem' : 'custom') === m.id
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {EMBLEM_PRESETS.map((em) => {
                      const active = (cfg.emblemIcon || 'sacred-crest') === em.id;
                      return (
                        <button
                          key={em.id}
                          type="button"
                          title={em.label}
                          onClick={() =>
                            onUpdateModularLowerThird({
                              emblemIcon: em.id as LowerThirdEmblemId,
                              logoSourceMode: cfg.logoDataUrl ? 'emblem' : 'auto',
                              showLogo: true,
                            })
                          }
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                            active
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-1 ring-blue-500/40'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-900 hover:border-slate-600'
                          }`}
                        >
                          <div className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-950 p-1">
                            <LowerThirdEmblemSvg
                              emblem={em.id}
                              accentColor={cfg.accentColor}
                              textColor="#FFFFFF"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {logoError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {logoError}
                  </p>
                )}
              </section>

              {/* Editable Text Fields */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  3. Lower-Third Text Fields ({activeLayoutMeta.label})
                </h2>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-100 mb-1.5">
                      {activeLayoutMeta.primaryLabel}
                    </label>
                    <input
                      type="text"
                      value={textDrafts.primaryTitle}
                      onChange={(e) =>
                        handleTextFieldChange('primaryTitle', e.target.value)
                      }
                      onBlur={flushPendingTextDrafts}
                      maxLength={120}
                      placeholder="e.g. Dr. Samuel Adeyemi"
                      className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {cfg.modeLayout !== 'announcement' && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {activeLayoutMeta.roleLabel}
                        </label>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.showBadge}
                            onChange={(e) =>
                              onUpdateModularLowerThird({
                                showBadge: e.target.checked,
                              })
                            }
                            className="w-4 h-4 accent-blue-600 rounded border-slate-300 dark:border-slate-600"
                          />
                          <span>Display badge</span>
                        </label>
                      </div>
                      <input
                        type="text"
                        value={textDrafts.roleBadge}
                        onChange={(e) =>
                          handleTextFieldChange('roleBadge', e.target.value)
                        }
                        onBlur={flushPendingTextDrafts}
                        maxLength={80}
                        placeholder="e.g. Senior Pastor, Keynote Speaker, Artist"
                        className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {activeLayoutMeta.secondaryLabel}
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.showSecondary}
                          onChange={(e) =>
                            onUpdateModularLowerThird({
                              showSecondary: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-blue-600 rounded border-slate-300 dark:border-slate-600"
                        />
                        <span>Display bar</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={textDrafts.secondaryBar}
                      onChange={(e) =>
                        handleTextFieldChange('secondaryBar', e.target.value)
                      }
                      onBlur={flushPendingTextDrafts}
                      maxLength={140}
                      placeholder="e.g. Sermon theme, topic, or song subtitle"
                      className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {cfg.modeLayout !== 'announcement' && (
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            {activeLayoutMeta.subtitleLabel}
                          </label>
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={cfg.showSubtitle}
                              onChange={(e) =>
                                onUpdateModularLowerThird({
                                  showSubtitle: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-blue-600 rounded border-slate-300 dark:border-slate-600"
                            />
                            <span>Show</span>
                          </label>
                        </div>
                        <input
                          type="text"
                          value={textDrafts.subtitle}
                          onChange={(e) =>
                            handleTextFieldChange('subtitle', e.target.value)
                          }
                          onBlur={flushPendingTextDrafts}
                          maxLength={100}
                          placeholder="Optional session or CCLI label"
                          className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    )}

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Organization Name Tag (Corner)
                        </label>
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.showOrgTag}
                            onChange={(e) =>
                              onUpdateModularLowerThird({
                                showOrgTag: e.target.checked,
                              })
                            }
                            className="w-4 h-4 accent-blue-600 rounded border-slate-300 dark:border-slate-600"
                          />
                          <span>Show</span>
                        </label>
                      </div>
                      <input
                        type="text"
                        value={textDrafts.organizationName}
                        onChange={(e) =>
                          handleTextFieldChange('organizationName', e.target.value)
                        }
                        onBlur={flushPendingTextDrafts}
                        maxLength={80}
                        placeholder="e.g. Grace Fellowship Live"
                        className="w-full px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Collapsible Quick Saved Banner Presets */}
              <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden shadow-sm dark:shadow-none">
                <button
                  type="button"
                  onClick={() => setShowLegacyPresets((v) => !v)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      Quick Announcement &amp; Promo Banner Library ({state.banners.length})
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Reusable promo/callout bars you can fire independently anytime.
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {showLegacyPresets ? 'Hide' : 'Open Library'}
                  </span>
                </button>

                {showLegacyPresets && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          for (const preset of STARTER_PRESETS) {
                            if (!state.banners.some((b) => b.id === preset.id)) {
                              onSaveBanner(preset);
                            }
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-md flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Load Starter Presets</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {state.banners.map((banner) => {
                        const isLive = state.featured?.id === `banner-${banner.id}`;
                        return (
                          <div
                            key={banner.id}
                            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-xs">
                                <PlatformIcon
                                  platform={banner.platform}
                                  className="w-3.5 h-3.5 shrink-0"
                                />
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {banner.authorName}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {banner.message}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  isLive
                                    ? onClearFeatured()
                                    : onCastFeatured({
                                        id: `banner-${banner.id}`,
                                        mode: banner.mode,
                                        platform: banner.platform,
                                        authorName: banner.authorName,
                                        subtitle: banner.subtitle,
                                        authorColor:
                                          PLATFORM_META[banner.platform].color,
                                        message: banner.message,
                                        accentColor: banner.accentColor,
                                        timestamp: Date.now(),
                                        autoHideSec:
                                          state.featuredConfig.autoHideSec,
                                      })
                                }
                                className={`px-2.5 py-1 text-[11px] font-medium rounded-md ${
                                  isLive
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-blue-600 text-white'
                                }`}
                              >
                                {isLive ? 'Hide' : 'Air'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBannerId(banner.id);
                                  setBannerAuthor(banner.authorName);
                                  setBannerSubtitle(banner.subtitle || '');
                                  setBannerMsg(banner.message);
                                  setBannerMode(banner.mode);
                                  setBannerPlatform(banner.platform);
                                  setBannerAccent(banner.accentColor);
                                }}
                                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteBanner(banner.id)}
                                className="p-1 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={handleSaveLegacyBanner}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        value={bannerAuthor}
                        onChange={(e) => setBannerAuthor(e.target.value)}
                        placeholder="Header title"
                        className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                      />
                      <input
                        type="text"
                        value={bannerMsg}
                        onChange={(e) => setBannerMsg(e.target.value)}
                        placeholder="Banner message"
                        className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={!bannerAuthor.trim() || !bannerMsg.trim()}
                        className="sm:col-span-2 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg disabled:opacity-40 flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </form>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: DESIGN & VARIANTS (18 TEMPLATE GALLERY, COLORS, CUSTOM) */}
          {/* ============================================================== */}
          {activeTab === 'design' && (
            <div className="space-y-5">
              {/* 18 Visual Design Variants Gallery */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                      1. Lower-Third Design Gallery ({Object.keys(DESIGN_VARIANTS).length} Styles)
                    </h2>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Click any broadcast template to preview and customize colors, animations, emblems, and placement.
                    </p>
                  </div>

                  {/* Quick Animation Tick right beside the Design Gallery */}
                  <label className="px-3.5 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer select-none hover:border-blue-500 transition-colors shrink-0">
                    <input
                      type="checkbox"
                      checked={cfg.animatedEffect !== false}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          animatedEffect: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-blue-600 rounded border-slate-400 dark:border-slate-600 cursor-pointer"
                    />
                    <span>Animate Display Effect</span>
                  </label>
                </div>

                {/* Category Filter */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700">
                  {(
                    [
                      {
                        id: 'all',
                        label: `All Designs (${Object.keys(DESIGN_VARIANTS).length})`,
                      },
                      {id: 'faith', label: 'Faith & Ministry'},
                      {id: 'modern', label: 'Modern & Glass'},
                      {id: 'broadcast', label: 'Conference & News'},
                      {id: 'editorial', label: 'Editorial & Cinema'},
                    ] as Array<{id: VariantCategory; label: string}>
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setVariantCategory(cat.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                        variantCategory === cat.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Live Thumbnail Template Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {(
                    Object.keys(DESIGN_VARIANTS) as LowerThirdDesignVariant[]
                  )
                    .filter(
                      (variantId) =>
                        variantCategory === 'all' ||
                        DESIGN_VARIANTS[variantId].category === variantCategory,
                    )
                    .map((variantId) => {
                      const meta = DESIGN_VARIANTS[variantId];
                      const active = cfg.designVariant === variantId;

                      const thumbConfig: ModularLowerThirdState = {
                        ...cfg,
                        visible: true,
                        designVariant: variantId,
                        primaryColor: active ? cfg.primaryColor : meta.defaultPrimary,
                        accentColor: active ? cfg.accentColor : meta.defaultAccent,
                        textColor: active ? cfg.textColor : meta.defaultText,
                        fontPairing: active ? cfg.fontPairing : meta.defaultFont,
                        logoShape: active ? cfg.logoShape : meta.defaultLogoShape,
                        emblemIcon:
                          cfg.logoDataUrl && cfg.logoSourceMode !== 'emblem'
                            ? cfg.emblemIcon
                            : active
                              ? cfg.emblemIcon || meta.defaultEmblem
                              : meta.defaultEmblem,
                        cornerStyle: active
                          ? cfg.cornerStyle
                          : meta.defaultCornerStyle,
                        primaryTitle:
                          cfg.primaryTitle || 'Rev. Dr. David Okonkwo',
                        roleBadge: cfg.roleBadge || 'Senior Pastor',
                        secondaryBar:
                          cfg.secondaryBar ||
                          'Theme: Walking in Purpose & Grace',
                        subtitle: '',
                        showSubtitle: false,
                      };

                      return (
                        <div
                          key={variantId}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectDesignVariant(variantId)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectDesignVariant(variantId);
                            }
                          }}
                          className={`group text-left rounded-xl border-2 overflow-hidden transition-all flex flex-col cursor-pointer ${
                            active
                              ? 'border-blue-500 ring-2 ring-blue-500/35 bg-blue-50/50 dark:bg-blue-950/30'
                              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 hover:border-slate-400 dark:hover:border-slate-500'
                          }`}
                        >
                          {/* Scaled Visual Preview Stage */}
                          <div className="relative w-full h-24 bg-[#070B13] border-b border-slate-800/80 overflow-hidden flex items-center px-3">
                            <div
                              style={{
                                transform: 'scale(0.41)',
                                transformOrigin: 'left center',
                                width: '240%',
                              }}
                              className="pointer-events-none select-none"
                            >
                              <ModularLowerThirdContent
                                config={thumbConfig}
                                scale={1}
                                animate={active && cfg.animatedEffect !== false}
                              />
                            </div>
                          </div>

                          <div className="p-3 space-y-1 flex-1 w-full">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                {meta.name}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                {active && (
                                  <label
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={cfg.animatedEffect !== false}
                                      onChange={(e) =>
                                        onUpdateModularLowerThird({
                                          animatedEffect: e.target.checked,
                                        })
                                      }
                                      className="w-3.5 h-3.5 accent-blue-600 rounded"
                                    />
                                    <span>Anim</span>
                                  </label>
                                )}
                                {active && (
                                  <span className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
                                    Selected
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                              {meta.tagline}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </section>

              {/* Color Palettes & Custom Pickers */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                    2. Color &amp; Branding Controls ({allPalettes.length} Palettes)
                  </h2>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Mix any palette or custom colors onto any of the {Object.keys(DESIGN_VARIANTS).length} lower-third designs and save your own themes.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {allPalettes.map((pal) => {
                    const isSelected =
                      cfg.primaryColor.toLowerCase() ===
                        pal.primaryColor.toLowerCase() &&
                      cfg.accentColor.toLowerCase() ===
                        pal.accentColor.toLowerCase();
                    const isCustom = pal.id.startsWith('custom-');
                    return (
                      <div key={pal.id} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateModularLowerThird({
                              paletteId: pal.id,
                              primaryColor: pal.primaryColor,
                              accentColor: pal.accentColor,
                              textColor: pal.textColor,
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg border-2 text-xs font-bold flex items-center gap-2 transition-colors ${
                            isSelected
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span className="flex items-center -space-x-1">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/40"
                              style={{backgroundColor: pal.primaryColor}}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/40"
                              style={{backgroundColor: pal.accentColor}}
                            />
                          </span>
                          <span>{pal.name}</span>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomTheme(pal.id)}
                            title="Delete saved palette"
                            className="ml-1 p-1 text-slate-500 hover:text-rose-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      label: 'Primary',
                      value: cfg.primaryColor,
                      key: 'primaryColor' as const,
                    },
                    {
                      label: 'Accent',
                      value: cfg.accentColor,
                      key: 'accentColor' as const,
                    },
                    {
                      label: 'Text',
                      value: cfg.textColor,
                      key: 'textColor' as const,
                    },
                  ].map((picker) => (
                    <div
                      key={picker.key}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    >
                      <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        {picker.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={picker.value}
                          onChange={(e) =>
                            onUpdateModularLowerThird({
                              paletteId: 'custom',
                              [picker.key]: e.target.value,
                            })
                          }
                          className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                        />
                        <span className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100">
                          {picker.value.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSaveCustomTheme}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="Name this custom palette (e.g. Sunday Gold)..."
                    className="flex-1 px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save Theme</span>
                  </button>
                </form>
              </section>

              {/* Typography, Shape, Size, Opacity & Placement */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  3. Typography, Shape, Size &amp; Placement
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Font Pairing
                    </label>
                    <select
                      value={cfg.fontPairing}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          fontPairing: e.target.value as LowerThirdFontPairing,
                        })
                      }
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      {(Object.keys(FONT_PAIRINGS) as LowerThirdFontPairing[]).map(
                        (fontId) => (
                          <option key={fontId} value={fontId}>
                            {FONT_PAIRINGS[fontId].label}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Transition Style
                    </label>
                    <select
                      value={cfg.transition}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          transition: e.target.value as LowerThirdTransition,
                        })
                      }
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="slide-left">Slide Left</option>
                      <option value="wipe-reveal">Wipe Reveal</option>
                      <option value="fade-up">Fade Up</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Auto-Hide Timer
                    </label>
                    <select
                      value={cfg.autoHideSec}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          autoHideSec: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value={0}>Stay On (Manual)</option>
                      <option value={8}>8 Seconds</option>
                      <option value={15}>15 Seconds</option>
                      <option value={30}>30 Seconds</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Screen Alignment
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          {id: 'bottom-left', label: 'Left'},
                          {id: 'bottom-center', label: 'Center'},
                          {id: 'bottom-right', label: 'Right'},
                        ] as const
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            onUpdateModularLowerThird({placement: pos.id})
                          }
                          className={`py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                            (cfg.placement || 'bottom-left') === pos.id
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Corner Geometry
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          {id: 'sharp', label: 'Sharp'},
                          {id: 'balanced', label: 'Balanced'},
                          {id: 'pill', label: 'Rounded'},
                        ] as const
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            onUpdateModularLowerThird({cornerStyle: c.id})
                          }
                          className={`py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                            (cfg.cornerStyle || 'balanced') === c.id
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-mono tabular-nums">
                      Card Size ({Math.round((cfg.customScale || 1) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.8}
                      max={1.35}
                      step={0.05}
                      value={cfg.customScale || 1}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          customScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 font-mono tabular-nums">
                      Background Opacity ({Math.round((cfg.cardOpacity ?? 0.96) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.55}
                      max={1}
                      step={0.02}
                      value={cfg.cardOpacity ?? 0.96}
                      onChange={(e) =>
                        onUpdateModularLowerThird({
                          cardOpacity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: FULL-WIDTH SCROLLING TICKER ENGINE                      */}
          {/* ============================================================== */}
          {activeTab === 'ticker' && (
            <div className="space-y-5">
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                      Full-Width Scrolling Ticker
                    </h2>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Live edits update smoothly without disrupting your speaker lower third.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTicker({paused: !state.ticker.paused})
                      }
                      className="px-3.5 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg flex items-center gap-1.5"
                    >
                      {state.ticker.paused ? (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTicker({enabled: !state.ticker.enabled})
                      }
                      className={`px-4 py-2 text-xs font-extrabold rounded-lg text-white ${
                        state.ticker.enabled
                          ? 'bg-rose-600 hover:bg-rose-500'
                          : 'bg-emerald-600 hover:bg-emerald-500'
                      }`}
                    >
                      {state.ticker.enabled ? 'Hide Ticker' : 'Show Ticker'}
                    </button>
                  </div>
                </div>

                {/* Multi-Message Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Ticker Messages (Separate with new lines or | — automatically joined with •)
                    </label>
                    <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
                      {activeTickerCount} items active
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={tickerDraft}
                    onChange={(e) => handleTickerDraftChange(e.target.value)}
                    placeholder="Welcome to our Sunday Live Broadcast! | Text GIVE to 555-0199 | Prayer Line open 24/7..."
                    className="w-full px-3.5 py-2.5 text-sm font-semibold bg-slate-50 dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Speed Presets, Direction, Badge Label & Accent */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Scroll Speed ({state.ticker.speedSec}s)
                    </span>
                    <div className="grid grid-cols-3 gap-1 mb-1.5">
                      {[
                        {label: 'Slow', sec: 45},
                        {label: 'Medium', sec: 28},
                        {label: 'Fast', sec: 15},
                      ].map((spd) => (
                        <button
                          key={spd.label}
                          type="button"
                          onClick={() => onUpdateTicker({speedSec: spd.sec})}
                          className={`py-1 text-[11px] font-semibold rounded border ${
                            state.ticker.speedSec === spd.sec
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {spd.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      value={state.ticker.speedSec}
                      onChange={(e) =>
                        onUpdateTicker({speedSec: Number(e.target.value)})
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Scroll Direction
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateTicker({direction: 'left'})}
                        className={`py-2 text-xs font-medium rounded-lg border flex items-center justify-center gap-1 ${
                          (state.ticker.direction || 'left') === 'left'
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Left</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateTicker({direction: 'right'})}
                        className={`py-2 text-xs font-medium rounded-lg border flex items-center justify-center gap-1 ${
                          state.ticker.direction === 'right'
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span>Right</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Badge Tag &amp; Color
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={state.ticker.labelText || 'Live Feed'}
                        onChange={(e) =>
                          onUpdateTicker({labelText: e.target.value})
                        }
                        maxLength={24}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                      />
                      <input
                        type="color"
                        value={state.ticker.accentColor}
                        onChange={(e) =>
                          onUpdateTicker({accentColor: e.target.value})
                        }
                        className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer shrink-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Screen Edge Anchor
                    </label>
                    <select
                      value={state.ticker.position}
                      onChange={(e) =>
                        onUpdateTicker({
                          position: e.target.value as 'top' | 'bottom',
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="bottom">Bottom Edge (Default)</option>
                      <option value="top">Top Edge</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 font-mono tabular-nums">
                      Ticker Height &amp; Font Size ({Math.round((state.ticker.scale || 1) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.8}
                      max={2.4}
                      step={0.05}
                      value={state.ticker.scale || 1}
                      onChange={(e) =>
                        onUpdateTicker({scale: Number(e.target.value)})
                      }
                      className="w-full accent-blue-500 mt-2"
                    />
                  </div>
                </div>
              </section>

              {/* Priority Alert Override */}
              <section className="border border-amber-300/70 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <h3 className="text-sm font-semibold">
                      Priority Alert Override
                    </h3>
                  </div>
                  {state.ticker.priorityAlert && (
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-rose-600 text-white">
                      Override Active
                    </span>
                  )}
                </div>

                <p className="text-xs text-amber-800 dark:text-amber-200/80">
                  Temporarily replaces the scrolling marquee with a high-contrast urgent banner (e.g. &ldquo;COMMUNION SERVICE BEGINNING SHORTLY&rdquo;).
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={alertDraft}
                    onChange={(e) => setAlertDraft(e.target.value)}
                    maxLength={180}
                    placeholder="Enter urgent alert banner text..."
                    className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-amber-900 dark:text-amber-200 px-2 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={alertFlashing}
                      onChange={(e) => setAlertFlashing(e.target.checked)}
                      className="rounded border-amber-400"
                    />
                    <span>Flashing</span>
                  </label>
                  <button
                    type="button"
                    disabled={!alertDraft.trim()}
                    onClick={() =>
                      onUpdateTicker({
                        enabled: true,
                        priorityAlert: alertDraft.trim(),
                        priorityAlertFlashing: alertFlashing,
                      })
                    }
                    className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Push Alert</span>
                  </button>
                  {state.ticker.priorityAlert && (
                    <button
                      type="button"
                      onClick={() => {
                        setAlertDraft('');
                        onUpdateTicker({priorityAlert: ''});
                      }}
                      className="px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg whitespace-nowrap"
                    >
                      Clear Alert
                    </button>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: VOICE NOTES / READY TO AIR QUEUE & LIVE AUDIO WAVEFORM  */}
          {/* ============================================================== */}
          {activeTab === 'voice' && (
            <div className="space-y-5">
              {/* Active On Air Voice Card Controller */}
              {state.activeVoiceOnAir && (
                <section className="border-2 border-rose-500/60 bg-rose-50/70 dark:bg-rose-950/30 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                          Now Playing On Air · {state.activeVoiceOnAir.senderName}
                        </div>
                        <div className="text-[11px] text-rose-600 dark:text-rose-400">
                          Audio waveform card is live on the overlay and auto-hides when playback ends.
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onStopVoiceOnAir}
                      className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-lg flex items-center gap-1.5"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop &amp; Hide On Air</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        Live Caption / Transcription Subtitle (Visible on Air)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSpeechDictation(
                            'active-on-air',
                            (text) => onUpdateVoiceOnAirCaption(text),
                            state.activeVoiceOnAir?.caption || '',
                          )
                        }
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md flex items-center gap-1 ${
                          dictatingTarget === 'active-on-air'
                            ? 'bg-rose-600 text-white'
                            : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <Mic className="w-3 h-3" />
                        <span>
                          {dictatingTarget === 'active-on-air'
                            ? 'Stop Dictation'
                            : 'Dictate Live Caption'}
                        </span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={state.activeVoiceOnAir.caption}
                      onChange={(e) => onUpdateVoiceOnAirCaption(e.target.value)}
                      placeholder="Type or dictate live caption text while voice note plays..."
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </section>
              )}

              {/* Add Voice Note Directly (Record / Upload) */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-3.5 shadow-sm dark:shadow-none">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Add Audio Clip or Record Studio Voice Note
                  </h2>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    You can also push any voice note from the{' '}
                    <span className="font-extrabold text-slate-900 dark:text-white">CHAT</span> tab directly into this Ready to Air queue.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={audioClipSender}
                    onChange={(e) => setAudioClipSender(e.target.value)}
                    placeholder="Caller / Sender Name"
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={audioClipCaption}
                    onChange={(e) => setAudioClipCaption(e.target.value)}
                    placeholder="Optional caption / transcript..."
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <input
                  ref={audioUploadRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void handleAudioFileUpload(f);
                  }}
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  {isRecording ? (
                    <button
                      type="button"
                      onClick={stopStudioRecording}
                      className="px-4 py-2 text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white rounded-lg flex items-center gap-2"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop &amp; Queue ({recordingSec}s)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={audioBusy}
                      onClick={() => void startStudioRecording()}
                      className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white rounded-lg flex items-center gap-1.5"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>Record Voice Note</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={audioBusy}
                    onClick={() => audioUploadRef.current?.click()}
                    className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{audioBusy ? 'Uploading...' : 'Upload Audio File'}</span>
                  </button>
                </div>

                {audioError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {audioError}
                  </p>
                )}
              </section>

              {/* Private "Ready to Air" Producer Queue */}
              <section className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                      Private &ldquo;Ready to Air&rdquo; Queue ({state.voiceQueue.length})
                    </h2>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Preview audio privately and prepare captions before triggering On Air.
                    </p>
                  </div>
                </div>

                {state.voiceQueue.length === 0 ? (
                  <div className="py-10 text-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 space-y-1.5">
                    <Volume2 className="w-6 h-6 text-slate-500 dark:text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      No voice notes queued yet
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Record or upload an audio clip above, or click &ldquo;Queue On Air&rdquo; on any voice note in Chat.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {state.voiceQueue.map((item) => {
                      const isPlayingThis =
                        state.activeVoiceOnAir?.id === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-xl border-2 space-y-3 ${
                            isPlayingThis
                              ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20'
                              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                {item.senderName.slice(0, 1).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                  {item.senderName}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono font-bold">
                                  {Math.floor(item.durationSec / 60)}:
                                  {String(item.durationSec % 60).padStart(2, '0')}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isPlayingThis ? (
                                <button
                                  type="button"
                                  onClick={onStopVoiceOnAir}
                                  className="px-3.5 py-1.5 text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white rounded-lg flex items-center gap-1.5"
                                >
                                  <Square className="w-3 h-3 fill-current" />
                                  <span>Stop On Air</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onStartVoiceOnAir({
                                      id: item.id,
                                      senderName: item.senderName,
                                      senderAvatar: item.senderAvatar,
                                      audioUrl: item.audioUrl,
                                      durationSec: item.durationSec,
                                      caption: item.caption || '',
                                      startedAt: Date.now(),
                                      playing: true,
                                    })
                                  }
                                  className="px-3.5 py-1.5 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center gap-1.5"
                                >
                                  <Radio className="w-3.5 h-3.5" />
                                  <span>Play On Air</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onRemoveVoiceQueueItem(item.id)}
                                title="Remove from queue"
                                className="p-1.5 text-slate-500 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Private Producer Preview Player */}
                          <audio
                            controls
                            src={item.audioUrl}
                            preload="metadata"
                            className="w-full h-9"
                          />

                          {/* Caption / Transcription Field */}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={item.caption || ''}
                              onChange={(e) =>
                                onUpdateVoiceQueueCaption(item.id, e.target.value)
                              }
                              placeholder="Optional live caption / transcription to display On Air..."
                              className="flex-1 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                toggleSpeechDictation(
                                  `queue-${item.id}`,
                                  (text) =>
                                    onUpdateVoiceQueueCaption(item.id, text),
                                  item.caption || '',
                                )
                              }
                              title="Dictate caption using browser Speech API"
                              className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border flex items-center gap-1 shrink-0 ${
                                dictatingTarget === `queue-${item.id}`
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              <Mic className="w-3 h-3" />
                              <span>
                                {dictatingTarget === `queue-${item.id}`
                                  ? 'Stop'
                                  : 'Dictate'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* RIGHT STICKY 16:9 TRANSPARENT / DARK / LIGHT LIVE MONITOR */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
          <ScaledPreview
            state={state}
            onClearFeatured={() => {
              onClearFeatured();
              onUpdateModularLowerThird({visible: false});
              onStopVoiceOnAir();
            }}
            onChangeRatio={onChangeRatio}
          />

          <div className="border-2 border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#111827] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="font-semibold text-slate-700 dark:text-slate-200">
              <span className="font-extrabold text-slate-950 dark:text-white">
                OBS / StreamYard Output:
              </span>{' '}
              Pure transparent canvas ({state.featuredConfig.aspectRatio}, 1080p/4K ready).
            </div>
            <span className="font-mono font-extrabold text-[11px] text-emerald-600 dark:text-emerald-400 shrink-0">
              {cfg.visible ? 'LOWER THIRD LIVE' : 'STANDBY'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
