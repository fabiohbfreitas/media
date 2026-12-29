import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { TranscodeJobMessage, VideoStatus } from '@media/shared';
import * as Sentry from '@sentry/node';
import type { MediaTranscoder } from './ffmpeg';

export interface WorkerStorage {
  downloadSource(sourceKey: string, destinationPath: string): Promise<void>;
  uploadMediaFile(key: string, filePath: string, contentType: string): Promise<void>;
}

export interface VideoStatusStore {
  markStatus(
    videoId: string,
    status: VideoStatus,
    details?: {
      hlsManifestKey?: string;
      thumbnailKey?: string;
      durationSeconds?: number;
      errorMessage?: string;
    },
  ): Promise<void>;
}

export interface ProcessorDeps {
  storage: WorkerStorage;
  statusStore: VideoStatusStore;
  transcoder: MediaTranscoder;
}

export async function processTranscodeJob(
  job: TranscodeJobMessage,
  deps: ProcessorDeps,
): Promise<{ hlsManifestKey: string; thumbnailKey: string }> {
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), `media-${job.videoId}-`));
  const inputPath = path.join(workDir, 'source');
  const outputDir = path.join(workDir, 'out');
  await fs.mkdir(outputDir, { recursive: true });

  await deps.statusStore.markStatus(job.videoId, 'PROCESSING');

  try {
    await deps.storage.downloadSource(job.sourceKey, inputPath);
    const output = await deps.transcoder.transcodeToHls(inputPath, outputDir);

    const prefix = `media/${job.videoId}`;
    const hlsManifestKey = `${prefix}/index.m3u8`;
    const thumbnailKey = `${prefix}/thumb.jpg`;

    await Promise.all([
      deps.storage.uploadMediaFile(
        hlsManifestKey,
        output.manifestPath,
        'application/vnd.apple.mpegurl',
      ),
      deps.storage.uploadMediaFile(thumbnailKey, output.thumbnailPath, 'image/jpeg'),
      ...output.segmentPaths.map((segPath) =>
        deps.storage.uploadMediaFile(`${prefix}/${path.basename(segPath)}`, segPath, 'video/mp2t'),
      ),
    ]);

    await deps.statusStore.markStatus(job.videoId, 'READY', {
      hlsManifestKey,
      thumbnailKey,
      durationSeconds: output.durationSeconds,
    });

    return { hlsManifestKey, thumbnailKey };
  } catch (error) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : 'Unknown transcoding error';
    await deps.statusStore.markStatus(job.videoId, 'FAILED', { errorMessage: message });
    throw error;
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
}
