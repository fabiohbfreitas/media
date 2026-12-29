import { NextResponse } from 'next/server';
import { getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const video = await getVideoRepository().findById(id);

  if (!video) {
    return problemResponse(
      404,
      'Video not found',
      `No video found with id ${id}.`,
      `/api/videos/${id}`,
    );
  }

  return NextResponse.json({ video });
}
