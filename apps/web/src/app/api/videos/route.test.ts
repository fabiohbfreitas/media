import { beforeEach, describe, expect, it } from 'vitest';
import { resetServerContainer } from '@/server/container';
import { POST as abortUpload } from './[id]/abort/route';
import { POST as completeUpload } from './[id]/complete/route';
import { POST as presignParts } from './[id]/parts/route';
import { GET as getVideo } from './[id]/route';
import { GET as listVideos, POST as createVideo } from './route';

describe('Videos multipart upload API', () => {
  beforeEach(() => {
    resetServerContainer();
  });

  it('creates, presigns, completes, and lists a video upload', async () => {
    const createRes = await createVideo(
      new Request('http://localhost/api/videos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: 'Architecture Walkthrough',
          description: 'HLS pipeline demo',
          filename: 'walkthrough.mp4',
          contentType: 'video/mp4',
          sizeBytes: 12 * 1024 * 1024,
        }),
      }),
    );

    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      video: { id: string; status: string };
      uploadId: string;
      chunkSizeBytes: number;
    };
    expect(created.video.status).toBe('UPLOADING');
    expect(created.uploadId).toBeTruthy();

    const presignRes = await presignParts(
      new Request(`http://localhost/api/videos/${created.video.id}/parts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ partNumbers: [1, 2, 3] }),
      }),
      { params: Promise.resolve({ id: created.video.id }) },
    );
    expect(presignRes.status).toBe(200);
    const presigned = (await presignRes.json()) as {
      parts: Array<{ partNumber: number; url: string }>;
    };
    expect(presigned.parts).toHaveLength(3);

    const completeRes = await completeUpload(
      new Request(`http://localhost/api/videos/${created.video.id}/complete`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          parts: [
            { partNumber: 1, etag: '"etag1"' },
            { partNumber: 2, etag: '"etag2"' },
            { partNumber: 3, etag: '"etag3"' },
          ],
        }),
      }),
      { params: Promise.resolve({ id: created.video.id }) },
    );
    expect(completeRes.status).toBe(200);
    const completed = (await completeRes.json()) as { video: { status: string } };
    expect(completed.video.status).toBe('QUEUED');

    const listRes = await listVideos();
    const listBody = (await listRes.json()) as { items: Array<{ id: string }> };
    expect(listBody.items).toHaveLength(1);
    expect(listBody.items[0]?.id).toBe(created.video.id);
  });

  it('returns RFC 9457 Problem Details on validation errors and missing videos', async () => {
    const badRes = await createVideo(
      new Request('http://localhost/api/videos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: '',
          filename: 'bad.txt',
          contentType: 'text/plain',
          sizeBytes: 100,
        }),
      }),
    );
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('content-type')).toContain('application/problem+json');

    const notFoundRes = await getVideo(new Request('http://localhost/api/videos/missing'), {
      params: Promise.resolve({ id: 'missing' }),
    });
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.headers.get('content-type')).toContain('application/problem+json');
  });

  it('aborts an active upload and marks it as FAILED', async () => {
    const createRes = await createVideo(
      new Request('http://localhost/api/videos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: 'Aborted Video',
          filename: 'abort.mp4',
          contentType: 'video/mp4',
          sizeBytes: 5 * 1024 * 1024,
        }),
      }),
    );
    const { video } = (await createRes.json()) as { video: { id: string } };

    const abortRes = await abortUpload(
      new Request(`http://localhost/api/videos/${video.id}/abort`, { method: 'POST' }),
      { params: Promise.resolve({ id: video.id }) },
    );
    expect(abortRes.status).toBe(200);
    const aborted = (await abortRes.json()) as { video: { status: string; errorMessage?: string } };
    expect(aborted.video.status).toBe('FAILED');
    expect(aborted.video.errorMessage).toContain('aborted');
  });
});
