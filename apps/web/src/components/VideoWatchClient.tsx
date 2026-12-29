'use client';

import type { VideoRecord } from '@media/shared';
import { useEffect, useState } from 'react';
import type { Messages } from '@/i18n/messages';
import { getPlaybackUrls } from '@/lib/media-urls';
import { HlsPlayer } from './HlsPlayer';

interface VideoWatchClientProps {
  initialVideo: VideoRecord;
  messages: Messages;
}

export function VideoWatchClient({ initialVideo, messages }: VideoWatchClientProps) {
  const [video, setVideo] = useState<VideoRecord>(initialVideo);

  useEffect(() => {
    if (video.status === 'READY' || video.status === 'FAILED') {
      return;
    }

    if (typeof EventSource === 'undefined') {
      return;
    }

    const source = new EventSource(`/api/videos/${video.id}/events`);

    source.addEventListener('status', (event) => {
      try {
        const updated = JSON.parse((event as MessageEvent<string>).data) as VideoRecord;
        setVideo(updated);
        if (updated.status === 'READY' || updated.status === 'FAILED') {
          source.close();
        }
      } catch {
        // Ignore malformed SSE payloads
      }
    });

    source.onerror = () => {
      source.close();
    };

    return () => {
      source.close();
    };
  }, [video.id, video.status]);

  const { hlsUrl, thumbnailUrl } = getPlaybackUrls(video);

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{video.title}</h1>
          {video.description && <p className="mt-1 text-sm text-zinc-400">{video.description}</p>}
        </div>
        <span
          className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-200"
          aria-live="polite"
        >
          {messages.status[video.status]}
        </span>
      </div>

      {video.status === 'READY' && hlsUrl ? (
        <HlsPlayer src={hlsUrl} poster={thumbnailUrl} title={video.title} messages={messages} />
      ) : video.status === 'FAILED' ? (
        <div
          className="rounded-xl border border-red-900/60 bg-red-950/30 p-6 text-sm text-red-300"
          role="alert"
        >
          <p className="font-medium">{messages.watch.failedHint}</p>
          {video.errorMessage && <p className="mt-1 text-xs text-red-400">{video.errorMessage}</p>}
        </div>
      ) : (
        <div
          className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center"
          aria-live="polite"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">
            {messages.watch.liveUpdates}
          </p>
          <p className="mt-2 text-sm text-zinc-300">{messages.watch.processingHint}</p>
        </div>
      )}
    </div>
  );
}
