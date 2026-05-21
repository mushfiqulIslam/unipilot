import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, DATA_BUCKET } from '../clients';
import { json } from '../lib/response';

const VALID_KEY_PATTERN = /^[a-zA-Z0-9._\-\/]+\.json$/;

export const dataRoutes = {
  list: async (_event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const result = await s3Client.send(
      new ListObjectsV2Command({ Bucket: DATA_BUCKET })
    );
    const files = (result.Contents ?? []).map((obj) => ({
      key: obj.Key,
      size: obj.Size,
      lastModified: obj.LastModified?.toISOString(),
    }));
    return json(200, { files });
  },

  get: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const key = decodeURIComponent(event.rawPath.replace('/api/data/', ''));
    if (key.includes('..') || key.startsWith('/') || !VALID_KEY_PATTERN.test(key)) {
      return json(400, { error: 'Invalid file path' });
    }
    try {
      const result = await s3Client.send(
        new GetObjectCommand({ Bucket: DATA_BUCKET, Key: key })
      );
      const content = await result.Body?.transformToString();
      const contentType = result.ContentType ?? 'application/octet-stream';

      if (contentType.includes('json')) {
        return json(200, JSON.parse(content ?? '{}'));
      }
      return {
        statusCode: 200,
        headers: { 'Content-Type': contentType },
        body: content ?? '',
      };
    } catch (err) {
      return json(404, { error: 'File not found', key });
    }
  },
};
