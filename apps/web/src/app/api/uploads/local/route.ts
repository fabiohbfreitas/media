import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export async function PUT(request: Request) {
  const buffer = Buffer.from(await request.arrayBuffer());
  const etag = `"${crypto.createHash('md5').update(buffer).digest('hex')}"`;

  return new NextResponse(null, {
    status: 200,
    headers: {
      ETag: etag,
    },
  });
}
