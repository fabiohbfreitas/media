import fs from 'node:fs/promises';
import path from 'node:path';
import type { VideoStatus } from '@media/shared';
import { describe, expect, it } from 'vitest';
import { processTranscodeJob } from './processor';

describe('@media/worker processTranscodeJob', () => {
  it('transcodes source video, uploads HLS manifest, segments, and thumbnail, and marks READY', async () => {
    const statuses: Array<{ status: VideoStatus; details?: unknown }> = [];
    const uploaded: Array<{ key: string; contentType: string }> = [];

    const result = await processTranscodeJob(
      {
        videoId: 'vid_abc',
        sourceKey: 'uploads/vid_abc/sample.mp4',
        contentType: 'video/mp4',
        enqueuedAt: '2026-12-29T12:00:00.000Z',
      },
      {
        storage: {
          async downloadSource(_sourceKey, dest) {
            await fs.writeFile(dest, 'fake-mp4-bytes');
          },
          async uploadMediaFile(key, _filePath, contentType) {
            uploaded.push({ key, contentType });
          },
        },
        statusStore: {
          async markStatus(_videoId, status, details) {
            statuses.push({ status, details });
          },
        },
        transcoder: {
          async transcodeToHls(_inputPath, outputDir) {
            const manifestPath = path.join(outputDir, 'index.m3u8');
            const thumbnailPath = path.join(outputDir, 'thumb.jpg');
            const seg0 = path.join(outputDir, 'segment_000.ts');
            await fs.writeFile(manifestPath, '#EXTM3U');
            await fs.writeFile(thumbnailPath, 'jpg');
            await fs.writeFile(seg0, 'ts');
            return { manifestPath, thumbnailPath, segmentPaths: [seg0], durationSeconds: 12 };
          },
        },
      },
    );

    expect(result).toEqual({
      hlsManifestKey: 'media/vid_abc/index.m3u8',
      thumbnailKey: 'media/vid_abc/thumb.jpg',
    });
    expect(statuses.map((s) => s.status)).toEqual(['PROCESSING', 'READY']);
    expect(uploaded).toEqual(
      expect.arrayContaining([
        { key: 'media/vid_abc/index.m3u8', contentType: 'application/vnd.apple.mpegurl' },
        { key: 'media/vid_abc/thumb.jpg', contentType: 'image/jpeg' },
        { key: 'media/vid_abc/segment_000.ts', contentType: 'video/mp2t' },
      ]),
    );
  });

  it('marks video FAILED and rethrows error so SQS can retry or route to DLQ', async () => {
    const statuses: Array<{ status: VideoStatus; errorMessage?: string }> = [];

    await expect(
      processTranscodeJob(
        {
          videoId: 'vid_fail',
          sourceKey: 'uploads/vid_fail/corrupt.mp4',
          contentType: 'video/mp4',
          enqueuedAt: '2026-12-29T12:00:00.000Z',
        },
        {
          storage: {
            async downloadSource(_sourceKey, dest) {
              await fs.writeFile(dest, 'corrupt');
            },
            async uploadMediaFile() {},
          },
          statusStore: {
            async markStatus(_videoId, status, details) {
              statuses.push({ status, errorMessage: details?.errorMessage });
            },
          },
          transcoder: {
            async transcodeToHls() {
              throw new Error('FFmpeg exited with code 1');
            },
          },
        },
      ),
    ).rejects.toThrow('FFmpeg exited with code 1');

    expect(statuses).toEqual([
      { status: 'PROCESSING', errorMessage: undefined },
      { status: 'FAILED', errorMessage: 'FFmpeg exited with code 1' },
    ]);
  });
});
