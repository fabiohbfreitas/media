import { TranscodeJobMessageSchema } from '@media/shared';
import { DynamoStatusStore, S3WorkerStorage } from './aws-adapters';
import { FfmpegTranscoder } from './ffmpeg';
import { processTranscodeJob } from './processor';
import { initWorkerSentry } from './sentry';

interface SqsEventRecord {
  messageId: string;
  body: string;
}

interface SqsEvent {
  Records: SqsEventRecord[];
}

interface SqsBatchResponse {
  batchItemFailures: Array<{ itemIdentifier: string }>;
}

let sentryInitialized = false;

export async function handler(event: SqsEvent): Promise<SqsBatchResponse> {
  if (!sentryInitialized) {
    initWorkerSentry();
    sentryInitialized = true;
  }

  const uploadsBucket = process.env.MEDIA_UPLOADS_BUCKET;
  const mediaBucket = process.env.MEDIA_PUBLIC_BUCKET;
  const tableName = process.env.MEDIA_TABLE_NAME;

  if (!uploadsBucket || !mediaBucket || !tableName) {
    throw new Error(
      'Missing required worker environment variables (MEDIA_UPLOADS_BUCKET, MEDIA_PUBLIC_BUCKET, MEDIA_TABLE_NAME)',
    );
  }

  const deps = {
    storage: new S3WorkerStorage(uploadsBucket, mediaBucket),
    statusStore: new DynamoStatusStore(tableName),
    transcoder: new FfmpegTranscoder(),
  };

  const batchItemFailures: Array<{ itemIdentifier: string }> = [];

  for (const record of event.Records) {
    try {
      const job = TranscodeJobMessageSchema.parse(JSON.parse(record.body));
      await processTranscodeJob(job, deps);
    } catch {
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures };
}
