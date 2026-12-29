import { beforeEach, describe, expect, it } from 'vitest';
import { getVideoRepository, resetServerContainer } from '@/server/container';
import { GET } from './route';

describe('GET /api/videos/[id]/events', () => {
  beforeEach(() => {
    resetServerContainer();
  });

  it('returns 404 Problem Details when video does not exist', async () => {
    const res = await GET(new Request('http://localhost/api/videos/missing/events'), {
      params: Promise.resolve({ id: 'missing' }),
    });
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
  });

  it('streams initial status event and closes immediately for READY videos', async () => {
    await getVideoRepository().create({
      id: 'vid_ready',
      title: 'Ready Video',
      description: '',
      status: 'READY',
      contentType: 'video/mp4',
      sizeBytes: 1024,
      sourceKey: 'uploads/vid_ready/video.mp4',
      hlsManifestKey: 'media/vid_ready/index.m3u8',
      thumbnailKey: 'media/vid_ready/thumb.jpg',
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
    });

    const res = await GET(new Request('http://localhost/api/videos/vid_ready/events'), {
      params: Promise.resolve({ id: 'vid_ready' }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const body = await res.text();
    expect(body).toContain('event: status');
    expect(body).toContain('"status":"READY"');
  });
});
