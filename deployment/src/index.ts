import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { CloudFormationCustomResourceEvent, Context } from 'aws-lambda';
import https from 'https';
import url from 'url';
import fs from 'fs';
import path from 'path';

const s3 = new S3Client({});

interface ResponseData {
  [key: string]: string;
}

async function sendResponse(
  event: CloudFormationCustomResourceEvent,
  context: Context,
  status: 'SUCCESS' | 'FAILED',
  data?: ResponseData,
  reason?: string
) {
  const responseBody = JSON.stringify({
    Status: status,
    Reason: reason ?? `See CloudWatch Log Stream: ${context.logStreamName}`,
    PhysicalResourceId: event.LogicalResourceId,
    StackId: event.StackId,
    RequestId: event.RequestId,
    LogicalResourceId: event.LogicalResourceId,
    Data: data ?? {},
  });

  const parsedUrl = url.parse(event.ResponseURL);
  const options = {
    hostname: parsedUrl.hostname,
    port: 443,
    path: parsedUrl.path,
    method: 'PUT',
    headers: {
      'Content-Type': '',
      'Content-Length': responseBody.length,
    },
  };

  return new Promise<void>((resolve, reject) => {
    const req = https.request(options, () => resolve());
    req.on('error', reject);
    req.write(responseBody);
    req.end();
  });
}

function getAllFiles(dirPath: string, basePath: string = dirPath): { relativePath: string; fullPath: string }[] {
  const files: { relativePath: string; fullPath: string }[] = [];
  if (!fs.existsSync(dirPath)) return files;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllFiles(fullPath, basePath));
    } else {
      files.push({
        relativePath: path.relative(basePath, fullPath),
        fullPath,
      });
    }
  }
  return files;
}

function getContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.mjs': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.txt': 'text/plain',
    '.map': 'application/json',
    '.webp': 'image/webp',
  };
  return types[ext] ?? 'application/octet-stream';
}

async function emptyBucket(bucket: string) {
  const listResponse = await s3.send(
    new ListObjectsV2Command({ Bucket: bucket })
  );
  if (!listResponse.Contents || listResponse.Contents.length === 0) return;

  await s3.send(
    new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: listResponse.Contents.map((obj) => ({ Key: obj.Key })),
      },
    })
  );
}

async function deployFiles(sourceDir: string, targetBucket: string, prefix: string = '') {
  const files = getAllFiles(sourceDir);
  console.log(`Deploying ${files.length} files from ${sourceDir} to s3://${targetBucket}/${prefix}`);

  for (const file of files) {
    const key = prefix ? `${prefix}/${file.relativePath}` : file.relativePath;
    const content = fs.readFileSync(file.fullPath);
    await s3.send(
      new PutObjectCommand({
        Bucket: targetBucket,
        Key: key,
        Body: content,
        ContentType: getContentType(file.fullPath),
      })
    );
  }
  console.log(`Deployed ${files.length} files successfully`);
}

export const handler = async (
  event: CloudFormationCustomResourceEvent,
  context: Context
) => {
  console.log('Event:', JSON.stringify(event, null, 2));

  const props = event.ResourceProperties;
  const targetBucket = props.TargetBucket;
  const sourceDir = props.SourceDir; // relative to /var/task/
  const prefix = props.Prefix ?? '';

  try {
    if (event.RequestType === 'Delete') {
      // Empty the bucket on stack deletion
      console.log(`Emptying bucket: ${targetBucket}`);
      await emptyBucket(targetBucket);
      await sendResponse(event, context, 'SUCCESS');
      return;
    }

    // Create or Update: deploy files
    const fullSourceDir = path.join('/var/task', sourceDir);
    if (!fs.existsSync(fullSourceDir)) {
      throw new Error(`Source directory not found: ${fullSourceDir}`);
    }

    // Empty bucket first for clean deploy
    await emptyBucket(targetBucket);
    await deployFiles(fullSourceDir, targetBucket, prefix);

    await sendResponse(event, context, 'SUCCESS', {
      FileCount: String(getAllFiles(fullSourceDir).length),
    });
  } catch (error) {
    console.error('Error:', error);
    await sendResponse(event, context, 'FAILED', undefined, String(error));
  }
};
