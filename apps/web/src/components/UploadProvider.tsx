'use client';

import type { CompletedPart, VideoRecord } from '@media/shared';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

export type UploadPhase = 'idle' | 'uploading' | 'paused' | 'completed' | 'aborted' | 'error';

interface ActiveSession {
  videoId: string;
  title: string;
  file: File;
  chunkSizeBytes: number;
  totalParts: number;
  nextPartIndex: number;
  completedParts: CompletedPart[];
}

interface UploadContextValue {
  phase: UploadPhase;
  progress: number;
  activeTitle: string | null;
  activeVideoId: string | null;
  errorMessage: string | null;
  startUpload: (input: { title: string; description: string; file: File }) => Promise<void>;
  pauseUpload: () => void;
  resumeUpload: () => void;
  cancelUpload: () => Promise<void>;
}

const UploadContext = createContext<UploadContextValue | null>(null);

function uploadChunkWithProgress(
  url: string,
  chunk: Blob,
  signal: AbortSignal,
  onProgress: (loadedBytes: number) => void,
): Promise<string> {
  if (typeof XMLHttpRequest === 'undefined') {
    return fetch(url, { method: 'PUT', body: chunk, signal }).then((res) => {
      if (!res.ok) throw new Error(`Part upload failed (${res.status})`);
      onProgress(chunk.size);
      return res.headers.get('ETag') ?? '"part"';
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    if (signal.aborted) {
      onAbort();
      return;
    }

    signal.addEventListener('abort', onAbort, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded);
      }
    };

    xhr.onload = () => {
      signal.removeEventListener('abort', onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(chunk.size);
        resolve(xhr.getResponseHeader('ETag') ?? '"part"');
      } else {
        reject(new Error(`Part upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      signal.removeEventListener('abort', onAbort);
      reject(new Error('Network error while uploading part'));
    };

    xhr.send(chunk);
  });
}

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionRef = useRef<ActiveSession | null>(null);
  const pausedRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const runUploadLoop = useCallback(async () => {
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
        const uploadedBeforePart = start;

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

        const etag = await uploadChunkWithProgress(
          partUrl,
          chunk,
          controller.signal,
          (loadedBytes) => {
            const totalLoaded = Math.min(session.file.size, uploadedBeforePart + loadedBytes);
            setProgress(Math.round((totalLoaded / Math.max(1, session.file.size)) * 100));
          },
        );

        session.completedParts.push({ partNumber, etag });
        session.nextPartIndex += 1;
        setProgress(Math.round((end / Math.max(1, session.file.size)) * 100));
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
      setProgress(100);
      setPhase('completed');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (pausedRef.current) {
          setPhase('paused');
        }
        return;
      }
      setPhase('error');
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected upload error');
    } finally {
      abortControllerRef.current = null;
    }
  }, []);

  const startUpload = useCallback(
    async ({ title, description, file }: { title: string; description: string; file: File }) => {
      setErrorMessage(null);
      setProgress(0);
      setActiveTitle(title);
      setActiveVideoId(null);
      setPhase('uploading');

      try {
        const createRes = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            title,
            description,
            filename: file.name,
            contentType: file.type || 'video/mp4',
            sizeBytes: file.size,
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

        const totalParts = Math.max(1, Math.ceil(file.size / created.chunkSizeBytes));
        setActiveVideoId(created.video.id);
        sessionRef.current = {
          videoId: created.video.id,
          title,
          file,
          chunkSizeBytes: created.chunkSizeBytes,
          totalParts,
          nextPartIndex: 0,
          completedParts: [],
        };

        await runUploadLoop();
      } catch (error) {
        setPhase('error');
        setErrorMessage(error instanceof Error ? error.message : 'Unexpected upload error');
      }
    },
    [runUploadLoop],
  );

  const pauseUpload = useCallback(() => {
    pausedRef.current = true;
    abortControllerRef.current?.abort();
    setPhase('paused');
  }, []);

  const resumeUpload = useCallback(() => {
    void runUploadLoop();
  }, [runUploadLoop]);

  const cancelUpload = useCallback(async () => {
    const session = sessionRef.current;
    pausedRef.current = false;
    abortControllerRef.current?.abort();
    sessionRef.current = null;

    if (session) {
      await fetch(`/api/videos/${session.videoId}/abort`, { method: 'POST' });
    }

    setProgress(0);
    setActiveTitle(null);
    setActiveVideoId(null);
    setPhase('aborted');
  }, []);

  return (
    <UploadContext.Provider
      value={{
        phase,
        progress,
        activeTitle,
        activeVideoId,
        errorMessage,
        startUpload,
        pauseUpload,
        resumeUpload,
        cancelUpload,
      }}
    >
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload(): UploadContextValue {
  const ctx = useContext(UploadContext);
  if (!ctx) {
    throw new Error('useUpload must be used within UploadProvider');
  }
  return ctx;
}
