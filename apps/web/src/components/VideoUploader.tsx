'use client';

import type { VideoRecord } from '@media/shared';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useUpload } from '@/components/UploadProvider';
import type { Messages } from '@/i18n/messages';

interface VideoUploaderProps {
  messages: Messages;
  initialVideos: VideoRecord[];
}

export function VideoUploader({ messages, initialVideos }: VideoUploaderProps) {
  const {
    phase,
    progress,
    activeTitle,
    activeVideoId,
    errorMessage,
    startUpload,
    pauseUpload,
    resumeUpload,
    cancelUpload,
  } = useUpload();

  const [videos, setVideos] = useState<VideoRecord[]>(initialVideos);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const refreshVideos = useCallback(async () => {
    const res = await fetch('/api/videos');
    if (res.ok) {
      const data = (await res.json()) as { items?: VideoRecord[] };
      setVideos(data.items ?? []);
    }
  }, []);

  useEffect(() => {
    if (phase === 'completed' || phase === 'aborted' || activeVideoId) {
      void refreshVideos();
    }
    if (phase === 'completed') {
      setTitle('');
      setDescription('');
      setSelectedFile(null);
    }
  }, [phase, activeVideoId, refreshVideos]);

  const hasPendingVideos = videos.some(
    (v) => v.status === 'UPLOADING' || v.status === 'QUEUED' || v.status === 'PROCESSING',
  );

  useEffect(() => {
    if (!hasPendingVideos) return;
    const timer = setInterval(() => {
      void refreshVideos();
    }, 2000);
    return () => clearInterval(timer);
  }, [hasPendingVideos, refreshVideos]);

  async function handleStart(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedFile || !title.trim()) return;
    await startUpload({
      title: title.trim(),
      description: description.trim(),
      file: selectedFile,
    });
  }

  const isBusy = phase === 'uploading' || phase === 'paused';

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={handleStart} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-medium text-white">{messages.upload.heading}</h2>

        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="video-title" className="block text-xs font-medium text-zinc-300">
              {messages.upload.titleLabel}
            </label>
            <input
              id="video-title"
              type="text"
              required
              disabled={isBusy}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={messages.upload.titlePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label htmlFor="video-description" className="block text-xs font-medium text-zinc-300">
              {messages.upload.descriptionLabel}
            </label>
            <textarea
              id="video-description"
              rows={2}
              disabled={isBusy}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={messages.upload.descriptionPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label htmlFor="video-file" className="block text-xs font-medium text-zinc-300">
              {messages.upload.fileLabel}
            </label>
            <input
              id="video-file"
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
              disabled={isBusy}
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full text-sm text-zinc-300 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-100 hover:file:bg-zinc-700 disabled:opacity-50"
            />
            <p className="mt-1 text-xs text-zinc-500">{messages.upload.fileHint}</p>
          </div>

          {(phase === 'uploading' || phase === 'paused' || phase === 'completed') && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span className="truncate">
                  {activeTitle ? `${activeTitle} — ` : ''}
                  {phase === 'uploading' && messages.upload.uploadingStatus}
                  {phase === 'paused' && messages.upload.pausedStatus}
                  {phase === 'completed' && messages.upload.completedStatus}
                </span>
                <span className="shrink-0 font-mono">{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-full bg-zinc-100 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {phase === 'aborted' && (
            <p className="text-xs text-amber-400" role="status">
              {messages.upload.abortedStatus}
            </p>
          )}

          {phase === 'error' && errorMessage && (
            <p className="text-xs text-red-400" role="alert">
              {messages.upload.errorPrefix}: {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {!isBusy && (
              <button
                type="submit"
                disabled={!selectedFile || !title.trim()}
                className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {messages.upload.startButton}
              </button>
            )}

            {phase === 'uploading' && (
              <button
                type="button"
                onClick={pauseUpload}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
              >
                {messages.upload.pauseButton}
              </button>
            )}

            {phase === 'paused' && (
              <button
                type="button"
                onClick={resumeUpload}
                className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-white"
              >
                {messages.upload.resumeButton}
              </button>
            )}

            {isBusy && (
              <button
                type="button"
                onClick={() => void cancelUpload()}
                className="rounded-lg border border-red-900/60 px-4 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60"
              >
                {messages.upload.cancelButton}
              </button>
            )}
          </div>
        </div>
      </form>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-medium text-white">{messages.home.recentUploads}</h2>
        {videos.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">{messages.home.emptyUploads}</p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-800">
            {videos.map((video) => (
              <li key={video.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <Link
                    href={`/videos/${video.id}`}
                    className="block truncate text-sm font-medium text-zinc-100 hover:underline"
                  >
                    {video.title}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {(video.sizeBytes / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-xs text-zinc-300">
                  {messages.status[video.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
