'use client';

import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';
import type { Messages } from '@/i18n/messages';

interface QualityOption {
  index: number;
  label: string;
}

interface HlsPlayerProps {
  src: string;
  poster?: string | null;
  title: string;
  messages: Messages;
}

export function HlsPlayer({ src, poster, title, messages }: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setError(null);
    setQualities([]);
    setSelectedLevel(-1);

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      return;
    }

    if (!Hls.isSupported()) {
      setError('HLS playback is not supported in this browser.');
      return;
    }

    const hls = new Hls({ enableWorker: true });
    hlsRef.current = hls;

    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      const levels = data.levels.map((level, index) => ({
        index,
        label: level.height ? `${level.height}p` : `Level ${index + 1}`,
      }));
      setQualities(levels);
    });

    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) {
        setError(`Playback error: ${data.details}`);
      }
    });

    hls.loadSource(src);
    hls.attachMedia(video);

    return () => {
      hls.destroy();
      hlsRef.current = null;
    };
  }, [src]);

  function handleQualityChange(levelIndex: number) {
    setSelectedLevel(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLVideoElement>) {
    const video = videoRef.current;
    if (!video) return;

    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'k') {
      event.preventDefault();
      if (video.paused) {
        void video.play();
      } else {
        video.pause();
      }
    } else if (key === 'm') {
      event.preventDefault();
      video.muted = !video.muted;
    } else if (key === 'f') {
      event.preventDefault();
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void video.requestFullscreen?.();
      }
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 5);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      video.currentTime = Math.max(0, video.currentTime - 5);
    }
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-black">
        <video
          ref={videoRef}
          controls
          playsInline
          poster={poster ?? undefined}
          aria-label={title}
          onKeyDown={handleKeyDown}
          className="aspect-video w-full bg-black focus:outline-none focus:ring-2 focus:ring-zinc-400"
        />
      </div>

      {error && (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <p>{messages.watch.shortcutsHint}</p>

        {qualities.length > 0 && (
          <label className="inline-flex items-center gap-2">
            <span>{messages.watch.qualityLabel}</span>
            <select
              value={selectedLevel}
              onChange={(e) => handleQualityChange(Number(e.target.value))}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
            >
              <option value={-1}>{messages.watch.qualityAuto}</option>
              {qualities.map((q) => (
                <option key={q.index} value={q.index}>
                  {q.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}
