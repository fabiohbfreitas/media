import type { VideoStatus } from '@media/shared';
import { initWorkerSentry } from './sentry';

export interface TranscodeJob {
  videoId: string;
  sourceKey: string;
}

export function getNextStatusOnStart(): VideoStatus {
  return 'PROCESSING';
}

export function bootstrapWorker(): void {
  initWorkerSentry();
}
