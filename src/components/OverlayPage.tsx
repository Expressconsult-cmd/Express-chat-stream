import {useCallback, useEffect, useRef, useState} from 'react';
import {useRoomSocket} from '../hooks/useRoomSocket';
import {OUTPUT_RATIOS, type AspectRatioPreset} from '../types/stream';
import {OverlayStage, type OverlayViewMode} from './OverlayStage';

function readViewportSize(host: HTMLElement | null): {w: number; h: number} {
  const hostW = host?.clientWidth || 0;
  const hostH = host?.clientHeight || 0;
  const docW = document.documentElement?.clientWidth || 0;
  const docH = document.documentElement?.clientHeight || 0;
  const winW = window.innerWidth || 0;
  const winH = window.innerHeight || 0;

  return {
    w: hostW > 0 ? hostW : docW > 0 ? docW : winW,
    h: hostH > 0 ? hostH : docH > 0 ? docH : winH,
  };
}

export function OverlayPage() {
  const params = new URLSearchParams(window.location.search);
  const roomId = params.get('room') || 'studio-live';
  const rawView = params.get('view');
  const view: OverlayViewMode =
    rawView === 'featured' || rawView === 'chat' || rawView === 'ticker'
      ? rawView
      : 'all';
  const rawRatio = params.get('ratio') as AspectRatioPreset | null;
  const bg = params.get('bg') || 'transparent';

  const {state, stopVoiceOnAir} = useRoomSocket(roomId, 'overlay');
  const hostRef = useRef<HTMLElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: window.innerWidth || document.documentElement?.clientWidth || 1920,
    h: window.innerHeight || document.documentElement?.clientHeight || 1080,
  }));

  const measureViewport = useCallback(() => {
    const next = readViewportSize(hostRef.current);
    if (next.w <= 0 || next.h <= 0) return;
    setViewport((prev) =>
      prev.w === next.w && prev.h === next.h ? prev : next,
    );
  }, []);

  useEffect(() => {
    measureViewport();
    const rafId = requestAnimationFrame(measureViewport);
    const t1 = window.setTimeout(measureViewport, 80);
    const t2 = window.setTimeout(measureViewport, 350);
    const t3 = window.setTimeout(measureViewport, 1200);

    window.addEventListener('resize', measureViewport);
    window.visualViewport?.addEventListener('resize', measureViewport);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measureViewport);
      if (hostRef.current) observer.observe(hostRef.current);
      if (document.documentElement) observer.observe(document.documentElement);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener('resize', measureViewport);
      window.visualViewport?.removeEventListener('resize', measureViewport);
      observer?.disconnect();
    };
  }, [measureViewport]);

  // Re-measure right when room state arrives (handles OBS CEF delayed resize after mount)
  const hasState = Boolean(state);
  useEffect(() => {
    if (!hasState) return;
    const rafId = requestAnimationFrame(measureViewport);
    const timer = window.setTimeout(measureViewport, 100);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [hasState, measureViewport]);

  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    document.documentElement.style.background =
      bg === 'chroma' ? '#00B140' : 'transparent';
    document.body.style.background =
      bg === 'chroma' ? '#00B140' : 'transparent';
    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
    };
  }, [bg]);

  const ratioKey: AspectRatioPreset =
    rawRatio && rawRatio in OUTPUT_RATIOS
      ? rawRatio
      : state?.featuredConfig.aspectRatio || '16:9';
  const spec = OUTPUT_RATIOS[ratioKey] || OUTPUT_RATIOS['16:9'];

  const safeW = viewport.w > 0 ? viewport.w : spec.width;
  const safeH = viewport.h > 0 ? viewport.h : spec.height;
  const isLandscapeStage = spec.width > spec.height;
  const isTallerThanStageRatio = safeH / safeW > spec.height / spec.width;

  // For landscape OBS sources with taller custom heights (e.g. 1920x1820) or tall desktop viewports,
  // scale cleanly to full width and extend logical stage height so bottom overlays anchor to the true bottom edge.
  const fitScale =
    isLandscapeStage && isTallerThanStageRatio && safeW >= 1000
      ? safeW / spec.width
      : Math.min(safeW / spec.width, safeH / spec.height);

  const stageWidth = spec.width;
  const stageHeight =
    isLandscapeStage && isTallerThanStageRatio && safeW >= 1000
      ? Math.max(spec.height, Math.round(safeH / fitScale))
      : spec.height;

  return (
    <main
      ref={hostRef}
      className="fixed inset-0 w-screen h-screen overflow-hidden bg-transparent flex items-center justify-center"
    >
      {state ? (
        <div
          style={{
            width: stageWidth * fitScale,
            height: stageHeight * fitScale,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: stageWidth,
              height: stageHeight,
              transform: `scale(${fitScale})`,
              transformOrigin: 'top left',
            }}
          >
            <OverlayStage
              state={{
                ...state,
                featuredConfig: {
                  ...state.featuredConfig,
                  aspectRatio: ratioKey,
                },
              }}
              view={view}
              onVoicePlaybackEnded={stopVoiceOnAir}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
