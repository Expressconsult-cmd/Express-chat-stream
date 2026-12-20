import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {clampString} from '../lib/defaults';
import {isPureEmojiText} from '../lib/chatStickers';
import type {
  ChatMessageKind,
  ChatPublicLookup,
  ChatThread,
  ChatThreadMember,
  ChatThreadMessage,
  ChatThreadType,
} from '../types/chat';

interface GuestSessionState {
  token: string;
  uid: string;
  displayName: string;
}

export function extractThreadIdFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (
      trimmed.includes('http://') ||
      trimmed.includes('https://') ||
      trimmed.includes('join=') ||
      trimmed.includes('thread=')
    ) {
      const url = new URL(
        trimmed.startsWith('http')
          ? trimmed
          : `https://dummy.local/${trimmed.replace(/^\/+/, '')}`,
      );
      const id = url.searchParams.get('join') || url.searchParams.get('thread');
      if (id && /^[a-zA-Z0-9_-]{1,128}$/.test(id)) return id;
    }
  } catch {
    // ignore malformed URL
  }
  if (/^(dm|grp)_[a-zA-Z0-9_-]{3,128}$/.test(trimmed)) return trimmed;
  return '';
}

export function extractPasscodeFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (
      trimmed.includes('http://') ||
      trimmed.includes('https://') ||
      trimmed.includes('passcode=') ||
      trimmed.includes('chatCode=') ||
      trimmed.includes('code=')
    ) {
      const url = new URL(
        trimmed.startsWith('http')
          ? trimmed
          : `https://dummy.local/${trimmed.replace(/^\/+/, '')}`,
      );
      const c =
        url.searchParams.get('passcode') ||
        url.searchParams.get('chatCode') ||
        url.searchParams.get('code');
      if (c) {
        return c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
      }
    }
  } catch {
    // ignore
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
}

export function buildInviteShareLink(threadId: string): string {
  return `${window.location.origin}/?join=${encodeURIComponent(threadId)}`;
}

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
    window.setTimeout(() => void ctx.close().catch(() => undefined), 400);
  } catch {
    // ignore audio autoplay restrictions
  }
}

function sortThreadsDesc(list: ChatThread[]): ChatThread[] {
  return [...list].sort(
    (a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0),
  );
}

function mergeMessagesIdempotent(
  existing: ChatThreadMessage[],
  incoming: ChatThreadMessage[],
): ChatThreadMessage[] {
  const byId = new Map<string, ChatThreadMessage>();
  for (const m of existing) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return Array.from(byId.values()).sort(
    (a, b) => (a.createdAt || 0) - (b.createdAt || 0),
  );
}

