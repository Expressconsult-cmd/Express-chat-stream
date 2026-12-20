import {
  Check,
  Copy,
  Download,
  FileText,
  Hash,
  KeyRound,
  Link2,
  LogOut,
  MessageSquarePlus,
  Mic,
  Paperclip,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Reply,
  Search,
  Send,
  Settings2,
  Smile,
  Square,
  Sticker,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  buildInviteShareLink,
  extractPasscodeFromInput,
  extractThreadIdFromInput,
  useDirectChat,
} from '../hooks/useDirectChat';
import {
  CHAT_STICKERS,
  EMOJI_GROUPS,
  QUICK_REACTIONS,
  StickerGraphic,
} from '../lib/chatStickers';
import type {
  ChatThread,
  ChatThreadMessage,
  ChatThreadType,
} from '../types/chat';
import type {VoiceNoteQueueItem} from '../types/stream';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const mins = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

function formatTimestamp(ts: unknown): string {
  if (!ts) return '';
  let ms = 0;
  if (typeof ts === 'number') ms = ts;
  else if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    ms = Number((ts as {toMillis: () => number}).toMillis()) || 0;
  }
  if (!ms) return '';
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  }
  return d.toLocaleDateString([], {month: 'short', day: 'numeric'});
}

function resolveThreadDisplayName(thread: ChatThread, myUid: string): string {
  if (thread.type === 'group') return thread.title;
  const otherUid = thread.memberUids.find((id) => id !== myUid);
  if (otherUid && thread.memberNames?.[otherUid]) {
    return thread.memberNames[otherUid];
  }
  return thread.title || 'Direct Chat';
}

