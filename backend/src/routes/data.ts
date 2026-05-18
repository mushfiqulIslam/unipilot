import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, DATA_BUCKET } from '../clients';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const dataRoutes = {
  /** List files in the data bucket */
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

  /** Get a specific file's content (JSON files) from the data bucket */
  get: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const key = decodeURIComponent(event.rawPath.replace('/api/data/', ''));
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
    } catch {
      return json(404, { error: 'File not found', key });
    }
  },
};
