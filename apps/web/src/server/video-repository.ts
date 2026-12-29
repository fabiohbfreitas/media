import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import type { VideoRecord, VideoStatus } from '@media/shared';

export interface VideoRepository {
  create(video: VideoRecord): Promise<VideoRecord>;
  findById(id: string): Promise<VideoRecord | null>;
  list(): Promise<VideoRecord[]>;
  updateStatus(
    id: string,
    status: VideoStatus,
    patch?: Partial<Pick<VideoRecord, 'uploadId' | 'errorMessage'>>,
  ): Promise<VideoRecord | null>;
}

export class InMemoryVideoRepository implements VideoRepository {
  private readonly store = new Map<string, VideoRecord>();

  async create(video: VideoRecord): Promise<VideoRecord> {
    this.store.set(video.id, video);
    return video;
  }

  async findById(id: string): Promise<VideoRecord | null> {
    return this.store.get(id) ?? null;
  }

  async list(): Promise<VideoRecord[]> {
    return [...this.store.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateStatus(
    id: string,
    status: VideoStatus,
    patch?: Partial<Pick<VideoRecord, 'uploadId' | 'errorMessage'>>,
  ): Promise<VideoRecord | null> {
    const existing = this.store.get(id);
    if (!existing) return null;

    const updated: VideoRecord = {
      ...existing,
      ...patch,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return updated;
  }
}

export class DynamoVideoRepository implements VideoRepository {
  private readonly docClient: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    region: string = process.env.AWS_REGION ?? 'us-east-1',
  ) {
    this.docClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));
  }

  async create(video: VideoRecord): Promise<VideoRecord> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          pk: `VIDEO#${video.id}`,
          sk: 'METADATA',
          ...video,
        },
      }),
    );
    return video;
  }

  async findById(id: string): Promise<VideoRecord | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { pk: `VIDEO#${id}`, sk: 'METADATA' },
      }),
    );
    if (!result.Item) return null;
    const { pk: _pk, sk: _sk, ...video } = result.Item;
    return video as VideoRecord;
  }

  async list(): Promise<VideoRecord[]> {
    const result = await this.docClient.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: 'sk = :sk',
        ExpressionAttributeValues: { ':sk': 'METADATA' },
      }),
    );
    const items = (result.Items ?? []).map(
      ({ pk: _pk, sk: _sk, ...video }) => video as VideoRecord,
    );
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateStatus(
    id: string,
    status: VideoStatus,
    patch?: Partial<Pick<VideoRecord, 'uploadId' | 'errorMessage'>>,
  ): Promise<VideoRecord | null> {
    const now = new Date().toISOString();
    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { pk: `VIDEO#${id}`, sk: 'METADATA' },
        UpdateExpression:
          'SET #status = :status, updatedAt = :updatedAt' +
          (patch?.errorMessage !== undefined ? ', errorMessage = :errorMessage' : ''),
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: {
          ':status': status,
          ':updatedAt': now,
          ...(patch?.errorMessage !== undefined ? { ':errorMessage': patch.errorMessage } : {}),
        },
        ReturnValues: 'ALL_NEW',
      }),
    );
    if (!result.Attributes) return null;
    const { pk: _pk, sk: _sk, ...video } = result.Attributes;
    return video as VideoRecord;
  }
}
