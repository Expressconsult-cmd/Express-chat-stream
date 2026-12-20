import {useEffect, useRef, useState} from 'react';
import {
  OUTPUT_RATIOS,
  type AspectRatioPreset,
  type RoomState,
} from '../types/stream';
import {OverlayStage, type OverlayViewMode} from './OverlayStage';

type BackdropMode = 'dark' | 'light' | 'checker';

interface ScaledPreviewProps {
  state: RoomState;
  view?: OverlayViewMode;
  onClearFeatured?: () => void;
  onChangeRatio?: (ratio: AspectRatioPreset) => void;
}

export function ScaledPreview({
  state,
  view = 'all',
  onClearFeatured,
  onChangeRatio,
}: ScaledPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({w: 560, h: 340});
  const [backdrop, setBackdrop] = useState<BackdropMode>('checker');

  const ratioKey: AspectRatioPreset =
    state.featuredConfig.aspectRatio || '16:9';
  const spec = OUTPUT_RATIOS[ratioKey] || OUTPUT_RATIOS['16:9'];
  const isTallRatio = spec.height >= spec.width;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setBoxSize({w: el.clientWidth, h: el.clientHeight});
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ratioKey]);

  const scale = Math.min(boxSize.w / spec.width, boxSize.h / spec.height);
  const stageW = Math.floor(spec.width * scale);
  const stageH = Math.floor(spec.height * scale);

  const backdropClass =
    backdrop === 'light'
      ? 'bg-slate-100'
      : backdrop === 'dark'
        ? 'bg-[#070A11]'
        : 'checkerboard-bg';

  const anyOnAir = Boolean(
    state.featured ||
      state.modularLowerThird?.visible ||
      state.activeVoiceOnAir,
  );

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden shadow-sm dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-200 whitespace-nowrap">
            Program Monitor
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
            {spec.width}×{spec.height}
          </span>
          {anyOnAir ? (
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
              · On Air
            </span>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              · Clear
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {onChangeRatio && (
            <select
              value={ratioKey}
              onChange={(e) => onChangeRatio(e.target.value as AspectRatioPreset)}
              aria-label="Output aspect ratio"
              className="px-2 py-1 text-[11px] font-medium bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {(Object.keys(OUTPUT_RATIOS) as AspectRatioPreset[]).map((key) => (
                <option key={key} value={key}>
                  {OUTPUT_RATIOS[key].label}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-0.5">
            {(['dark', 'light', 'checker'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setBackdrop(mode)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  backdrop === mode
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs dark:shadow-none'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode === 'dark' ? 'Dark' : mode === 'light' ? 'Light' : 'Checkerboard'}
              </button>
            ))}
          </div>

          {anyOnAir && onClearFeatured && (
            <button
              type="button"
              onClick={onClearFeatured}
              className="px-2.5 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-500 rounded-md transition-colors whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Stage Container: Fits every ratio (16:9, 9:16, 4:5, 1:1, 21:9) cleanly without cutoff */}
      <div className="bg-[#070A11] p-3 flex items-center justify-center">
        <div
          ref={containerRef}
          className={`relative w-full flex items-center justify-center overflow-hidden ${
            isTallRatio ? 'h-[480px]' : 'h-[340px]'
          }`}
        >
          <div
            style={{width: stageW, height: stageH}}
            className={`relative overflow-hidden rounded-md border border-slate-800/80 shadow-inner ${backdropClass}`}
          >
            <div
              style={{
                width: spec.width,
                height: spec.height,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0"
            >
              <OverlayStage state={state} view={view} isPreview />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
