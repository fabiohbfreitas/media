import { FfmpegTranscoder } from './ffmpeg';
import { DynamoStatusStore, pollSqsOnce, S3WorkerStorage } from './aws-adapters';
import { initWorkerSentry } from './sentry';

export { FfmpegTranscoder } from './ffmpeg';
export { processTranscodeJob } from './processor';

export async function startWorker(): Promise<void> {
  initWorkerSentry();

  const queueUrl = process.env.MEDIA_QUEUE_URL;
  const uploadsBucket = process.env.MEDIA_UPLOADS_BUCKET;
  const mediaBucket = process.env.MEDIA_PUBLIC_BUCKET;
  const tableName = process.env.MEDIA_TABLE_NAME;

  if (!queueUrl || !uploadsBucket || !mediaBucket || !tableName) {
    throw new Error(
      'Missing required worker environment variables (MEDIA_QUEUE_URL, MEDIA_UPLOADS_BUCKET, MEDIA_PUBLIC_BUCKET, MEDIA_TABLE_NAME)',
    );
  }

  const deps = {
    storage: new S3WorkerStorage(uploadsBucket, mediaBucket),
    statusStore: new DynamoStatusStore(tableName),
    transcoder: new FfmpegTranscoder(),
  };

  let running = true;
  const stop = () => {
    running = false;
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  while (running) {
    await pollSqsOnce(queueUrl, deps);
  }
}
