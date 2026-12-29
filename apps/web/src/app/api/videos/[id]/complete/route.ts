import { CompleteVideoUploadSchema } from '@media/shared';
import { NextResponse } from 'next/server';
import { getTranscodeQueue, getUploadStorage, getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const repo = getVideoRepository();
  const video = await repo.findById(id);

  if (!video) {
    return problemResponse(
      404,
      'Video not found',
      `No video found with id ${id}.`,
      `/api/videos/${id}/complete`,
    );
  }

  if (video.status !== 'UPLOADING' || !video.uploadId) {
    return problemResponse(
      409,
      'Upload not active',
      `Video ${id} cannot be completed from status ${video.status}.`,
      `/api/videos/${id}/complete`,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problemResponse(
      400,
      'Invalid JSON body',
      'Request body must be valid JSON.',
      `/api/videos/${id}/complete`,
    );
  }

  const parsed = CompleteVideoUploadSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      'Validation failed',
      parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '),
      `/api/videos/${id}/complete`,
    );
  }

  await getUploadStorage().completeMultipartUpload(
    video.sourceKey,
    video.uploadId,
    parsed.data.parts,
  );

  const updated = await repo.updateStatus(id, 'QUEUED');

  await getTranscodeQueue().enqueue({
    videoId: id,
    sourceKey: video.sourceKey,
    contentType: video.contentType,
    enqueuedAt: new Date().toISOString(),
  });

  return NextResponse.json({ video: updated });
}
