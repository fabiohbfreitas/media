import type { ProblemDetails } from '@media/shared';
import { NextResponse } from 'next/server';

export function problemResponse(
  status: number,
  title: string,
  detail?: string,
  instance?: string,
): NextResponse<ProblemDetails> {
  const payload: ProblemDetails = {
    type: `https://httpstatuses.com/${status}`,
    title,
    status,
    ...(detail ? { detail } : {}),
    ...(instance ? { instance } : {}),
  };

  return NextResponse.json(payload, {
    status,
    headers: {
      'content-type': 'application/problem+json; charset=utf-8',
    },
  });
}
