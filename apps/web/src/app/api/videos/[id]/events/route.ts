import type { VideoStatus } from '@media/shared';
import { getVideoRepository } from '@/server/container';
import { problemResponse } from '@/server/problem';

const TERMINAL_STATUSES = new Set<VideoStatus>(['READY', 'FAILED']);

function formatSseEvent(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const repo = getVideoRepository();
  const initial = await repo.findById(id);

  if (!initial) {
    return problemResponse(
      404,
      'Video not found',
      `No video found with id ${id}.`,
      `/api/videos/${id}/events`,
    );
  }

  let intervalId: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let lastStatus = initial.status;
      let lastUpdatedAt = initial.updatedAt;

      controller.enqueue(formatSseEvent('status', initial));

      if (TERMINAL_STATUSES.has(initial.status)) {
        controller.close();
        return;
      }

      const cleanup = () => {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      };

      request.signal.addEventListener('abort', () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      });

      intervalId = setInterval(async () => {
        try {
          const current = await repo.findById(id);
          if (!current) {
            cleanup();
            controller.close();
            return;
          }

          if (current.status !== lastStatus || current.updatedAt !== lastUpdatedAt) {
            lastStatus = current.status;
            lastUpdatedAt = current.updatedAt;
            controller.enqueue(formatSseEvent('status', current));
          }

          if (TERMINAL_STATUSES.has(current.status)) {
            cleanup();
            controller.close();
          }
        } catch {
          cleanup();
          controller.close();
        }
      }, 1500);
    },
    cancel() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
    },
  });
}
