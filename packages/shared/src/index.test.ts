import { describe, expect, it } from 'vitest';
import {
  CompleteVideoUploadSchema,
  CreateVideoUploadSchema,
  MAX_VIDEO_SIZE_BYTES,
  TranscodeJobMessageSchema,
  VideoRecordSchema,
  VideoStatusSchema,
} from './index';

describe('@media/shared schemas', () => {
  it('validates a video record', () => {
    const parsed = VideoRecordSchema.parse({
      id: 'vid_123',
      title: 'Intro to HLS',
      status: 'UPLOADING',
      contentType: 'video/mp4',
      sizeBytes: 1024 * 1024,
      sourceKey: 'uploads/vid_123/intro.mp4',
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
    });

    expect(parsed.description).toBe('');
    expect(parsed.status).toBe('UPLOADING');
  });

  it('rejects unknown video statuses', () => {
    expect(() => VideoStatusSchema.parse('UNKNOWN')).toThrow();
  });

  it('validates multipart upload creation payload and rejects unsupported types or sizes', () => {
    const valid = CreateVideoUploadSchema.parse({
      title: 'Demo',
      filename: 'demo.mp4',
      contentType: 'video/mp4',
      sizeBytes: 10_000_000,
    });
    expect(valid.description).toBe('');

    expect(() =>
      CreateVideoUploadSchema.parse({
        title: 'Bad',
        filename: 'doc.pdf',
        contentType: 'application/pdf',
        sizeBytes: 1000,
      }),
    ).toThrow();

    expect(() =>
      CreateVideoUploadSchema.parse({
        title: 'Huge',
        filename: 'huge.mp4',
        contentType: 'video/mp4',
        sizeBytes: MAX_VIDEO_SIZE_BYTES + 1,
      }),
    ).toThrow();
  });

  it('validates completed multipart parts', () => {
    const parsed = CompleteVideoUploadSchema.parse({
      parts: [{ partNumber: 1, etag: '"abc123"' }],
    });
    expect(parsed.parts).toHaveLength(1);
  });

  it('validates a transcode job message', () => {
    const job = TranscodeJobMessageSchema.parse({
      videoId: 'vid_123',
      sourceKey: 'uploads/vid_123/demo.mp4',
      contentType: 'video/mp4',
      enqueuedAt: '2026-12-29T12:00:00.000Z',
    });
    expect(job.videoId).toBe('vid_123');
  });
});
