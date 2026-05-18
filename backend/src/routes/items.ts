import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { PutCommand, GetCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const itemsRoutes = {
  list: async (_event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: { ':pk': 'ITEMS' },
      })
    );
    return json(200, { items: result.Items ?? [] });
  },

  get: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const id = event.rawPath.split('/').pop()!;
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: 'ITEMS', SK: id },
      })
    );
    if (!result.Item) return json(404, { error: 'Item not found' });
    return json(200, result.Item);
  },

  create: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const body = JSON.parse(event.body ?? '{}');
    const id = crypto.randomUUID();
    const item = {
      PK: 'ITEMS',
      SK: id,
      id,
      ...body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
    return json(201, item);
  },

  update: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const id = event.rawPath.split('/').pop()!;
    const body = JSON.parse(event.body ?? '{}');
    const item = {
      PK: 'ITEMS',
      SK: id,
      id,
      ...body,
      updatedAt: new Date().toISOString(),
    };
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
    return json(200, item);
  },

  delete: async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const id = event.rawPath.split('/').pop()!;
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { PK: 'ITEMS', SK: id },
      })
    );
    return json(200, { deleted: true, id });
  },
};
