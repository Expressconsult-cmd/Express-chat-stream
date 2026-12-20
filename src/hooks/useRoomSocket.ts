import {useCallback, useEffect, useRef, useState} from 'react';
import type {
  ActiveVoiceOnAir,
  ChatDockConfig,
  ClientWsEvent,
  FeaturedConfig,
  FeaturedOverlay,
  ModularLowerThirdState,
  Platform,
  RoomState,
  SavedBanner,
  ServerWsEvent,
  TickerConfig,
  VoiceNoteQueueItem,
} from '../types/stream';

export type SocketStatus = 'connecting' | 'connected' | 'reconnecting';

export function useRoomSocket(roomId: string, role: 'dashboard' | 'overlay') {
  const [state, setState] = useState<RoomState | null>(null);
  const [socketStatus, setSocketStatus] = useState<SocketStatus>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const lastLocalL3EditAtRef = useRef(0);
  const lastLocalTickerEditAtRef = useRef(0);

  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?room=${encodeURIComponent(roomId)}&role=${role}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        retryCountRef.current = 0;
        setSocketStatus('connected');
      };

      ws.onmessage = (evt) => {
        if (unmounted) return;
        let event: ServerWsEvent;
        try {
          event = JSON.parse(evt.data) as ServerWsEvent;
        } catch {
          return;
        }

        setState((prev) => {
          if (event.type === 'state:init') {
            return event.payload;
          }
          if (!prev) return prev;

          switch (event.type) {
            case 'chat:message': {
              if (prev.messages.some((m) => m.id === event.payload.id)) {
                return prev;
              }
              const nextMessages = [...prev.messages, event.payload].slice(-250);
              return {...prev, messages: nextMessages};
            }
            case 'chat:delete':
              return {
                ...prev,
                messages: prev.messages.filter((m) => m.id !== event.payload.id),
              };
            case 'chat:clear':
              return {...prev, messages: []};
            case 'featured:update':
              return {...prev, featured: event.payload};
            case 'queue:update':
              return {...prev, queue: event.payload};
            case 'featuredConfig:update':
              return {...prev, featuredConfig: event.payload};
            case 'chatConfig:update':
              return {...prev, chatConfig: event.payload};
            case 'banners:update':
              return {...prev, banners: event.payload};
            case 'ticker:update':
              if (Date.now() - lastLocalTickerEditAtRef.current < 450) {
                return prev;
              }
              return {...prev, ticker: event.payload};
            case 'modularL3:update':
              if (
                event.payload.visible !== false &&
                Date.now() - lastLocalL3EditAtRef.current < 450
              ) {
                return prev;
              }
              return {...prev, modularLowerThird: event.payload};
            case 'voiceQueue:update':
              return {...prev, voiceQueue: event.payload};
            case 'voiceOnAir:update':
              return {...prev, activeVoiceOnAir: event.payload};
            case 'connections:update':
              return {...prev, connections: event.payload};
            default:
              return prev;
          }
        });
      };

      ws.onclose = () => {
        if (unmounted) return;
        setSocketStatus('reconnecting');
        const delay = Math.min(5000, 400 * Math.pow(1.6, retryCountRef.current));
        retryCountRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        try {
          ws.close();
        } catch {
          // ignore
        }
      };
    };

    setState(null);
    setSocketStatus('connecting');
    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, [roomId, role]);

  const sendEvent = useCallback((event: ClientWsEvent) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  }, []);

  const castFeatured = useCallback(
    (payload: FeaturedOverlay) => {
      sendEvent({type: 'featured:set', payload});
    },
    [sendEvent],
  );

  const clearFeatured = useCallback(() => {
    sendEvent({type: 'featured:clear'});
  }, [sendEvent]);

  const enqueueItem = useCallback(
    (payload: FeaturedOverlay) => {
      sendEvent({type: 'queue:add', payload});
    },
    [sendEvent],
  );

  const removeQueueItem = useCallback(
    (id: string) => {
      sendEvent({type: 'queue:remove', payload: {id}});
    },
    [sendEvent],
  );

  const nextQueueItem = useCallback(() => {
    sendEvent({type: 'queue:next'});
  }, [sendEvent]);

  const updateFeaturedConfig = useCallback(
    (payload: Partial<FeaturedConfig>) => {
      setState((prev) =>
        prev
          ? {
              ...prev,
              featuredConfig: {...prev.featuredConfig, ...payload},
            }
          : prev,
      );
      sendEvent({type: 'featuredConfig:update', payload});
    },
    [sendEvent],
  );

  const updateChatConfig = useCallback(
    (payload: Partial<ChatDockConfig>) => {
      setState((prev) =>
        prev
          ? {
              ...prev,
              chatConfig: {...prev.chatConfig, ...payload},
            }
          : prev,
      );
      sendEvent({type: 'chatConfig:update', payload});
    },
    [sendEvent],
  );

  const saveBanner = useCallback(
    (payload: SavedBanner) => {
      sendEvent({type: 'banners:save', payload});
    },
    [sendEvent],
  );

  const deleteBanner = useCallback(
    (id: string) => {
      sendEvent({type: 'banners:delete', payload: {id}});
    },
    [sendEvent],
  );

  const updateTicker = useCallback(
    (payload: Partial<TickerConfig>) => {
      lastLocalTickerEditAtRef.current = Date.now();
      setState((prev) =>
        prev
          ? {
              ...prev,
              ticker: {...prev.ticker, ...payload},
            }
          : prev,
      );
      sendEvent({type: 'ticker:update', payload});
    },
    [sendEvent],
  );

  const updateModularLowerThird = useCallback(
    (payload: Partial<ModularLowerThirdState>) => {
      lastLocalL3EditAtRef.current = Date.now();
      setState((prev) =>
        prev
          ? {
              ...prev,
              modularLowerThird: {
                ...prev.modularLowerThird,
                ...payload,
                ...(payload.visible && !prev.modularLowerThird.visible
                  ? {shownAt: Date.now()}
                  : {}),
              },
            }
          : prev,
      );
      sendEvent({type: 'modularL3:update', payload});
    },
    [sendEvent],
  );

  const enqueueVoiceNote = useCallback(
    (payload: VoiceNoteQueueItem) => {
      sendEvent({type: 'voiceQueue:add', payload});
    },
    [sendEvent],
  );

  const removeVoiceQueueItem = useCallback(
    (id: string) => {
      sendEvent({type: 'voiceQueue:remove', payload: {id}});
    },
    [sendEvent],
  );

  const updateVoiceQueueCaption = useCallback(
    (id: string, caption: string) => {
      sendEvent({type: 'voiceQueue:updateCaption', payload: {id, caption}});
    },
    [sendEvent],
  );

  const startVoiceOnAir = useCallback(
    (payload: ActiveVoiceOnAir) => {
      setState((prev) =>
        prev ? {...prev, activeVoiceOnAir: payload} : prev,
      );
      sendEvent({type: 'voiceOnAir:start', payload});
    },
    [sendEvent],
  );

  const stopVoiceOnAir = useCallback(() => {
    setState((prev) => (prev ? {...prev, activeVoiceOnAir: null} : prev));
    sendEvent({type: 'voiceOnAir:stop'});
  }, [sendEvent]);

  const updateVoiceOnAirCaption = useCallback(
    (caption: string) => {
      setState((prev) =>
        prev && prev.activeVoiceOnAir
          ? {
              ...prev,
              activeVoiceOnAir: {...prev.activeVoiceOnAir, caption},
            }
          : prev,
      );
      sendEvent({type: 'voiceOnAir:caption', payload: {caption}});
    },
    [sendEvent],
  );

  const sendChatMessage = useCallback(
    (payload: {
      platform: Platform;
      authorName: string;
      authorHandle?: string;
      authorColor?: string;
      authorAvatar?: string;
      badges?: string[];
      message: string;
      amountLabel?: string;
      channel?: string;
    }) => {
      sendEvent({type: 'chat:send', payload});
    },
    [sendEvent],
  );

  const deleteChatMessage = useCallback(
    (id: string) => {
      sendEvent({type: 'chat:delete', payload: {id}});
    },
    [sendEvent],
  );

  const clearChat = useCallback(() => {
    sendEvent({type: 'chat:clear'});
  }, [sendEvent]);

  return {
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
  };
}
