import { PresignPartsSchema } from '@media/shared';
import { NextResponse } from 'next/server';
import { getUploadStorage, getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const video = await getVideoRepository().findById(id);

  if (!video) {
    return problemResponse(
      404,
      'Video not found',
      `No video found with id ${id}.`,
      `/api/videos/${id}/parts`,
    );
  }

  if (video.status !== 'UPLOADING' || !video.uploadId) {
    return problemResponse(
      409,
      'Upload not active',
      `Video ${id} is not accepting upload parts (status: ${video.status}).`,
      `/api/videos/${id}/parts`,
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
      `/api/videos/${id}/parts`,
    );
  }

  const parsed = PresignPartsSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      'Validation failed',
      parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '),
      `/api/videos/${id}/parts`,
    );
  }

  const parts = await getUploadStorage().presignUploadParts(
    video.sourceKey,
    video.uploadId,
    parsed.data.partNumbers,
  );

  return NextResponse.json({ parts });
}
