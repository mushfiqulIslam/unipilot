import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';

const dynamoClient = new DynamoDBClient({});
export const docClient = DynamoDBDocumentClient.from(dynamoClient);
export const s3Client = new S3Client({});
 export const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });

export const TABLE_NAME = process.env.TABLE_NAME!;
export const DATA_BUCKET = process.env.DATA_BUCKET!;
