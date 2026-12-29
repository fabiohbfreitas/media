import { SendMessageCommand, SQSClient } from '@aws-sdk/client-sqs';
import type { TranscodeJobMessage } from '@media/shared';

export interface TranscodeQueue {
  enqueue(job: TranscodeJobMessage): Promise<void>;
}

export class InMemoryTranscodeQueue implements TranscodeQueue {
  readonly jobs: TranscodeJobMessage[] = [];

  async enqueue(job: TranscodeJobMessage): Promise<void> {
    this.jobs.push(job);
  }
}

export class SqsTranscodeQueue implements TranscodeQueue {
  private readonly client: SQSClient;

  constructor(
    private readonly queueUrl: string,
    region: string = process.env.AWS_REGION ?? 'us-east-1',
  ) {
    this.client = new SQSClient({ region });
  }

  async enqueue(job: TranscodeJobMessage): Promise<void> {
    await this.client.send(
      new SendMessageCommand({
        QueueUrl: this.queueUrl,
        MessageBody: JSON.stringify(job),
      }),
    );
  }
}
