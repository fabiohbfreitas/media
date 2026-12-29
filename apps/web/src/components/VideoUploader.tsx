'use client';

import type { CompletedPart, VideoRecord } from '@media/shared';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { Messages } from '@/i18n/messages';

type UploadPhase = 'idle' | 'uploading' | 'paused' | 'completed' | 'aborted' | 'error';

interface ActiveSession {
  videoId: string;
  file: File;
  chunkSizeBytes: number;
  totalParts: number;
  nextPartIndex: number;
  completedParts: CompletedPart[];
}

interface VideoUploaderProps {
  messages: Messages;
  initialVideos: VideoRecord[];
}

export function VideoUploader({ messages, initialVideos }: VideoUploaderProps) {
  const [videos, setVideos] = useState<VideoRecord[]>(initialVideos);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionRef = useRef<ActiveSession | null>(null);
  const pausedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  async function refreshVideos() {
    const res = await fetch('/api/videos');
    if (res.ok) {
      const data = (await res.json()) as { items: VideoRecord[] };
      setVideos(data.items);
    }
  }

  async function runUploadLoop() {
    const session = sessionRef.current;
    if (!session) return;

    pausedRef.current = false;
    setPhase('uploading');
    setErrorMessage(null);

    try {
      while (session.nextPartIndex < session.totalParts) {
        if (pausedRef.current) {
          setPhase('paused');
          return;
        }

        const partNumber = session.nextPartIndex + 1;
        const start = session.nextPartIndex * session.chunkSizeBytes;
        const end = Math.min(start + session.chunkSizeBytes, session.file.size);
        const chunk = session.file.slice(start, end);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        const presignRes = await fetch(`/api/videos/${session.videoId}/parts`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ partNumbers: [partNumber] }),
          signal: controller.signal,
        });

        if (!presignRes.ok) {
          const problem = (await presignRes.json().catch(() => ({}))) as { detail?: string };
          throw new Error(problem.detail ?? 'Failed to presign upload part');
        }

        const { parts } = (await presignRes.json()) as {
          parts: Array<{ partNumber: number; url: string }>;
        };
        const partUrl = parts[0]?.url;
        if (!partUrl) {
          throw new Error('Missing presigned URL');
        }

        const putRes = await fetch(partUrl, {
          method: 'PUT',
          body: chunk,
          signal: controller.signal,
        });

        if (!putRes.ok) {
          throw new Error(`Part ${partNumber} upload failed (${putRes.status})`);
        }

        const etag = putRes.headers.get('ETag') ?? `"part-${partNumber}"`;
        session.completedParts.push({ partNumber, etag });
        session.nextPartIndex += 1;

        setProgress(Math.round((session.nextPartIndex / session.totalParts) * 100));
      }

      const completeRes = await fetch(`/api/videos/${session.videoId}/complete`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ parts: session.completedParts }),
      });

      if (!completeRes.ok) {
        const problem = (await completeRes.json().catch(() => ({}))) as { detail?: string };
        throw new Error(problem.detail ?? 'Failed to complete multipart upload');
      }

      sessionRef.current = null;
      setPhase('completed');
      setTitle('');
      setDescription('');
      setSelectedFile(null);
      await refreshVideos();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (pausedRef.current) {
          setPhase('paused');
          return;
        }
        return;
      }
      setPhase('error');
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected upload error');
    } finally {
      abortControllerRef.current = null;
    }
  }

  async function handleStart(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedFile || !title.trim()) return;

    setErrorMessage(null);
    setProgress(0);
    setPhase('uploading');

    try {
      const createRes = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          filename: selectedFile.name,
          contentType: selectedFile.type || 'video/mp4',
          sizeBytes: selectedFile.size,
        }),
      });

      if (!createRes.ok) {
        const problem = (await createRes.json().catch(() => ({}))) as { detail?: string };
        throw new Error(problem.detail ?? 'Could not start upload');
      }

      const created = (await createRes.json()) as {
        video: VideoRecord;
        chunkSizeBytes: number;
      };

      const totalParts = Math.max(1, Math.ceil(selectedFile.size / created.chunkSizeBytes));
      sessionRef.current = {
        videoId: created.video.id,
        file: selectedFile,
        chunkSizeBytes: created.chunkSizeBytes,
        totalParts,
        nextPartIndex: 0,
        completedParts: [],
      };

      await refreshVideos();
      await runUploadLoop();
    } catch (error) {
      setPhase('error');
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected upload error');
    }
  }

  function handlePause() {
    pausedRef.current = true;
    abortControllerRef.current?.abort();
    setPhase('paused');
  }

  function handleResume() {
    void runUploadLoop();
  }

  async function handleCancel() {
    const session = sessionRef.current;
    pausedRef.current = false;
    abortControllerRef.current?.abort();
    sessionRef.current = null;

    if (session) {
      await fetch(`/api/videos/${session.videoId}/abort`, { method: 'POST' });
      await refreshVideos();
    }

    setProgress(0);
    setPhase('aborted');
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
                <span>
                  {phase === 'uploading' && messages.upload.uploadingStatus}
                  {phase === 'paused' && messages.upload.pausedStatus}
                  {phase === 'completed' && messages.upload.completedStatus}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-full bg-zinc-100 transition-all"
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
                onClick={handlePause}
                className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
              >
                {messages.upload.pauseButton}
              </button>
            )}

            {phase === 'paused' && (
              <button
                type="button"
                onClick={handleResume}
                className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-white"
              >
                {messages.upload.resumeButton}
              </button>
            )}

            {isBusy && (
              <button
                type="button"
                onClick={() => void handleCancel()}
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