function renderSafeMessageText(text: string, isMine: boolean): React.ReactNode {
  const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
  const parts = text.split(urlRegex);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (part.startsWith('https://') || part.startsWith('http://')) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline break-all ${
            isMine
              ? 'text-blue-100 hover:text-white'
              : 'text-blue-600 dark:text-blue-400 hover:underline'
          }`}
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function VoiceNotePlayer({
  url,
  durationSec,
  isMine,
}: {
  url: string;
  durationSec: number;
  isMine: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [totalSec, setTotalSec] = useState(durationSec || 0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentSec(audio.currentTime || 0);
    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setTotalSec(audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrentSec(0);
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const pct = totalSec > 0 ? Math.min(100, (currentSec / totalSec) * 100) : 0;

  return (
    <div className="flex items-center gap-3 min-w-[220px] max-w-[280px] py-1">
      <audio ref={audioRef} src={url} preload="metadata" />
      <button
        type="button"
        onClick={() => void togglePlay()}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
          isMine
            ? 'bg-white/20 hover:bg-white/30 text-white'
            : 'bg-blue-600 hover:bg-blue-500 text-white'
        }`}
      >
        {playing ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4 ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div
          onClick={(e) => {
            const audio = audioRef.current;
            if (!audio || !totalSec) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(
              0,
              Math.min(1, (e.clientX - rect.left) / rect.width),
            );
            audio.currentTime = ratio * totalSec;
            setCurrentSec(audio.currentTime);
          }}
          className={`h-2 rounded-full overflow-hidden cursor-pointer ${
            isMine ? 'bg-white/25' : 'bg-slate-200 dark:bg-slate-700'
          }`}
        >
          <div
            style={{width: `${pct}%`}}
            className={`h-full rounded-full transition-all duration-100 ${
              isMine ? 'bg-white' : 'bg-blue-600 dark:bg-blue-400'
            }`}
          />
        </div>
        <div
          className={`flex items-center justify-between text-[11px] font-mono tabular-nums ${
            isMine ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span>{playing ? formatDuration(currentSec) : 'Voice note'}</span>
          <span>{formatDuration(totalSec || durationSec)}</span>
        </div>
      </div>
    </div>
  );
}

type DirectChatState = ReturnType<typeof useDirectChat>;

export function ChatView({
  chat,
  initialJoinTarget,
  initialPasscode,
  onClearInitialJoin,
  onQueueVoiceNoteForAir,
}: {
  chat: DirectChatState;
  initialJoinTarget?: string | null;
  initialPasscode?: string | null;
  onClearInitialJoin?: () => void;
  onQueueVoiceNoteForAir?: (item: VoiceNoteQueueItem) => void;
}) {
  const {
    uid,
    isGuestMode,
    isVerifiedFirebaseUser,
    displayName,
    threads,
    threadsLoaded,
    activeThreadId,
    setActiveThreadId,
    activeThread,
    messages,
    members,
    messagesLoading,
    unreadByThread,
    soundEnabled,
    toggleSound,
    createThread,
    joinWithPasscode,
    uploadChatMedia,
    sendMessage,
    toggleReaction,
    deleteMessage,
    updateThreadSettings,
    toggleMuteThread,
    leaveOrDeleteThread,
    removeThreadMember,
  } = chat;

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);

  // Composer states
  const [textDraft, setTextDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatThreadMessage | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [uploadingLabel, setUploadingLabel] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [queuedVoiceId, setQueuedVoiceId] = useState<string | null>(null);

  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);
  const cancelRecordFlagRef = useRef(false);

  // Share & Modals
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInviteBundle, setCopiedInviteBundle] = useState(false);
  const [showDetailsDrawer, setShowDetailsDrawer] = useState(false);
  const [groupTitleEdit, setGroupTitleEdit] = useState('');
  const [passcodeEdit, setPasscodeEdit] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    name: string;
  } | null>(null);

  // New Chat Modal
  const [newChatModal, setNewChatModal] = useState(false);
  const [newChatType, setNewChatType] = useState<ChatThreadType>('direct');
  const [newChatTitle, setNewChatTitle] = useState('');
  const [newChatDesc, setNewChatDesc] = useState('');
  const [newChatPasscode, setNewChatPasscode] = useState('');
  const [newChatBusy, setNewChatBusy] = useState(false);
  const [newChatError, setNewChatError] = useState<string | null>(null);

  // Quiet Inline Footer Join Bar States (unobtrusive bar tucked below the chat)
  const [footerLinkInput, setFooterLinkInput] = useState(
    () => initialJoinTarget || '',
  );
  const [footerPasscodeInput, setFooterPasscodeInput] = useState(
    () => initialPasscode || '',
  );
  const [footerNameInput, setFooterNameInput] = useState(() =>
    isGuestMode ? displayName : '',
  );
  const [footerJoinBusy, setFooterJoinBusy] = useState(false);
  const [footerJoinStatus, setFooterJoinStatus] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const footerPasscodeRef = useRef<HTMLInputElement | null>(null);

  // Sync URL prefill into the quiet footer join bar without interrupting the active chat
  useEffect(() => {
    if (!initialJoinTarget && !initialPasscode) return;
    if (initialJoinTarget) setFooterLinkInput(initialJoinTarget);
    if (initialPasscode) setFooterPasscodeInput(initialPasscode);
    setFooterJoinStatus({
      tone: 'ok',
      text: initialJoinTarget
        ? 'Invite link ready below — enter the passcode to connect.'
        : 'Passcode prefilled below — press Join to connect.',
    });
    footerPasscodeRef.current?.focus();
    onClearInitialJoin?.();
  }, [initialJoinTarget, initialPasscode, onClearInitialJoin]);

  // Keep title & passcode editor synced with active thread
  useEffect(() => {
    setGroupTitleEdit(activeThread?.title || '');
    setPasscodeEdit(activeThread?.inviteCode || '');
    setSettingsMsg(null);
    setReplyTo(null);
    setReactionTargetId(null);
    setShowEmojiPicker(false);
    setShowStickerPicker(false);
  }, [activeThread?.id, activeThread?.title, activeThread?.inviteCode]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages.length, activeThread?.id]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (recordStreamRef.current) {
        recordStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      const label = resolveThreadDisplayName(t, uid).toLowerCase();
      return (
        label.includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.inviteCode.toLowerCase().includes(q) ||
        t.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [threads, searchQuery, uid]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyInviteLink = async (threadId: string) => {
    try {
      await navigator.clipboard.writeText(buildInviteShareLink(threadId));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyInviteBundle = async (thread: ChatThread) => {
    const link = buildInviteShareLink(thread.id);
    const text = `Join my StreamChat ${thread.type === 'group' ? 'group' : 'direct'} chat "${resolveThreadDisplayName(thread, uid)}":\nLink: ${link}\nPasscode: ${thread.inviteCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedInviteBundle(true);
      setTimeout(() => setCopiedInviteBundle(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewChatBusy(true);
    setNewChatError(null);
    try {
      await createThread({
        type: newChatType,
        title: newChatTitle,
        description: newChatDesc,
        passcode: newChatPasscode,
      });
      setNewChatModal(false);
      setNewChatTitle('');
      setNewChatDesc('');
      setNewChatPasscode('');
      setMobileShowThread(true);
    } catch (err) {
      setNewChatError(
        err instanceof Error ? err.message : 'Unable to create chat.',
      );
    } finally {
      setNewChatBusy(false);
    }
  };

  const handleFooterJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLink = footerLinkInput.trim();
    const rawPass = footerPasscodeInput.trim();

    const parsedThreadId = extractThreadIdFromInput(rawLink);
    const parsedPasscode = extractPasscodeFromInput(
      rawPass || (!parsedThreadId ? rawLink : ''),
    );

    if (parsedPasscode.length < 4) {
      setFooterJoinStatus({
        tone: 'err',
        text: 'Enter a valid chat passcode (4+ letters or numbers).',
      });
      return;
    }

    setFooterJoinBusy(true);
    setFooterJoinStatus(null);
    try {
      const joined = await joinWithPasscode({
        threadIdOrLink: parsedThreadId || rawLink,
        passcode: parsedPasscode,
        guestDisplayName: isGuestMode
          ? footerNameInput.trim() || displayName
          : undefined,
      });
      setFooterLinkInput('');
      setFooterPasscodeInput('');
      setMobileShowThread(true);
      setFooterJoinStatus({
        tone: 'ok',
        text: `Joined "${joined.thread.title}"`,
      });
    } catch (err) {
      setFooterJoinStatus({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Could not join chat.',
      });
    } finally {
      setFooterJoinBusy(false);
    }
  };

  const handleSendText = async () => {
    if (!activeThread || sending) return;
    const trimmed = textDraft.trim();
    if (!trimmed) return;
    setSending(true);
    setChatError(null);
    const currentReply = replyTo;
    setTextDraft('');
    setReplyTo(null);
    setShowEmojiPicker(false);
    try {
      await sendMessage(activeThread.id, {
        kind: 'text',
        text: trimmed,
        replyTo: currentReply,
      });
    } catch (err) {
      setTextDraft(trimmed);
      setChatError(
        err instanceof Error ? err.message : 'Failed to send message.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendSticker = async (stickerId: string, stickerLabel: string) => {
    if (!activeThread || sending) return;
    setShowStickerPicker(false);
    setSending(true);
    setChatError(null);
    const currentReply = replyTo;
    setReplyTo(null);
    try {
      await sendMessage(activeThread.id, {
        kind: 'sticker',
        stickerId,
        stickerLabel,
        replyTo: currentReply,
      });
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Failed to send sticker.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleUploadAndSendFile = useCallback(
    async (file: File) => {
      if (!activeThread) return;
      if (file.size > 15 * 1024 * 1024) {
        setChatError('Please choose a file that is 15 MB or smaller.');
        return;
      }
      setUploadingLabel(file.name);
      setChatError(null);
      const currentReply = replyTo;
      setReplyTo(null);
      try {
        const uploaded = await uploadChatMedia(
          file,
          file.name,
          file.type || 'application/octet-stream',
          activeThread.id,
        );
        await sendMessage(activeThread.id, {
          kind: 'file',
          text: textDraft.trim(),
          attachmentUrl: uploaded.url,
          attachmentName: uploaded.name,
          attachmentMime: uploaded.mime,
          attachmentSize: uploaded.size,
          replyTo: currentReply,
        });
        setTextDraft('');
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : 'File upload failed.',
        );
      } finally {
        setUploadingLabel(null);
      }
    },
    [activeThread, replyTo, textDraft, uploadChatMedia, sendMessage],
  );

  const startVoiceRecording = async () => {
    if (!activeThread || isRecording) return;
    setChatError(null);
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setChatError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      recordStreamRef.current = stream;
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
      recordChunksRef.current = [];
      cancelRecordFlagRef.current = false;
      recordStartRef.current = Date.now();
      setRecordingSec(0);
      setIsRecording(true);
      setShowEmojiPicker(false);
      setShowStickerPicker(false);

      recordTimerRef.current = window.setInterval(() => {
        setRecordingSec(Math.floor((Date.now() - recordStartRef.current) / 1000));
      }, 250);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        recordStreamRef.current = null;
        setIsRecording(false);

        if (cancelRecordFlagRef.current) {
          recordChunksRef.current = [];
          return;
        }

        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000),
        );
        const finalMime = recorder.mimeType || 'audio/webm';
        const ext = finalMime.includes('mp4')
          ? 'm4a'
          : finalMime.includes('ogg')
            ? 'ogg'
            : 'webm';
        const audioBlob = new Blob(recordChunksRef.current, {type: finalMime});
        recordChunksRef.current = [];

        if (audioBlob.size < 256) return;

        setUploadingLabel('voice note');
        try {
          const uploaded = await uploadChatMedia(
            audioBlob,
            `voice-note-${Date.now()}.${ext}`,
            finalMime,
            activeThread.id,
          );
          await sendMessage(activeThread.id, {
            kind: 'voice',
            attachmentUrl: uploaded.url,
            attachmentName: uploaded.name,
            attachmentMime: uploaded.mime,
            attachmentSize: uploaded.size,
            voiceDurationSec: durationSec,
            replyTo,
          });
          setReplyTo(null);
        } catch (err) {
          setChatError(
            err instanceof Error ? err.message : 'Failed to send voice note.',
          );
        } finally {
          setUploadingLabel(null);
        }
      };

      recorder.start(250);
    } catch {
      setChatError(
        'Microphone access was blocked. Allow microphone permission to record voice notes.',
      );
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = (cancel: boolean) => {
    cancelRecordFlagRef.current = cancel;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      setIsRecording(false);
    }
  };

  const activeTitle = activeThread
    ? resolveThreadDisplayName(activeThread, uid)
    : '';
  const activeIsCreator = Boolean(
    activeThread && activeThread.creatorUid === uid,
  );
  const activeMuted = Boolean(activeThread?.myMuted);

  return (
    <div className="space-y-2.5">
      {/* MAIN CHAT PANEL */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden shadow-sm dark:shadow-none h-[calc(100vh-255px)] min-h-[500px] flex">
        {/* LEFT CONVERSATION SIDEBAR */}
        <aside
          className={`w-full md:w-[310px] lg:w-[330px] border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 bg-slate-50/70 dark:bg-[#0E1420] ${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Direct &amp; Group Chat
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Link + passcode access · Voice, files &amp; stickers
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                title={
                  soundEnabled
                    ? 'Mute message alert chime'
                    : 'Unmute message alert chime'
                }
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>

            {isVerifiedFirebaseUser && (
              <button
                type="button"
                onClick={() => {
                  setNewChatType('direct');
                  setNewChatTitle('');
                  setNewChatPasscode('');
                  setNewChatError(null);
                  setNewChatModal(true);
                }}
                className="w-full px-3 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>New Direct or Group Chat</span>
              </button>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats or passcodes..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {!threadsLoaded ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-6 text-center space-y-2.5">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {searchQuery ? 'No matching chats found' : 'No conversations yet'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {isVerifiedFirebaseUser
                    ? 'Start a new chat above and share the link + passcode, or join another chat in the bar below.'
                    : 'Use the join bar below with a chat link and passcode to enter another conversation.'}
                </p>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = t.id === activeThreadId;
                const unread = unreadByThread[t.id] || 0;
                const muted = Boolean(t.myMuted);
                const name = resolveThreadDisplayName(t, uid);

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(t.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/35'
                        : 'hover:bg-slate-100/80 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-display font-bold text-sm ${
                        t.type === 'group'
                          ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                          : 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                      }`}
                    >
                      {t.type === 'group' ? (
                        <Users className="w-4 h-4" />
                      ) : (
                        name.slice(0, 1).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {name}
                        </span>
                        <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                          {formatTimestamp(t.lastMessageAt)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {t.lastMessagePreview}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {muted && (
                            <VolumeX className="w-3 h-3 text-slate-400" />
                          )}
                          {unread > 0 && (
                            <span className="px-1.5 py-0.5 min-w-[18px] text-center text-[10px] font-mono font-bold tabular-nums rounded-full bg-blue-600 text-white">
                              {unread > 99 ? '99+' : unread}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                        <span>
                          {t.type === 'group'
                            ? `Group · ${t.memberUids.length} members`
                            : `Direct · ${t.memberUids.length}/2`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Pass: {t.inviteCode}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT ACTIVE CONVERSATION AREA */}
        <section
          onDragOver={(e) => {
            if (!activeThread) return;
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const dropped = e.dataTransfer?.files?.[0];
            if (dropped && activeThread) {
              void handleUploadAndSendFile(dropped);
            }
          }}
          className={`flex-1 flex flex-col min-w-0 relative bg-white dark:bg-[#111827] ${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {dragActive && activeThread && (
            <div className="absolute inset-3 z-30 rounded-xl border-2 border-dashed border-blue-500 bg-blue-50/90 dark:bg-blue-950/85 flex flex-col items-center justify-center gap-2 pointer-events-none">
              <Paperclip className="w-8 h-8 text-blue-600 dark:text-blue-300" />
              <p className="text-sm font-semibold text-blue-900 dark:text-white">
                Drop file to send to {activeTitle}
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-200">
                Images, audio, video, PDFs &amp; docs up to 15 MB
              </p>
            </div>
          )}

          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Users className="w-7 h-7" />
              </div>
              <div className="max-w-md space-y-2">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Direct &amp; Group Messaging
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Start a 1-on-1 direct chat or group room, share the link and passcode so anyone can join without signing in, or use the footer bar below to join another chat.
                </p>
              </div>
              {isVerifiedFirebaseUser && (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewChatType('direct');
                      setNewChatModal(true);
                    }}
                    className="px-4 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Start Direct Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewChatType('group');
                      setNewChatModal(true);
                    }}
                    className="px-4 py-2.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Create Group Chat</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <header className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827]">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="md:hidden px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                  >
                    Back
                  </button>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-display font-bold text-sm ${
                      activeThread.type === 'group'
                        ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                        : 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    {activeThread.type === 'group' ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      activeTitle.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                      {activeTitle}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {activeThread.type === 'group'
                        ? `Group · ${activeThread.memberUids.length}/${activeThread.maxMembers} members`
                        : activeThread.memberUids.length === 1
                          ? 'Direct 1-on-1 · Share link + passcode to connect'
                          : 'Direct 1-on-1 connected'}
                      {activeThread.description
                        ? ` · ${activeThread.description}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(activeThread.inviteCode)}
                    className="px-2.5 py-1.5 text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg transition-colors flex items-center gap-1.5"
                    title="Copy passcode"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    )}
                    <span>{activeThread.inviteCode}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyInviteLink(activeThread.id)}
                    className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyInviteBundle(activeThread)}
                    className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedInviteBundle ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Invite Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Share Link + Passcode</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDetailsDrawer((v) => !v)}
                    className={`p-2 rounded-lg border transition-colors ${
                      showDetailsDrawer
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Room details & passcode settings"
                  >
                    <Settings2 className="w-4 h-4" />
                  </button>
                </div>
              </header>

              {/* Quick Invite Callout when creator is waiting */}
              {activeThread.memberUids.length === 1 && (
                <div className="px-5 py-2.5 bg-blue-50/80 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <p className="text-blue-900 dark:text-blue-200">
                    Anyone with the link can join without signing in using passcode{' '}
                    <span className="font-mono font-bold">
                      {activeThread.inviteCode}
                    </span>
                    . You can also send notes or files to yourself here anytime.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyInviteBundle(activeThread)}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-500 transition-colors shrink-0"
                  >
                    {copiedInviteBundle ? 'Copied!' : 'Copy Invite'}
                  </button>
                </div>
              )}

              {/* Main Body + Optional Members & Settings Drawer */}
              <div className="flex-1 flex min-h-0">
                <div className="flex-1 flex flex-col min-w-0">
                  <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                    {messagesLoading && messages.length === 0 ? (
                      <div className="space-y-3 py-4">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className="h-14 w-2/3 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                          />
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-12 text-center space-y-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          Start the conversation
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Send a message, emoji, custom sticker, file, or voice note below.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMine = msg.senderUid === uid;
                        const isImage =
                          msg.kind === 'file' &&
                          msg.attachmentMime.startsWith('image/');
                        const isAudioFile =
                          msg.kind === 'file' &&
                          msg.attachmentMime.startsWith('audio/');
                        const isVideoFile =
                          msg.kind === 'file' &&
                          msg.attachmentMime.startsWith('video/');
                        const reactionEntries = Object.entries(
                          msg.reactions || {},
                        ).filter(
                          ([, users]) => Array.isArray(users) && users.length > 0,
                        );

                        return (
                          <div
                            key={msg.id}
                            className={`group flex items-end gap-2.5 ${
                              isMine ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            {!isMine && (
                              <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-bold shrink-0">
                                {msg.senderName.slice(0, 1).toUpperCase()}
                              </div>
                            )}

                            <div
                              className={`flex flex-col max-w-[78%] sm:max-w-[68%] ${
                                isMine ? 'items-end' : 'items-start'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {!isMine && (
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {msg.senderName}
                                  </span>
                                )}
                                <span className="font-mono tabular-nums text-[10px]">
                                  {formatTimestamp(msg.createdAt)}
                                </span>
                              </div>

                              <div className="relative flex items-center gap-1.5">
                                {isMine && !msg.deleted && (
                                  <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReactionTargetId(
                                          reactionTargetId === msg.id
                                            ? null
                                            : msg.id,
                                        )
                                      }
                                      title="React"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Smile className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReplyTo(msg)}
                                      title="Reply"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Reply className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void deleteMessage(
                                          activeThread.id,
                                          msg.id,
                                        )
                                      }
                                      title="Delete message"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}

                                <div
                                  className={
                                    msg.kind === 'sticker' ||
                                    (msg.kind === 'emoji' &&
                                      !msg.replyToPreview &&
                                      !msg.deleted)
                                      ? ''
                                      : `rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                                          msg.deleted
                                            ? 'border border-slate-200 dark:border-slate-700 text-slate-400 italic text-xs'
                                            : isMine
                                              ? 'bg-blue-600 text-white'
                                              : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                                        }`
                                  }
                                >
                                  {msg.replyToPreview && !msg.deleted && (
                                    <div
                                      className={`mb-2 px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                        isMine
                                          ? 'bg-blue-700/60 border-blue-400/30 text-blue-100'
                                          : 'bg-white/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {msg.replyToPreview}
                                    </div>
                                  )}

                                  {msg.deleted ? (
                                    <span>Message deleted</span>
                                  ) : msg.kind === 'sticker' ? (
                                    <StickerGraphic
                                      stickerId={msg.stickerId}
                                      fallbackLabel={msg.stickerLabel}
                                    />
                                  ) : msg.kind === 'emoji' ? (
                                    <div className="text-4xl leading-tight py-1 select-text">
                                      {msg.text}
                                    </div>
                                  ) : msg.kind === 'voice' ? (
                                    <div className="space-y-1.5">
                                      <VoiceNotePlayer
                                        url={msg.attachmentUrl}
                                        durationSec={msg.voiceDurationSec}
                                        isMine={isMine}
                                      />
                                      {onQueueVoiceNoteForAir && msg.attachmentUrl && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onQueueVoiceNoteForAir({
                                              id: `chat-${msg.id}`,
                                              senderName: msg.senderName,
                                              audioUrl: msg.attachmentUrl,
                                              durationSec: msg.voiceDurationSec || 12,
                                              caption: msg.text || '',
                                              addedAt: Date.now(),
                                            });
                                            setQueuedVoiceId(msg.id);
                                            setTimeout(() => setQueuedVoiceId((cur) => (cur === msg.id ? null : cur)), 2000);
                                          }}
                                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                                            isMine
                                              ? 'bg-white/20 hover:bg-white/30 text-white'
                                              : 'bg-blue-600 hover:bg-blue-500 text-white'
                                          }`}
                                        >
                                          <Radio className="w-3 h-3" />
                                          <span>
                                            {queuedVoiceId === msg.id
                                              ? 'Queued Ready to Air!'
                                              : 'Queue On Air'}
                                          </span>
                                        </button>
                                      )}
                                    </div>
                                  ) : msg.kind === 'file' ? (
                                    <div className="space-y-2">
                                      {isImage ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setLightboxImage({
                                              url: msg.attachmentUrl,
                                              name: msg.attachmentName,
                                            })
                                          }
                                          className="block rounded-xl overflow-hidden max-w-[280px] border border-black/10 dark:border-white/10"
                                        >
                                          <img
                                            src={msg.attachmentUrl}
                                            alt={msg.attachmentName}
                                            referrerPolicy="no-referrer"
                                            className="max-h-60 w-auto object-cover"
                                          />
                                        </button>
                                      ) : isVideoFile ? (
                                        <video
                                          src={msg.attachmentUrl}
                                          controls
                                          className="max-w-[300px] max-h-60 rounded-xl bg-black"
                                        />
                                      ) : isAudioFile ? (
                                        <div className="space-y-1.5">
                                          <VoiceNotePlayer
                                            url={msg.attachmentUrl}
                                            durationSec={msg.voiceDurationSec}
                                            isMine={isMine}
                                          />
                                          {onQueueVoiceNoteForAir && msg.attachmentUrl && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                onQueueVoiceNoteForAir({
                                                  id: `chat-${msg.id}`,
                                                  senderName: msg.senderName,
                                                  audioUrl: msg.attachmentUrl,
                                                  durationSec: msg.voiceDurationSec || 15,
                                                  caption: msg.text || msg.attachmentName || '',
                                                  addedAt: Date.now(),
                                                });
                                                setQueuedVoiceId(msg.id);
                                                setTimeout(() => setQueuedVoiceId((cur) => (cur === msg.id ? null : cur)), 2000);
                                              }}
                                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg flex items-center gap-1.5 transition-colors ${
                                                isMine
                                                  ? 'bg-white/20 hover:bg-white/30 text-white'
                                                  : 'bg-blue-600 hover:bg-blue-500 text-white'
                                              }`}
                                            >
                                              <Radio className="w-3 h-3" />
                                              <span>
                                                {queuedVoiceId === msg.id
                                                  ? 'Queued Ready to Air!'
                                                  : 'Queue On Air'}
                                              </span>
                                            </button>
                                          )}
                                        </div>
                                      ) : (
                                        <a
                                          href={`${msg.attachmentUrl}?download=1`}
                                          download={msg.attachmentName}
                                          className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors min-w-[210px] ${
                                            isMine
                                              ? 'bg-blue-700/50 border-blue-400/30 hover:bg-blue-700/70 text-white'
                                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100'
                                          }`}
                                        >
                                          <FileText className="w-5 h-5 shrink-0" />
                                          <div className="min-w-0 flex-1">
                                            <div className="text-xs font-semibold truncate">
                                              {msg.attachmentName}
                                            </div>
                                            <div className="text-[10px] font-mono opacity-80">
                                              {formatBytes(msg.attachmentSize)}
                                            </div>
                                          </div>
                                          <Download className="w-4 h-4 shrink-0" />
                                        </a>
                                      )}
                                      {msg.text && (
                                        <p className="text-sm whitespace-pre-wrap break-words">
                                          {renderSafeMessageText(
                                            msg.text,
                                            isMine,
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <p className="whitespace-pre-wrap break-words">
                                      {renderSafeMessageText(msg.text, isMine)}
                                    </p>
                                  )}
                                </div>

                                {!isMine && !msg.deleted && (
                                  <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setReactionTargetId(
                                          reactionTargetId === msg.id
                                            ? null
                                            : msg.id,
                                        )
                                      }
                                      title="React"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Smile className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReplyTo(msg)}
                                      title="Reply"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Reply className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {reactionTargetId === msg.id && (
                                <div className="mt-1 flex items-center gap-1 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg z-10">
                                  {QUICK_REACTIONS.map((em) => (
                                    <button
                                      key={em}
                                      type="button"
                                      onClick={() => {
                                        setReactionTargetId(null);
                                        void toggleReaction(
                                          activeThread.id,
                                          msg,
                                          em,
                                        );
                                      }}
                                      className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-base transition-transform hover:scale-110"
                                    >
                                      {em}
                                    </button>
                                  ))}
                                </div>
                              )}

                              {reactionEntries.length > 0 && (
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  {reactionEntries.map(([em, users]) => {
                                    const reacted = users.includes(uid);
                                    return (
                                      <button
                                        key={em}
                                        type="button"
                                        onClick={() =>
                                          void toggleReaction(
                                            activeThread.id,
                                            msg,
                                            em,
                                          )
                                        }
                                        className={`px-2 py-0.5 rounded-lg text-[11px] font-mono border flex items-center gap-1 transition-colors ${
                                          reacted
                                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-200'
                                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                                        }`}
                                      >
                                        <span>{em}</span>
                                        <span>{users.length}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Composer Area */}
                  <div className="border-t border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50/70 dark:bg-[#0E1420] relative">
                    {chatError && (
                      <div className="mb-2.5 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2">
                        <span>{chatError}</span>
                        <button
                          type="button"
                          onClick={() => setChatError(null)}
                          className="p-0.5 hover:opacity-75"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {uploadingLabel && (
                      <div className="mb-2.5 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-200">
                        Uploading {uploadingLabel}...
                      </div>
                    )}

                    {replyTo && (
                      <div className="mb-2.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 truncate text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Replying to {replyTo.senderName}:{' '}
                          </span>
                          {replyTo.text ||
                            replyTo.stickerLabel ||
                            replyTo.attachmentName ||
                            replyTo.kind}
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyTo(null)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {showEmojiPicker && (
                      <div className="absolute bottom-full left-3.5 mb-2 w-80 max-w-[calc(100%-28px)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-xl p-3 z-20 max-h-64 overflow-y-auto space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            Emojis
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowEmojiPicker(false)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {EMOJI_GROUPS.map((group) => (
                          <div key={group.label} className="space-y-1.5">
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {group.label}
                            </div>
                            <div className="grid grid-cols-8 gap-1">
                              {group.emojis.map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() =>
                                    setTextDraft((prev) => prev + em)
                                  }
                                  className="h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-lg flex items-center justify-center transition-transform hover:scale-110"
                                >
                                  {em}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {showStickerPicker && (
                      <div className="absolute bottom-full left-3.5 mb-2 w-96 max-w-[calc(100%-28px)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-xl p-3.5 z-20 max-h-80 overflow-y-auto space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            Studio Stickers (Click to send)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowStickerPicker(false)}
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-4 gap-2.5">
                          {CHAT_STICKERS.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                void handleSendSticker(st.id, st.label)
                              }
                              className="flex items-center justify-center rounded-xl hover:scale-105 transition-transform"
                            >
                              <StickerGraphic stickerId={st.id} compact />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleUploadAndSendFile(f);
                      }}
                    />

                    {isRecording ? (
                      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                          <span className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                            Recording voice note
                          </span>
                          <span className="text-xs font-mono tabular-nums text-rose-700 dark:text-rose-300">
                            {formatDuration(recordingSec)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => stopVoiceRecording(true)}
                            className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => stopVoiceRecording(false)}
                            className="px-3.5 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg flex items-center gap-1.5"
                          >
                            <Square className="w-3 h-3 fill-current" />
                            <span>Send Voice Note</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-end gap-2">
                        <div className="flex items-center gap-1 shrink-0 pb-0.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            title="Attach file, image, video, or audio"
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Paperclip className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowStickerPicker(false);
                              setShowEmojiPicker((v) => !v);
                            }}
                            title="Emoji picker"
                            className={`p-2 rounded-lg transition-colors ${
                              showEmojiPicker
                                ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Smile className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowEmojiPicker(false);
                              setShowStickerPicker((v) => !v);
                            }}
                            title="Send sticker"
                            className={`p-2 rounded-lg transition-colors ${
                              showStickerPicker
                                ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Sticker className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void startVoiceRecording()}
                            title="Record voice note"
                            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Mic className="w-4 h-4" />
                          </button>
                        </div>

                        <textarea
                          rows={1}
                          value={textDraft}
                          onChange={(e) => setTextDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              void handleSendText();
                            }
                          }}
                          placeholder={`Message ${activeTitle}...`}
                          className="flex-1 resize-none px-3.5 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 max-h-32"
                        />

                        <button
                          type="button"
                          disabled={sending || !textDraft.trim()}
                          onClick={() => void handleSendText()}
                          className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white rounded-xl transition-colors flex items-center gap-1.5 shrink-0 h-9"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Thread Details & Members Drawer */}
                {showDetailsDrawer && (
                  <aside className="w-72 border-l border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E1420] p-4 overflow-y-auto space-y-5 shrink-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Room Details
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowDetailsDrawer(false)}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Invite Share Box */}
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        Share Link &amp; Passcode
                      </div>
                      <div className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-sm font-bold text-center tracking-widest text-slate-900 dark:text-white">
                        {activeThread.inviteCode}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyCode(activeThread.inviteCode)
                          }
                          className="px-2.5 py-1.5 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg"
                        >
                          {copiedCode ? 'Copied!' : 'Copy Passcode'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyInviteLink(activeThread.id)
                          }
                          className="px-2.5 py-1.5 text-[11px] font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg"
                        >
                          {copiedLink ? 'Copied!' : 'Copy Link'}
                        </button>
                      </div>

                      {activeIsCreator && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                          <label className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                            <span>Allow joining via link</span>
                            <input
                              type="checkbox"
                              checked={activeThread.inviteEnabled}
                              onChange={(e) =>
                                void updateThreadSettings(activeThread, {
                                  inviteEnabled: e.target.checked,
                                })
                              }
                              className="rounded border-slate-300 dark:border-slate-700"
                            />
                          </label>

                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setSettingsMsg(null);
                              try {
                                await updateThreadSettings(activeThread, {
                                  passcode: passcodeEdit,
                                });
                                setSettingsMsg('Passcode updated');
                              } catch (err) {
                                setSettingsMsg(
                                  err instanceof Error
                                    ? err.message
                                    : 'Invalid passcode',
                                );
                              }
                            }}
                            className="space-y-1.5"
                          >
                            <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                              Customize Passcode
                            </label>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={passcodeEdit}
                                onChange={(e) =>
                                  setPasscodeEdit(e.target.value.toUpperCase())
                                }
                                maxLength={16}
                                className="flex-1 min-w-0 px-2 py-1 text-xs font-mono uppercase bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                              />
                              <button
                                type="submit"
                                className="px-2 py-1 text-[11px] font-medium bg-slate-800 dark:bg-slate-700 text-white rounded-lg"
                              >
                                Set
                              </button>
                            </div>
                          </form>

                          <button
                            type="button"
                            onClick={() =>
                              void updateThreadSettings(activeThread, {
                                regeneratePasscode: true,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg flex items-center justify-center gap-1.5"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Randomize Passcode</span>
                          </button>

                          {settingsMsg && (
                            <p className="text-[11px] text-blue-600 dark:text-blue-400">
                              {settingsMsg}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {activeIsCreator && activeThread.type === 'group' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void updateThreadSettings(activeThread, {
                            title: groupTitleEdit,
                          });
                        }}
                        className="space-y-2"
                      >
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Group Name
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={groupTitleEdit}
                            onChange={(e) => setGroupTitleEdit(e.target.value)}
                            maxLength={80}
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                          <button
                            type="submit"
                            className="px-2.5 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg"
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Members List */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Members ({members.length})
                      </div>
                      <div className="space-y-1.5">
                        {members.map((m) => (
                          <div
                            key={m.uid}
                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-white truncate">
                                {m.displayName}
                                {m.uid === uid ? ' (You)' : ''}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {m.role === 'owner'
                                  ? 'Host'
                                  : m.isGuest
                                    ? 'Guest (Passcode)'
                                    : 'Participant'}
                              </div>
                            </div>
                            {activeIsCreator && m.uid !== uid && (
                              <button
                                type="button"
                                onClick={() =>
                                  void removeThreadMember(activeThread, m.uid)
                                }
                                title="Remove participant"
                                className="p-1 text-slate-400 hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <button
                        type="button"
                        onClick={() => void toggleMuteThread(activeThread.id)}
                        className="w-full px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg flex items-center justify-center gap-1.5"
                      >
                        {activeMuted ? (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Unmute Notifications</span>
                          </>
                        ) : (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Mute Notifications</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowDetailsDrawer(false);
                          void leaveOrDeleteThread(activeThread);
                        }}
                        className="w-full px-3 py-2 text-xs font-medium border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 rounded-lg flex items-center justify-center gap-1.5"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>
                          {activeIsCreator
                            ? 'Delete Conversation'
                            : 'Leave Conversation'}
                        </span>
                      </button>
                    </div>
                  </aside>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* QUIET FOOTER JOIN BAR (Sits unobtrusively right under the chat footer) */}
      <form
        onSubmit={handleFooterJoinSubmit}
        className="border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0E1420] rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-2.5 text-xs"
      >
        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-semibold shrink-0">
          <Hash className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Join Chat by Link &amp; Passcode:</span>
        </div>

        <input
          type="text"
          value={footerLinkInput}
          onChange={(e) => {
            setFooterLinkInput(e.target.value);
            if (footerJoinStatus) setFooterJoinStatus(null);
          }}
          placeholder="Chat link or ID (optional)"
          className="flex-1 min-w-[170px] px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
        />

        <input
          ref={footerPasscodeRef}
          type="text"
          value={footerPasscodeInput}
          onChange={(e) => {
            setFooterPasscodeInput(e.target.value.toUpperCase());
            if (footerJoinStatus) setFooterJoinStatus(null);
          }}
          maxLength={16}
          placeholder="Passcode"
          className="w-32 px-2.5 py-1.5 text-xs font-mono uppercase bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
        />

        {isGuestMode && (
          <input
            type="text"
            value={footerNameInput}
            onChange={(e) => setFooterNameInput(e.target.value)}
            maxLength={40}
            placeholder="Your name"
            className="w-32 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
          />
        )}

        <button
          type="submit"
          disabled={footerJoinBusy || (!footerPasscodeInput.trim() && !footerLinkInput.trim())}
          className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white rounded-lg transition-colors shrink-0"
        >
          {footerJoinBusy ? 'Joining...' : 'Join'}
        </button>

        {footerJoinStatus && (
          <div
            className={`flex items-center gap-1.5 text-[11px] font-medium ${
              footerJoinStatus.tone === 'err'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            <span>{footerJoinStatus.text}</span>
            <button
              type="button"
              onClick={() => setFooterJoinStatus(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss join status"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </form>

      {/* NEW CHAT MODAL (Creators only) */}
      {newChatModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Create New Chat
              </h3>
              <button
                type="button"
                onClick={() => setNewChatModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
              <button
                type="button"
                onClick={() => setNewChatType('direct')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  newChatType === 'direct'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Direct Chat (1-on-1)
              </button>
              <button
                type="button"
                onClick={() => setNewChatType('group')}
                className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                  newChatType === 'group'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Group Chat
              </button>
            </div>

            <form onSubmit={handleCreateChat} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {newChatType === 'group'
                    ? 'Group Name'
                    : 'Conversation Label (Optional)'}
                </label>
                <input
                  type="text"
                  value={newChatTitle}
                  onChange={(e) => setNewChatTitle(e.target.value)}
                  required={newChatType === 'group'}
                  maxLength={80}
                  placeholder={
                    newChatType === 'group'
                      ? 'e.g. Production Crew or VIP Backstage'
                      : 'e.g. Guest Check-in or Personal Notes'
                  }
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Passcode (Optional — leave blank to auto-generate)
                </label>
                <input
                  type="text"
                  value={newChatPasscode}
                  onChange={(e) =>
                    setNewChatPasscode(e.target.value.toUpperCase())
                  }
                  maxLength={16}
                  placeholder="e.g. LIVE24 (4-16 letters/numbers)"
                  className="w-full px-3 py-2 text-sm font-mono uppercase bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Topic / Purpose (Optional)
                </label>
                <input
                  type="text"
                  value={newChatDesc}
                  onChange={(e) => setNewChatDesc(e.target.value)}
                  maxLength={240}
                  placeholder="Show rundown, file exchange, voice notes..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {newChatError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {newChatError}
                </p>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Anyone with your share link and passcode can join directly without needing to sign in.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewChatModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={newChatBusy}
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg"
                >
                  {newChatBusy ? 'Creating...' : 'Create & Get Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMAGE LIGHTBOX MODAL */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-6 gap-4"
        >
          <div className="flex items-center gap-3 text-white">
            <span className="text-xs font-medium">{lightboxImage.name}</span>
            <a
              href={`${lightboxImage.url}?download=1`}
              download={lightboxImage.name}
              onClick={(e) => e.stopPropagation()}
              className="px-3 py-1.5 text-xs font-semibold bg-white/15 hover:bg-white/25 rounded-lg flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="p-1.5 bg-white/15 hover:bg-white/25 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[82vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
