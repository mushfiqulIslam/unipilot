import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';
import { json } from '../lib/response';

export const teacherRoutes = {
  save: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const { courseUnitId, description } = JSON.parse(event.body ?? '{}');
    if (!courseUnitId || !description) {
      return json(400, { error: 'courseUnitId and description are required' });
    }
    await docClient.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `TEACHER#${courseUnitId}`,
        SK: 'DESCRIPTION',
        courseUnitId,
        description,
        updatedAt: new Date().toISOString(),
      },
    }));
    return json(200, { saved: true });
  },

  get: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const courseUnitId = decodeURIComponent(event.rawPath.split('/api/teacher/description/')[1] ?? '');
    const result = await docClient.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: `TEACHER#${courseUnitId}`, SK: 'DESCRIPTION' },
    }));
    if (!result.Item) return json(200, { description: null });
    return json(200, { description: result.Item.description });
  },
};
