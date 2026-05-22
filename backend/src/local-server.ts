/**
 * Local development server — wraps the Lambda handler in a plain Node HTTP server.
 * Reads HEDS data from local disk (no S3 needed).
 * Bedrock AI calls still need real AWS credentials in your environment.
 *
 * Start with:  npm run dev
 * Then test:   curl http://localhost:3001/api/health
 */

import * as path from 'path';
import * as http from 'http';

// ── Set env vars BEFORE any other imports load ────────────────────────────────
// Points hedsLoader to local disk instead of S3.
// __dirname when running with `tsx src/local-server.ts` resolves to
// backend/src — so `../../data/heds-data` walks up to the repo root.
process.env.LOCAL_DATA_PATH = path.resolve(__dirname, '../../data/heds-data');
process.env.TABLE_NAME = process.env.TABLE_NAME ?? 'local-mock';
process.env.DATA_BUCKET = process.env.DATA_BUCKET ?? 'local-mock';
process.env.AWS_REGION = process.env.AWS_REGION ?? 'eu-north-1';

// ── Now safe to import the handler ───────────────────────────────────────────
import { handler } from './index';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';

const PORT = 3001;

function buildLambdaEvent(
  req: http.IncomingMessage,
  body: string,
): APIGatewayProxyEventV2 {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const queryParams: Record<string, string> = {};
  url.searchParams.forEach((v, k) => { queryParams[k] = v; });

  return {
    version: '2.0',
    routeKey: '$default',
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    headers: req.headers as Record<string, string>,
    queryStringParameters: queryParams,
    body: body || undefined,
    isBase64Encoded: false,
    requestContext: {
      accountId: 'local',
      apiId: 'local',
      domainName: 'localhost',
      domainPrefix: 'localhost',
      http: {
        method: req.method ?? 'GET',
        path: url.pathname,
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: req.headers['user-agent'] ?? '',
      },
      requestId: 'local-' + Date.now(),
      routeKey: '$default',
      stage: '$default',
      time: new Date().toISOString(),
      timeEpoch: Date.now(),
    },
  } as APIGatewayProxyEventV2;
}

const server = http.createServer(async (req, res) => {
  // Collect request body
  let body = '';
  req.on('data', chunk => { body += chunk.toString(); });

  req.on('end', async () => {
    try {
      const event = buildLambdaEvent(req, body);
      const result = await handler(event);
      const response = result as Record<string, unknown>;

      // Add CORS headers for local frontend dev
      const headers = {
        ...((response.headers ?? {}) as Record<string, string>),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      };

      res.writeHead((response.statusCode as number) ?? 200, headers);
      res.end((response.body as string) ?? '');
    } catch (err) {
      console.error('Server error:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal server error', detail: String(err) }));
    }
  });
});

server.listen(PORT, () => {
  console.log('');
  console.log('  UniPilot Local Server');
  console.log('  ─────────────────────────────────────────');
  console.log(`  API:       http://localhost:${PORT}/api`);
  console.log(`  Health:    http://localhost:${PORT}/api/health`);
  console.log(`  Data:      ${process.env.LOCAL_DATA_PATH}`);
  console.log('');
  console.log('  Endpoints ready:');
  console.log('  POST /api/at-risk');
  console.log('  GET  /api/courses');
  console.log('  GET  /api/progress/:studentId');
  console.log('  POST /api/study-plan        ← uses Bedrock when AWS creds are available');
  console.log('  POST /api/readiness/check   ← uses Bedrock when AWS creds are available');
  console.log('  POST /api/sidebar/chat      ← uses Bedrock when AWS creds are available');
  console.log('');
  console.log('  Press Ctrl+C to stop');
  console.log('');
});