export function useDirectChat({
  isChatTabActive,
}: {
  isChatTabActive: boolean;
}) {
  const {authReady, firebaseUser, profile} = useAuth();
  const isVerifiedFirebaseUser = Boolean(
    authReady &&
      firebaseUser &&
      firebaseUser.emailVerified &&
      profile &&
      profile.status !== 'blocked',
  );

  // Guest token is strictly stored in React memory (never persisted in Web Storage)
  const [guestSession, setGuestSession] = useState<GuestSessionState | null>(null);

  const isGuestMode = !isVerifiedFirebaseUser && Boolean(guestSession?.token);
  const uid = isVerifiedFirebaseUser
    ? firebaseUser!.uid
    : guestSession?.uid || '';
  const canUseChat = isVerifiedFirebaseUser || isGuestMode;

  const displayName = useMemo(() => {
    if (isVerifiedFirebaseUser) {
      return clampString(
        profile?.displayName ||
          firebaseUser?.displayName ||
          firebaseUser?.email?.split('@')[0] ||
          'Creator',
        80,
      );
    }
    return clampString(guestSession?.displayName || 'Guest', 80);
  }, [isVerifiedFirebaseUser, profile?.displayName, firebaseUser, guestSession?.displayName]);

  const photoURL = isVerifiedFirebaseUser
    ? clampString(profile?.photoURL || firebaseUser?.photoURL || '', 500)
    : '';

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [threadsLoaded, setThreadsLoaded] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messagesByThread, setMessagesByThread] = useState<
    Record<string, ChatThreadMessage[]>
  >({});
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('streamchat_chat_sound') !== 'off';
    } catch {
      return true;
    }
  });

  const activeThreadIdRef = useRef<string | null>(null);
  activeThreadIdRef.current = activeThreadId;
  const isChatTabActiveRef = useRef(isChatTabActive);
  isChatTabActiveRef.current = isChatTabActive;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const uidRef = useRef(uid);
  uidRef.current = uid;
  const guestSessionRef = useRef(guestSession);
  guestSessionRef.current = guestSession;

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('streamchat_chat_sound', next ? 'on' : 'off');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const getBearerToken = useCallback(async (): Promise<string | null> => {
    if (isVerifiedFirebaseUser && firebaseUser) {
      return firebaseUser.getIdToken();
    }
    if (guestSessionRef.current?.token) {
      return guestSessionRef.current.token;
    }
    return null;
  }, [isVerifiedFirebaseUser, firebaseUser]);

  const fetchThreads = useCallback(async () => {
    const token = await getBearerToken();
    if (!token) {
      setThreads([]);
      setThreadsLoaded(true);
      return;
    }
    try {
      const res = await fetch('/api/chats', {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Display-Name': encodeURIComponent(displayName),
        },
      });
      if (!res.ok) {
        if (res.status === 401 && !isVerifiedFirebaseUser) {
          setGuestSession(null);
        }
        setThreadsLoaded(true);
        return;
      }
      const data = (await res.json()) as {threads?: ChatThread[]};
      const rows = sortThreadsDesc(data.threads || []);
      setThreads(rows);
      setThreadsLoaded(true);
      setActiveThreadId((prev) => {
        if (prev && rows.some((r) => r.id === prev)) return prev;
        return rows[0]?.id || null;
      });
    } catch {
      setThreadsLoaded(true);
    }
  }, [getBearerToken, displayName, isVerifiedFirebaseUser]);

  const fetchThreadMessages = useCallback(
    async (threadId: string) => {
      const token = await getBearerToken();
      if (!token || !threadId) return;
      setMessagesLoading(true);
      try {
        const res = await fetch(
          `/api/chats/${encodeURIComponent(threadId)}/messages`,
          {
            headers: {Authorization: `Bearer ${token}`},
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          thread?: ChatThread;
          messages?: ChatThreadMessage[];
        };
        if (data.thread) {
          setThreads((prev) =>
            sortThreadsDesc([
              ...prev.filter((t) => t.id !== data.thread!.id),
              data.thread!,
            ]),
          );
        }
        if (Array.isArray(data.messages)) {
          setMessagesByThread((prev) => ({
            ...prev,
            [threadId]: mergeMessagesIdempotent(prev[threadId] || [], data.messages!),
          }));
        }
      } finally {
        setMessagesLoading(false);
      }
    },
    [getBearerToken],
  );

  // Sync threads & real-time /ws/chat socket
  useEffect(() => {
    if (!canUseChat || !uid) {
      setThreads([]);
      setMessagesByThread({});
      setThreadsLoaded(true);
      setSocketConnected(false);
      return;
    }

    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    void fetchThreads();

    const connectWs = async () => {
      if (disposed) return;
      const token = await getBearerToken();
      if (!token || disposed) return;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(
        `${protocol}//${window.location.host}/ws/chat?token=${encodeURIComponent(token)}`,
      );

      ws.onopen = () => {
        if (disposed) return;
        attempt = 0;
        setSocketConnected(true);
        void fetchThreads();
        if (activeThreadIdRef.current) {
          void fetchThreadMessages(activeThreadIdRef.current);
        }
      };

      ws.onmessage = (ev) => {
        try {
          const evt = JSON.parse(String(ev.data)) as {
            type: string;
            payload?: any;
          };

          if (evt.type === 'chat:thread:upsert' && evt.payload) {
            const incomingThread = evt.payload as ChatThread;
            setThreads((prev) =>
              sortThreadsDesc([
                ...prev.filter((t) => t.id !== incomingThread.id),
                incomingThread,
              ]),
            );
            setActiveThreadId((prev) => prev || incomingThread.id);
          } else if (evt.type === 'chat:thread:delete' && evt.payload?.threadId) {
            const removedId = String(evt.payload.threadId);
            setThreads((prev) => prev.filter((t) => t.id !== removedId));
            setActiveThreadId((prev) => (prev === removedId ? null : prev));
          } else if (evt.type === 'chat:message:new' && evt.payload?.message) {
            const msg = evt.payload.message as ChatThreadMessage;
            const threadUpdate = evt.payload.thread as ChatThread | undefined;

            setMessagesByThread((prev) => ({
              ...prev,
              [msg.threadId]: mergeMessagesIdempotent(prev[msg.threadId] || [], [msg]),
            }));

            if (threadUpdate) {
              setThreads((prev) =>
                sortThreadsDesc([
                  ...prev.filter((t) => t.id !== threadUpdate.id),
                  threadUpdate,
                ]),
              );
            }

            if (
              msg.senderUid !== uidRef.current &&
              !(
                isChatTabActiveRef.current &&
                activeThreadIdRef.current === msg.threadId
              ) &&
              !threadUpdate?.myMuted &&
              soundEnabledRef.current
            ) {
              playNotificationChime();
            }
          } else if (evt.type === 'chat:message:update' && evt.payload?.message) {
            const msg = evt.payload.message as ChatThreadMessage;
            setMessagesByThread((prev) => ({
              ...prev,
              [msg.threadId]: mergeMessagesIdempotent(prev[msg.threadId] || [], [msg]),
            }));
          }
        } catch {
          // ignore malformed event
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setSocketConnected(false);
        const delay = Math.min(12000, 900 * Math.pow(1.6, attempt));
        attempt += 1;
        reconnectTimer = setTimeout(() => void connectWs(), delay);
      };
    };

    void connectWs();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      try {
        ws?.close();
      } catch {
        // ignore
      }
    };
  }, [
    canUseChat,
    uid,
    guestSession?.token,
    getBearerToken,
    fetchThreads,
    fetchThreadMessages,
  ]);

  // Fetch history whenever activeThreadId changes
  useEffect(() => {
    if (!canUseChat || !activeThreadId) return;
    void fetchThreadMessages(activeThreadId);
  }, [canUseChat, activeThreadId, fetchThreadMessages]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId],
  );

  const messages = useMemo(
    () => (activeThreadId ? messagesByThread[activeThreadId] || [] : []),
    [messagesByThread, activeThreadId],
  );

  const members: ChatThreadMember[] = useMemo(() => {
    if (!activeThread) return [];
    if (Array.isArray(activeThread.members) && activeThread.members.length > 0) {
      return activeThread.members;
    }
    return activeThread.memberUids.map((id) => ({
      uid: id,
      displayName: activeThread.memberNames?.[id] || 'Participant',
      photoURL: '',
      role: id === activeThread.creatorUid ? 'owner' : 'member',
    }));
  }, [activeThread]);

  const unreadByThread = useMemo(() => {
    const map: Record<string, number> = {};
    if (!uid) return map;
    for (const t of threads) {
      const readSeq = t.myLastReadSeq ?? 0;
      const seq = t.messageSeq || 0;
      if (seq > readSeq && t.lastMessageSenderUid !== uid) {
        map[t.id] = seq - readSeq;
      } else {
        map[t.id] = 0;
      }
    }
    return map;
  }, [threads, uid]);

  const totalUnread = useMemo(() => {
    let total = 0;
    for (const t of threads) {
      if (t.myMuted) continue;
      total += unreadByThread[t.id] || 0;
    }
    return total;
  }, [threads, unreadByThread]);

  const markThreadAsRead = useCallback(
    async (threadId: string) => {
      const token = await getBearerToken();
      if (!token || !threadId) return;
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;

      // Optimistically clear local unread
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId ? {...t, myLastReadSeq: t.messageSeq} : t,
        ),
      );

      await fetch(`/api/chats/${encodeURIComponent(threadId)}/read`, {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      }).catch(() => undefined);
    },
    [getBearerToken, threads],
  );

  useEffect(() => {
    if (!isChatTabActive || !activeThread) return;
    if ((unreadByThread[activeThread.id] || 0) > 0) {
      void markThreadAsRead(activeThread.id);
    }
  }, [isChatTabActive, activeThread, unreadByThread, markThreadAsRead]);

  // Create Direct (1-on-1) or Group Chat (creator accounts)
  const createThread = useCallback(
    async ({
      type,
      title,
      description = '',
      passcode = '',
      maxMembers,
    }: {
      type: ChatThreadType;
      title: string;
      description?: string;
      passcode?: string;
      maxMembers?: number;
    }): Promise<ChatThread> => {
      if (!isVerifiedFirebaseUser || !firebaseUser) {
        throw new Error('Sign in with a verified account to create a new room.');
      }
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type,
          title,
          description,
          passcode,
          maxMembers,
          displayName,
          photoURL,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        thread?: ChatThread;
      };
      if (!res.ok || !json.ok || !json.thread) {
        throw new Error(json.error || 'Could not create conversation.');
      }
      setThreads((prev) =>
        sortThreadsDesc([
          ...prev.filter((t) => t.id !== json.thread!.id),
          json.thread!,
        ]),
      );
      setActiveThreadId(json.thread.id);
      return json.thread;
    },
    [isVerifiedFirebaseUser, firebaseUser, displayName, photoURL],
  );

  // Public safe lookup for ?join=THREAD_ID link (does NOT require sign-in or reveal passcode)
  const lookupThreadByLink = useCallback(
    async (rawInput: string): Promise<ChatPublicLookup | null> => {
      const threadId = extractThreadIdFromInput(rawInput);
      if (!threadId) return null;
      const res = await fetch(
        `/api/chats/lookup?threadId=${encodeURIComponent(threadId)}`,
      );
      if (!res.ok) return null;
      const json = (await res.json()) as {
        ok?: boolean;
        thread?: ChatPublicLookup;
      };
      return json.thread || null;
    },
    [],
  );

  // Join chat with Link + Passcode (OR Passcode alone) - works for Guests AND Signed-in Users!
  const joinWithPasscode = useCallback(
    async ({
      threadIdOrLink,
      passcode,
      guestDisplayName,
    }: {
      threadIdOrLink?: string;
      passcode: string;
      guestDisplayName?: string;
    }): Promise<{thread: ChatThread; uid: string; isGuest: boolean}> => {
      const cleanPasscode = extractPasscodeFromInput(passcode);
      if (cleanPasscode.length < 4) {
        throw new Error('Enter the chat passcode (at least 4 characters).');
      }

      const existingToken = await getBearerToken();
      const chosenName = clampString(
        (guestDisplayName || (isVerifiedFirebaseUser ? displayName : '')).trim(),
        80,
      );

      const res = await fetch('/api/chats/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(existingToken ? {Authorization: `Bearer ${existingToken}`} : {}),
        },
        body: JSON.stringify({
          threadIdOrLink: threadIdOrLink || '',
          passcode: cleanPasscode,
          displayName: chosenName,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        uid?: string;
        isGuest?: boolean;
        displayName?: string;
        guestToken?: string;
        thread?: ChatThread;
        messages?: ChatThreadMessage[];
      };

      if (!res.ok || !json.ok || !json.thread || !json.uid) {
        throw new Error(json.error || 'Could not join chat.');
      }

      if (json.isGuest && json.guestToken) {
        setGuestSession({
          token: json.guestToken,
          uid: json.uid,
          displayName: json.displayName || chosenName || 'Guest',
        });
      }

      setThreads((prev) =>
        sortThreadsDesc([
          ...prev.filter((t) => t.id !== json.thread!.id),
          json.thread!,
        ]),
      );
      if (Array.isArray(json.messages)) {
        setMessagesByThread((prev) => ({
          ...prev,
          [json.thread!.id]: mergeMessagesIdempotent(
            prev[json.thread!.id] || [],
            json.messages!,
          ),
        }));
      }
      setActiveThreadId(json.thread.id);
      return {
        thread: json.thread,
        uid: json.uid,
        isGuest: Boolean(json.isGuest),
      };
    },
    [getBearerToken, isVerifiedFirebaseUser, displayName],
  );

  // Upload media (image, file, voice note) for either verified user or passcode guest
  const uploadChatMedia = useCallback(
    async (
      blob: Blob,
      fileName: string,
      mimeType: string,
      threadId?: string,
    ): Promise<{url: string; name: string; mime: string; size: number}> => {
      const token = await getBearerToken();
      if (!token) {
        throw new Error('Join a chat session before uploading files.');
      }
      if (blob.size <= 0) {
        throw new Error('Cannot upload an empty file.');
      }
      if (blob.size > 15 * 1024 * 1024) {
        throw new Error('Files must be 15 MB or smaller.');
      }

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(fileName),
        'X-File-Mime': mimeType || blob.type || 'application/octet-stream',
      };
      if (threadId) {
        headers['X-Thread-Id'] = threadId;
      }

      const res = await fetch('/api/chat/upload', {
        method: 'POST',
        headers,
        body: blob,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        url?: string;
        name?: string;
        mime?: string;
        size?: number;
      };
      if (!res.ok || !json.ok || !json.url) {
        throw new Error(json.error || 'Failed to upload file.');
      }
      return {
        url: json.url,
        name: json.name || fileName,
        mime: json.mime || mimeType,
        size: json.size || blob.size,
      };
    },
    [getBearerToken],
  );

  // Send message (text, emoji, sticker, file, voice note)
  const sendMessage = useCallback(
    async (
      threadId: string,
      payload: {
        kind: ChatMessageKind;
        text?: string;
        stickerId?: string;
        stickerLabel?: string;
        attachmentUrl?: string;
        attachmentName?: string;
        attachmentMime?: string;
        attachmentSize?: number;
        voiceDurationSec?: number;
        replyTo?: ChatThreadMessage | null;
      },
    ) => {
      const token = await getBearerToken();
      if (!token || !threadId) return;

      const rawText = clampString((payload.text || '').trim(), 2000);
      let kind = payload.kind;
      if (kind === 'text' && isPureEmojiText(rawText)) {
        kind = 'emoji';
      }

      const replyPreview = payload.replyTo
        ? clampString(
            `${payload.replyTo.senderName}: ${
              payload.replyTo.text ||
              payload.replyTo.stickerLabel ||
              payload.replyTo.attachmentName ||
              payload.replyTo.kind
            }`,
            160,
          )
        : '';

      const res = await fetch(
        `/api/chats/${encodeURIComponent(threadId)}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            kind,
            text: rawText,
            senderName: displayName,
            senderPhoto: photoURL,
            stickerId: payload.stickerId || '',
            stickerLabel: payload.stickerLabel || '',
            attachmentUrl: payload.attachmentUrl || '',
            attachmentName: payload.attachmentName || '',
            attachmentMime: payload.attachmentMime || '',
            attachmentSize: payload.attachmentSize || 0,
            voiceDurationSec: payload.voiceDurationSec || 0,
            replyToId: payload.replyTo?.id || '',
            replyToPreview: replyPreview,
          }),
        },
      );

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: ChatThreadMessage;
        thread?: ChatThread;
      };
      if (!res.ok || !json.ok || !json.message) {
        throw new Error(json.error || 'Failed to send message.');
      }

      setMessagesByThread((prev) => ({
        ...prev,
        [threadId]: mergeMessagesIdempotent(prev[threadId] || [], [
          json.message!,
        ]),
      }));
      if (json.thread) {
        setThreads((prev) =>
          sortThreadsDesc([
            ...prev.filter((t) => t.id !== json.thread!.id),
            json.thread!,
          ]),
        );
      }
    },
    [getBearerToken, displayName, photoURL],
  );

  const toggleReaction = useCallback(
    async (threadId: string, msg: ChatThreadMessage, emoji: string) => {
      const token = await getBearerToken();
      if (!token || msg.deleted) return;
      const res = await fetch(
        `/api/chats/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(msg.id)}/react`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({emoji}),
        },
      );
      if (!res.ok) return;
      const json = (await res.json()) as {message?: ChatThreadMessage};
      if (json.message) {
        setMessagesByThread((prev) => ({
          ...prev,
          [threadId]: mergeMessagesIdempotent(prev[threadId] || [], [
            json.message!,
          ]),
        }));
      }
    },
    [getBearerToken],
  );

  const deleteMessage = useCallback(
    async (threadId: string, messageId: string) => {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch(
        `/api/chats/${encodeURIComponent(threadId)}/messages/${encodeURIComponent(messageId)}`,
        {
          method: 'DELETE',
          headers: {Authorization: `Bearer ${token}`},
        },
      );
      if (!res.ok) return;
      const json = (await res.json()) as {message?: ChatThreadMessage};
      if (json.message) {
        setMessagesByThread((prev) => ({
          ...prev,
          [threadId]: mergeMessagesIdempotent(prev[threadId] || [], [
            json.message!,
          ]),
        }));
      }
    },
    [getBearerToken],
  );

  const updateThreadSettings = useCallback(
    async (
      thread: ChatThread,
      opts: {
        title?: string;
        description?: string;
        inviteEnabled?: boolean;
        passcode?: string;
        regeneratePasscode?: boolean;
        muted?: boolean;
      },
    ) => {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch(`/api/chats/${encodeURIComponent(thread.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(opts),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        thread?: ChatThread;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not update chat settings.');
      }
      if (json.thread) {
        setThreads((prev) =>
          sortThreadsDesc([
            ...prev.filter((t) => t.id !== json.thread!.id),
            json.thread!,
          ]),
        );
      }
      return json.thread;
    },
    [getBearerToken],
  );

  const toggleMuteThread = useCallback(
    async (threadId: string) => {
      const target = threads.find((t) => t.id === threadId);
      if (!target) return;
      await updateThreadSettings(target, {muted: !target.myMuted});
    },
    [threads, updateThreadSettings],
  );

  const leaveOrDeleteThread = useCallback(
    async (thread: ChatThread) => {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch(
        `/api/chats/${encodeURIComponent(thread.id)}/leave`,
        {
          method: 'POST',
          headers: {Authorization: `Bearer ${token}`},
        },
      );
      if (res.ok) {
        setThreads((prev) => {
          const next = prev.filter((t) => t.id !== thread.id);
          setActiveThreadId((curr) =>
            curr === thread.id ? next[0]?.id || null : curr,
          );
          return next;
        });
      }
    },
    [getBearerToken],
  );

  const removeThreadMember = useCallback(
    async (thread: ChatThread, targetUid: string) => {
      const token = await getBearerToken();
      if (!token) return;
      await fetch(
        `/api/chats/${encodeURIComponent(thread.id)}/members/${encodeURIComponent(targetUid)}`,
        {
          method: 'DELETE',
          headers: {Authorization: `Bearer ${token}`},
        },
      );
      await fetchThreads();
    },
    [getBearerToken, fetchThreads],
  );

  const leaveGuestSession = useCallback(() => {
    setGuestSession(null);
    setThreads([]);
    setMessagesByThread({});
    setActiveThreadId(null);
  }, []);

  return {
    uid,
    canUseChat,
    isGuestMode,
    isVerifiedFirebaseUser,
    socketConnected,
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
    totalUnread,
    soundEnabled,
    toggleSound,
    createThread,
    lookupThreadByLink,
    joinWithPasscode,
    uploadChatMedia,
    sendMessage,
    toggleReaction,
    deleteMessage,
    updateThreadSettings,
    toggleMuteThread,
    leaveOrDeleteThread,
    removeThreadMember,
    markThreadAsRead,
    leaveGuestSession,
  };
}
