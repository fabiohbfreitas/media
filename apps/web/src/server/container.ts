import { LocalUploadStorage, S3UploadStorage, type UploadStorage } from './upload-storage';
import {
  DynamoVideoRepository,
  InMemoryVideoRepository,
  type VideoRepository,
} from './video-repository';

let repositoryInstance: VideoRepository | null = null;
let storageInstance: UploadStorage | null = null;

export function getVideoRepository(): VideoRepository {
  if (!repositoryInstance) {
    const tableName = process.env.MEDIA_TABLE_NAME;
    repositoryInstance = tableName
      ? new DynamoVideoRepository(tableName)
      : new InMemoryVideoRepository();
  }
  return repositoryInstance;
}

export function getUploadStorage(): UploadStorage {
  if (!storageInstance) {
    const bucket = process.env.MEDIA_UPLOADS_BUCKET;
    storageInstance = bucket ? new S3UploadStorage(bucket) : new LocalUploadStorage();
  }
  return storageInstance;
}

export function resetServerContainer(): void {
  repositoryInstance = null;
  storageInstance = null;
}
