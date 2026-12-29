import crypto from 'node:crypto';
import {
  CreateVideoUploadSchema,
  MULTIPART_CHUNK_SIZE_BYTES,
  type VideoRecord,
} from '@media/shared';
import { NextResponse } from 'next/server';
import { getUploadStorage, getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

function sanitizeFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export async function GET() {
  const videos = await getVideoRepository().list();
  return NextResponse.json({ items: videos });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problemResponse(
      400,
      'Invalid JSON body',
      'Request body must be valid JSON.',
      '/api/videos',
    );
  }

  const parsed = CreateVideoUploadSchema.safeParse(body);
  if (!parsed.success) {
    return problemResponse(
      400,
      'Validation failed',
      parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '),
      '/api/videos',
    );
  }

  const id = `vid_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const sourceKey = `uploads/${id}/${sanitizeFilename(parsed.data.filename)}`;
  const now = new Date().toISOString();

  const { uploadId } = await getUploadStorage().createMultipartUpload(
    sourceKey,
    parsed.data.contentType,
  );

  const video: VideoRecord = {
    id,
    title: parsed.data.title,
    description: parsed.data.description,
    status: 'UPLOADING',
    contentType: parsed.data.contentType,
    sizeBytes: parsed.data.sizeBytes,
    sourceKey,
    uploadId,
    createdAt: now,
    updatedAt: now,
  };

  await getVideoRepository().create(video);

  return NextResponse.json(
    {
      video,
      uploadId,
      chunkSizeBytes: MULTIPART_CHUNK_SIZE_BYTES,
    },
    { status: 201 },
  );
}
