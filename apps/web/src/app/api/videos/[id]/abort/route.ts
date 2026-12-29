import { NextResponse } from 'next/server';
import { getUploadStorage, getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const repo = getVideoRepository();
  const video = await repo.findById(id);

  if (!video) {
    return problemResponse(
      404,
      'Video not found',
      `No video found with id ${id}.`,
      `/api/videos/${id}/abort`,
    );
  }

  if (video.uploadId && video.status === 'UPLOADING') {
    await getUploadStorage().abortMultipartUpload(video.sourceKey, video.uploadId);
  }

  const updated = await repo.updateStatus(id, 'FAILED', {
    errorMessage: 'Upload aborted by user',
  });

  return NextResponse.json({ video: updated });
}
