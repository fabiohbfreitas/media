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
    const uploadsBucket = new sst.aws.Bucket('UploadsBucket');
    const mediaBucket = new sst.aws.Bucket('MediaBucket', {
      access: 'cloudfront',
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
    });

    const web = new sst.aws.Nextjs('Web', {
      path: 'apps/web',
      link: [uploadsBucket, mediaBucket, mediaTable, transcodeQueue],
    });

    return {
      webUrl: web.url,
      uploadsBucket: uploadsBucket.name,
      mediaBucket: mediaBucket.name,
      mediaTable: mediaTable.name,
      transcodeQueue: transcodeQueue.url,
    };
  },
});
