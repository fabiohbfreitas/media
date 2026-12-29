import { InMemoryTranscodeQueue, SqsTranscodeQueue, type TranscodeQueue } from './transcode-queue';
import { LocalUploadStorage, S3UploadStorage, type UploadStorage } from './upload-storage';
import {
  DynamoVideoRepository,
  InMemoryVideoRepository,
  type VideoRepository,
} from './video-repository';

let repositoryInstance: VideoRepository | null = null;
let storageInstance: UploadStorage | null = null;
let queueInstance: TranscodeQueue | null = null;

function isTestEnv(): boolean {
  return (
    process.env.NODE_ENV === 'test' ||
    process.env.VITEST === 'true' ||
    process.env.MEDIA_TEST_MODE === 'true'
  );
}

export function getVideoRepository(): VideoRepository {
  if (!repositoryInstance) {
    const tableName = process.env.MEDIA_TABLE_NAME;
    if (tableName) {
      repositoryInstance = new DynamoVideoRepository(tableName);
    } else if (isTestEnv()) {
      repositoryInstance = new InMemoryVideoRepository();
    } else {
      throw new Error(
        'MEDIA_TABLE_NAME is required. Run the app via `npx sst dev` or set AWS env vars.',
      );
    }
  }
  return repositoryInstance;
}

export function getUploadStorage(): UploadStorage {
  if (!storageInstance) {
    const bucket = process.env.MEDIA_UPLOADS_BUCKET;
    if (bucket) {
      storageInstance = new S3UploadStorage(bucket);
    } else if (isTestEnv()) {
      storageInstance = new LocalUploadStorage();
    } else {
      throw new Error(
        'MEDIA_UPLOADS_BUCKET is required. Run the app via `npx sst dev` or set AWS env vars.',
      );
    }
  }
  return storageInstance;
}

export function getTranscodeQueue(): TranscodeQueue {
  if (!queueInstance) {
    const queueUrl = process.env.MEDIA_QUEUE_URL;
    if (queueUrl) {
      queueInstance = new SqsTranscodeQueue(queueUrl);
    } else if (isTestEnv()) {
      queueInstance = new InMemoryTranscodeQueue();
    } else {
      throw new Error(
        'MEDIA_QUEUE_URL is required. Run the app via `npx sst dev` or set AWS env vars.',
      );
    }
  }
  return queueInstance;
}

export function resetServerContainer(): void {
  repositoryInstance = null;
  storageInstance = null;
  queueInstance = null;
}
