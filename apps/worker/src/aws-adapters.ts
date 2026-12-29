import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { DeleteMessageCommand, ReceiveMessageCommand, SQSClient } from '@aws-sdk/client-sqs';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { TranscodeJobMessageSchema, type VideoStatus } from '@media/shared';
import type { ProcessorDeps, VideoStatusStore, WorkerStorage } from './processor';
import { processTranscodeJob } from './processor';

export class S3WorkerStorage implements WorkerStorage {
  private readonly client: S3Client;

  constructor(
    private readonly uploadsBucket: string,
    private readonly mediaBucket: string,
    region: string = process.env.AWS_REGION ?? 'us-east-1',
  ) {
    this.client = new S3Client({ region });
  }

  async downloadSource(sourceKey: string, destinationPath: string): Promise<void> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.uploadsBucket, Key: sourceKey }),
    );
    if (!response.Body) {
      throw new Error(`Empty S3 body for key ${sourceKey}`);
    }
    await pipeline(response.Body as Readable, fs.createWriteStream(destinationPath));
  }

  async uploadMediaFile(key: string, filePath: string, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.mediaBucket,
        Key: key,
        Body: fs.createReadStream(filePath),
        ContentType: contentType,
        CacheControl: key.endsWith('.ts')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=60',
      }),
    );
  }
}

export class DynamoStatusStore implements VideoStatusStore {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    region: string = process.env.AWS_REGION ?? 'us-east-1',
  ) {
    this.docClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
  }

  async markStatus(
    videoId: string,
    status: VideoStatus,
    details?: {
      hlsManifestKey?: string;
      thumbnailKey?: string;
      durationSeconds?: number;
      errorMessage?: string;
    },
  ): Promise<void> {
    const expressions = ['#status = :status', 'updatedAt = :updatedAt'];
    const values: Record<string, unknown> = {
      ':status': status,
      ':updatedAt': new Date().toISOString(),
    };

    if (details?.hlsManifestKey !== undefined) {
      expressions.push('hlsManifestKey = :hlsManifestKey');
      values[':hlsManifestKey'] = details.hlsManifestKey;
    }
    if (details?.thumbnailKey !== undefined) {
      expressions.push('thumbnailKey = :thumbnailKey');
      values[':thumbnailKey'] = details.thumbnailKey;
    }
    if (details?.durationSeconds !== undefined) {
      expressions.push('durationSeconds = :durationSeconds');
      values[':durationSeconds'] = details.durationSeconds;
    }
    if (details?.errorMessage !== undefined) {
      expressions.push('errorMessage = :errorMessage');
      values[':errorMessage'] = details.errorMessage;
    }

    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { pk: `VIDEO#${videoId}`, sk: 'METADATA' },
        UpdateExpression: `SET ${expressions.join(', ')}`,
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: values,
      }),
    );
  }
}

export async function pollSqsOnce(
  queueUrl: string,
  deps: ProcessorDeps,
  region: string = process.env.AWS_REGION ?? 'us-east-1',
): Promise<number> {
  const sqs = new SQSClient({ region });
  const response = await sqs.send(
    new ReceiveMessageCommand({
      QueueUrl: queueUrl,
      MaxNumberOfMessages: 1,
      WaitTimeSeconds: 20,
    }),
  );

  const messages = response.Messages ?? [];
  let processed = 0;

  for (const msg of messages) {
    if (!msg.Body || !msg.ReceiptHandle) continue;
    const job = TranscodeJobMessageSchema.parse(JSON.parse(msg.Body));
    await processTranscodeJob(job, deps);
    await sqs.send(
      new DeleteMessageCommand({
        QueueUrl: queueUrl,
        ReceiptHandle: msg.ReceiptHandle,
      }),
    );
    processed += 1;
  }

  return processed;
}
