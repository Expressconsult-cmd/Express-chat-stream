import {Mic, Volume2} from 'lucide-react';
import {useEffect, useRef} from 'react';
import type {ActiveVoiceOnAir} from '../types/stream';

function formatSec(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VoiceOnAirBanner({
  voice,
  accentColor = '#2563EB',
  bottomOffsetPx,
  edgePadPx = 36,
  isPreview = false,
  onPlaybackEnded,
}: {
  voice: ActiveVoiceOnAir;
  accentColor?: string;
  bottomOffsetPx: number;
  edgePadPx?: number;
  isPreview?: boolean;
  onPlaybackEnded?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || isPreview) return;

    // Attach Web Audio API AnalyserNode for real-time audio spectrum bars
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        const source = ctx.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        sourceNodeRef.current = source;
      }
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => undefined);
      }
    } catch {
      // Fallback animated waveform renders cleanly even if Web Audio capture isn't available
    }

    audio.currentTime = 0;
    void audio.play().catch(() => undefined);

    const handleEnded = () => {
      onPlaybackEnded?.();
    };
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [voice.id, voice.startedAt, voice.audioUrl, isPreview, onPlaybackEnded]);

  useEffect(() => {
    return () => {
      try {
        sourceNodeRef.current?.disconnect();
        analyserRef.current?.disconnect();
        void audioCtxRef.current?.close().catch(() => undefined);
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  // Draw live Canvas audio waveform synced to AnalyserNode (or smooth studio pulse in preview)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const barCount = 34;
    const freqData = new Uint8Array(32);

    const draw = (timeMs: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let hasLiveSignal = false;
      if (analyserRef.current && !isPreview) {
        analyserRef.current.getByteFrequencyData(freqData);
        for (let i = 0; i < freqData.length; i++) {
          if (freqData[i] > 2) {
            hasLiveSignal = true;
            break;
          }
        }
      }

      const barGap = 4;
      const barWidth = Math.max(3, (w - barGap * (barCount - 1)) / barCount);

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.25;
        if (hasLiveSignal) {
          const bin = Math.min(
            freqData.length - 1,
            Math.floor((i / barCount) * freqData.length),
          );
          ratio = Math.max(0.14, freqData[bin] / 255);
        } else {
          // Graceful rhythmic harmonic motion when previewed silently or waiting for audio stream
          const wave1 = Math.sin(timeMs * 0.008 + i * 0.45);
          const wave2 = Math.cos(timeMs * 0.005 - i * 0.28);
          ratio = 0.22 + 0.52 * Math.abs(wave1 * 0.65 + wave2 * 0.35);
        }

        const barH = Math.max(6, Math.round(ratio * (h - 6)));
        const x = i * (barWidth + barGap);
        const y = (h - barH) / 2;

        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : accentColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 3);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [accentColor, isPreview, voice.id]);

  return (
    <div
      key={voice.id + voice.startedAt}
      className="animate-l3-fade-up absolute z-30 left-1/2 -translate-x-1/2 w-[min(740px,calc(100%-64px))]"
      style={{bottom: bottomOffsetPx + edgePadPx * 0.1}}
    >
      {!isPreview && (
        <audio
          ref={audioRef}
          src={voice.audioUrl}
          crossOrigin="anonymous"
          preload="auto"
        />
      )}

      <div
        className="rounded-2xl border border-white/20 bg-slate-950/90 backdrop-blur-xl shadow-2xl overflow-hidden"
        style={{
          boxShadow: `0 20px 50px rgba(0,0,0,0.6), 0 0 28px ${accentColor}30`,
        }}
      >
        <div
          className="h-1.5 w-full"
          style={{backgroundColor: accentColor}}
        />

        <div className="px-6 py-4 flex items-center gap-5">
          {/* Sender Avatar */}
          <div className="relative shrink-0">
            {voice.senderAvatar ? (
              <img
                src={voice.senderAvatar}
                alt={voice.senderName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-white/20"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xl border border-white/20"
                style={{backgroundColor: accentColor}}
              >
                {voice.senderName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-600 border-2 border-slate-950 flex items-center justify-center">
              <Mic className="w-3 h-3 text-white" />
            </span>
          </div>

          {/* Sender Info + Caption */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="w-3 h-3" />
                <span>On Air · Voice Note</span>
              </span>
              <span className="text-base font-bold text-white truncate">
                {voice.senderName}
              </span>
              <span className="text-xs font-mono text-slate-300 ml-auto">
                {formatSec(voice.durationSec)}
              </span>
            </div>

            <canvas
              ref={canvasRef}
              width={460}
              height={36}
              className="w-full h-9 block"
            />

            {voice.caption && (
              <p className="text-sm text-slate-100 leading-snug bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                “{voice.caption}”
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
