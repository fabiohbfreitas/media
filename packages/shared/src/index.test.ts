import { describe, expect, it } from 'vitest';
import { VideoRecordSchema, VideoStatusSchema } from './index';

describe('@media/shared schemas', () => {
  it('validates a video record', () => {
    const parsed = VideoRecordSchema.parse({
      id: 'vid_123',
      title: 'Intro to HLS',
      status: 'UPLOADING',
      contentType: 'video/mp4',
      sizeBytes: 1024 * 1024,
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
    });

    expect(parsed.description).toBe('');
    expect(parsed.status).toBe('UPLOADING');
  });

  it('rejects unknown video statuses', () => {
    expect(() => VideoStatusSchema.parse('UNKNOWN')).toThrow();
  });
});
