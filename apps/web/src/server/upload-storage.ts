import crypto from 'node:crypto';
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { CompletedPart } from '@media/shared';

export interface PresignedPartUrl {
  partNumber: number;
  url: string;
}

export interface UploadStorage {
  createMultipartUpload(key: string, contentType: string): Promise<{ uploadId: string }>;
  presignUploadParts(
    key: string,
    uploadId: string,
    partNumbers: number[],
  ): Promise<PresignedPartUrl[]>;
  completeMultipartUpload(key: string, uploadId: string, parts: CompletedPart[]): Promise<void>;
  abortMultipartUpload(key: string, uploadId: string): Promise<void>;
}

export class LocalUploadStorage implements UploadStorage {
  private readonly uploads = new Map<string, Set<number>>();

  async createMultipartUpload(_key: string, _contentType: string): Promise<{ uploadId: string }> {
    const uploadId = `local_${crypto.randomUUID()}`;
    this.uploads.set(uploadId, new Set());
    return { uploadId };
  }

  async presignUploadParts(
    key: string,
    uploadId: string,
    partNumbers: number[],
  ): Promise<PresignedPartUrl[]> {
    return partNumbers.map((partNumber) => ({
      partNumber,
      url: `/api/uploads/local?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&partNumber=${partNumber}`,
    }));
  }

  async completeMultipartUpload(
    _key: string,
    uploadId: string,
    _parts: CompletedPart[],
  ): Promise<void> {
    this.uploads.delete(uploadId);
  }

  async abortMultipartUpload(_key: string, uploadId: string): Promise<void> {
    this.uploads.delete(uploadId);
  }
}

export class S3UploadStorage implements UploadStorage {
  private readonly client: S3Client;

  constructor(
    private readonly bucket: string,
    region: string = process.env.AWS_REGION ?? 'us-east-1',
  ) {
    this.client = new S3Client({ region });
  }

  async createMultipartUpload(key: string, contentType: string): Promise<{ uploadId: string }> {
    const response = await this.client.send(
      new CreateMultipartUploadCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
    );

    if (!response.UploadId) {
      throw new Error('S3 did not return an UploadId');
    }

    return { uploadId: response.UploadId };
  }

  async presignUploadParts(
    key: string,
    uploadId: string,
    partNumbers: number[],
  ): Promise<PresignedPartUrl[]> {
    return Promise.all(
      partNumbers.map(async (partNumber) => {
        const command = new UploadPartCommand({
          Bucket: this.bucket,
          Key: key,
          UploadId: uploadId,
          PartNumber: partNumber,
        });
        const url = await getSignedUrl(this.client, command, { expiresIn: 900 });
        return { partNumber, url };
      }),
    );
  }

  async completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: CompletedPart[],
  ): Promise<void> {
    await this.client.send(
      new CompleteMultipartUploadCommand({
        Bucket: this.bucket,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: {
          Parts: parts
            .slice()
            .sort((a, b) => a.partNumber - b.partNumber)
            .map((part) => ({
              PartNumber: part.partNumber,
              ETag: part.etag,
            })),
        },
      }),
    );
  }

  async abortMultipartUpload(key: string, uploadId: string): Promise<void> {
    await this.client.send(
      new AbortMultipartUploadCommand({
        Bucket: this.bucket,
        Key: key,
        UploadId: uploadId,
      }),
    );
  }
}
