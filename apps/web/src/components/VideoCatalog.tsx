'use client';

import type { VideoRecord, VideoStatus } from '@media/shared';
import { useVirtualizer } from '@tanstack/react-virtual';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import type { Messages } from '@/i18n/messages';
import { getPlaybackUrls } from '@/lib/media-urls';

type StatusFilter = 'ALL' | VideoStatus;

const FILTER_OPTIONS: StatusFilter[] = ['ALL', 'READY', 'PROCESSING', 'QUEUED', 'FAILED'];

interface VideoCatalogProps {
  initialVideos: VideoRecord[];
  messages: Messages;
}

export function VideoCatalog({ initialVideos, messages }: VideoCatalogProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredVideos = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return initialVideos.filter((video) => {
      if (statusFilter !== 'ALL' && video.status !== statusFilter) {
        return false;
      }
      if (!normalized) return true;
      return (
        video.title.toLowerCase().includes(normalized) ||
        video.description.toLowerCase().includes(normalized)
      );
    });
  }, [initialVideos, query, statusFilter]);

  const virtualizer = useVirtualizer({
    count: filteredVideos.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 112,
    overscan: 5,
    initialRect: { width: 800, height: 600 },
  });

  const virtualItems = virtualizer.getVirtualItems();
  const rowsToRender =
    virtualItems.length > 0
      ? virtualItems.map((item) => ({ index: item.index, start: item.start }))
      : filteredVideos.slice(0, 10).map((_, index) => ({ index, start: index * 112 }));

  return (
    <section className="mt-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <label htmlFor="catalog-search" className="sr-only">
            {messages.catalog.searchLabel}
          </label>
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={messages.catalog.searchPlaceholder}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={messages.catalog.heading}>
          {FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option;
            const label = option === 'ALL' ? messages.catalog.filterAll : messages.status[option];
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(option)}
                className={
                  active
                    ? 'rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-950'
                    : 'rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-100'
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-zinc-500" aria-live="polite">
        {filteredVideos.length} {messages.catalog.resultsCount}
      </p>

      {filteredVideos.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-10 text-center text-sm text-zinc-500">
          {messages.catalog.emptyState}
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="h-[600px] overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900/30 p-3"
        >
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {rowsToRender.map((virtualRow) => {
              const video = filteredVideos[virtualRow.index];
              if (!video) return null;
              const { thumbnailUrl } = getPlaybackUrls(video);

              return (
                <div
                  key={video.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="pb-3"
                >
                  <Link
                    href={`/videos/${video.id}`}
                    className="flex items-center gap-4 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3 transition-colors hover:border-zinc-600"
                  >
                    <div className="h-20 w-36 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                      {thumbnailUrl ? (
                        <img
                          src={thumbnailUrl}
                          alt={video.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                          HLS
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-medium text-zinc-100">{video.title}</h3>
                      {video.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                          {video.description}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-zinc-500">
                        {(video.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-xs text-zinc-300">
                      {messages.status[video.status]}
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
