// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: 'media',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      home: 'aws',
    };
  },
  async run() {
    const uploadsBucket = new sst.aws.Bucket('UploadsBucket', {
      cors: {
        allowHeaders: ['*'],
        allowMethods: ['PUT', 'GET', 'HEAD'],
        allowOrigins: ['*'],
        exposeHeaders: ['ETag'],
        maxAge: '1 hour',
      },
    });

    const mediaBucket = new sst.aws.Bucket('MediaBucket', {
      access: 'cloudfront',
      cors: {
        allowHeaders: ['*'],
        allowMethods: ['GET', 'HEAD'],
        allowOrigins: ['*'],
        maxAge: '1 day',
      },
    });

    const mediaCdn = new sst.aws.Router('MediaCdn', {
      routes: {
        '/*': {
          bucket: mediaBucket,
        },
      },
    });

    const mediaTable = new sst.aws.Dynamo('MediaTable', {
      fields: {
        pk: 'string',
        sk: 'string',
        status: 'string',
        createdAt: 'string',
      },
      primaryIndex: { hashKey: 'pk', rangeKey: 'sk' },
      globalIndexes: {
        StatusCreatedAtIndex: { hashKey: 'status', rangeKey: 'createdAt' },
      },
    });

    const dlq = new sst.aws.Queue('TranscodeDlq');
    const transcodeQueue = new sst.aws.Queue('TranscodeQueue', {
      dlq: dlq.arn,
      visibilityTimeout: '6 minutes',
    });

    transcodeQueue.subscribe({
      handler: 'apps/worker/src/sqs-handler.handler',
      timeout: '5 minutes',
      memory: '2048 MB',
      link: [uploadsBucket, mediaBucket, mediaTable],
      environment: {
        MEDIA_UPLOADS_BUCKET: uploadsBucket.name,
        MEDIA_PUBLIC_BUCKET: mediaBucket.name,
        MEDIA_TABLE_NAME: mediaTable.name,
        SENTRY_DSN: process.env.SENTRY_DSN ?? '',
        SENTRY_ENVIRONMENT: $app.stage,
      },
    });

    const web = new sst.aws.Nextjs('Web', {
      path: 'apps/web',
      link: [uploadsBucket, mediaBucket, mediaTable, transcodeQueue],
      environment: {
        MEDIA_UPLOADS_BUCKET: uploadsBucket.name,
        MEDIA_PUBLIC_BUCKET: mediaBucket.name,
        MEDIA_CDN_URL: mediaCdn.url,
        NEXT_PUBLIC_MEDIA_CDN_URL: mediaCdn.url,
        MEDIA_TABLE_NAME: mediaTable.name,
        MEDIA_QUEUE_URL: transcodeQueue.url,
        SENTRY_DSN: process.env.SENTRY_DSN ?? '',
        NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN ?? '',
        SENTRY_ENVIRONMENT: $app.stage,
      },
    });

    return {
      webUrl: web.url,
      mediaCdnUrl: mediaCdn.url,
      uploadsBucket: uploadsBucket.name,
      mediaBucket: mediaBucket.name,
      mediaTable: mediaTable.name,
      transcodeQueue: transcodeQueue.url,
    };
  },
});
