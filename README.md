# Learning Futures Hackathon - Fullstack Environment

A ready-to-use serverless TypeScript stack for the Learning Futures Hackathon (May 21-22, 2026). Deploy in minutes, focus on building.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│  CloudFront │────▶│  S3 (React)  │     │  DynamoDB   │
│  (CDN)      │     └──────────────┘     └─────────────┘
│             │                                 ▲
│  /api/*     │────▶┌──────────────┐            │
│             │     │ API Gateway  │────▶┌──────┴──────┐
└─────────────┘     └──────────────┘     │   Lambda    │
                                         │  (Node 20)  │
                                         └──────┬──────┘
                                                │
                                         ┌──────▼──────┐
                                         │  S3 (Data)  │
                                         └─────────────┘
```

- **Frontend**: React + Vite served from S3 via CloudFront
- **Backend**: Lambda function (Node.js 20) behind API Gateway HTTP API
- **Database**: DynamoDB (single-table design, pay-per-request)
- **Storage**: S3 buckets for HEDS JSON dataset and uploads
- **Routing**: CloudFront routes `/api/*` to API Gateway, everything else to the frontend

## Prerequisites

1. **AWS CLI** configured with sandbox credentials (see below)
2. **Node.js 20+** and npm

> **New to AWS or Node?** See our [Local Environment Setup Guide](./SETUP.md) for step-by-step installation instructions.

### Setting up AWS CLI with Innovation Sandbox credentials

Each team gets their own AWS Innovation Sandbox account. To configure the CLI:

1. Acquire a lease for your team's account from the AWS Innovation Sandbox portal at https://learningfutures.opindev.fi/
2. Use "Login to account" button to access the AWS Management Console for your sandbox account.
3. Click "Access keys" to find the temporary AWS credentials for your account.

![Find AWS credentials step 1](./docs/images/aws_credentials_1.png)

4. Copy the credentials (Option 1: Set AWS environment variables) and paste them into your terminal:

![Find AWS credentials step 2](./docs/images/aws_credentials_2.png)

```bash
export AWS_ACCESS_KEY_ID="<your-access-key>"
export AWS_SECRET_ACCESS_KEY="<your-secret-key>"
export AWS_SESSION_TOKEN="<your-session-token>"
```

5. Set AWS region:

```bash
export AWS_REGION="eu-north-1"
```

Alternatively, you can use a named profile in `~/.aws/credentials`:

```ini
[hackathon]
aws_access_key_id = <your-access-key>
aws_secret_access_key = <your-secret-key>
aws_session_token = <your-session-token>
region = eu-north-1
```

Then export `AWS_PROFILE=hackathon` before running the deploy scripts.

### Verify prerequisites

```bash
aws sts get-caller-identity   # Should show your sandbox account ID
node --version                 # Needs Node.js >= 20
```

## AI Coding Assistant (Optional but Recommended)

We recommend [**Kiro**](https://kiro.dev) — AWS's agentic IDE — for vibe-coding this project. It's a standalone editor (VS Code / Code OSS fork) with built-in Claude-powered agents that understand your codebase.

### Install Kiro

```bash
./scripts/install-kiro.sh
```

This uses Homebrew on macOS (`brew install --cask kiro`) and opens [kiro.dev/downloads](https://kiro.dev/downloads) on other platforms. Re-run the script after install to verify.

### Create your AWS Builder ID (free)

Kiro signs in with an **AWS Builder ID** — a free personal identity, **separate from your Innovation Sandbox account**. You need this once, not per hackathon.

1. Launch Kiro: `open -a Kiro` (or from Applications).
2. On the welcome screen, choose **Sign in with AWS Builder ID**.
3. A browser tab opens at `https://view.awsapps.com/start`.
4. Click **Create AWS Builder ID**, enter an email + name, verify the code sent to your inbox, and set a password.
5. Back in Kiro, confirm the device code shown in the browser matches the one in the IDE and click **Allow**.

That's it — Kiro's AI is now active. No credit card, no sandbox impact, account is yours to keep after the hackathon.

### Open the project in Kiro

```bash
open -a Kiro /Users/yourname/path/to/hackathon2026
```

Or `File → Open Folder` inside Kiro.

### How the two identities work together

- **AWS Builder ID** → powers Kiro's AI (chat, agents, code generation).
- **Sandbox `AWS_*` env vars** → still used when Kiro's terminal runs `./scripts/deploy.sh` or any `aws …` command. Export them in the shell you launch Kiro from, exactly like for any other deploy.

> ⚠️ A Kiro agent that runs `aws …` uses whatever sandbox credentials are in your shell. Treat agent loops with the same caution as running CLI commands yourself.

### Don't want Kiro?

Any editor works. Other Claude-powered options include Claude Code (CLI), Cursor, and Continue.dev — none are required to complete the hackathon.

## Quick Start (One Command!)

```bash
# Deploy everything - infrastructure, frontend, backend, AND HEDS dataset
./scripts/deploy.sh your-team-name

# That's it! Your app is live at the CloudFront URL printed at the end.
# The frontend is served, the API works, and the HEDS data is already in S3.
```

**What happens automatically:**
1. Backend Lambda is built and deployed
2. Frontend React app is built and uploaded to S3
3. HEDS files from `/data/heds-data` are uploaded to the data bucket
4. CloudFront, API Gateway, DynamoDB are all provisioned
5. Everything is wired together and functional immediately

## Project Structure

```
├── cloudformation/
│   └── template.yaml       # SAM/CloudFormation infrastructure
├── backend/
│   ├── src/
│   │   ├── index.ts        # Lambda handler entry point
│   │   ├── router.ts       # Simple path-based router
│   │   ├── clients.ts      # AWS SDK clients (DynamoDB, S3)
│   │   └── routes/
│   │       ├── health.ts   # GET /api/health
│   │       ├── items.ts    # CRUD /api/items (example)
│   │       └── data.ts     # GET /api/data (dataset access)
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── main.tsx        # React entry point
│   │   ├── App.tsx         # Router setup
│   │   ├── api.ts          # API client helper
│   │   └── pages/
│   │       ├── Home.tsx    # Health check dashboard
│   │       ├── Data.tsx    # Dataset browser
│   │       └── Items.tsx   # Technical Reference (CRUD example)
│   ├── package.json
│   └── vite.config.ts
├── data/
│   ├── heds-data/          # Official HEDS JSON files (auto-uploaded to S3)
│   ├── statistical/        # Local statistical material (not uploaded by default)
│   └── presentation/       # Local presentation material (not uploaded by default)
├── deployment/
│   └── src/index.ts        # Custom resource (S3 deployer)
├── scripts/
│   ├── deploy.sh           # Full deploy (infra + code + data)
│   ├── deploy-frontend.sh  # Frontend only (fast)
│   ├── deploy-backend.sh   # Backend only
│   └── destroy.sh          # Tear down everything
└── README.md
```

## Development Workflow

To test your changes, deploy them to the AWS Innovation Sandbox:

### Deploy Changes

```bash
# Full deploy (infrastructure + frontend + backend)
./scripts/deploy.sh your-team-name
```

Use the full deploy above when you want to deploy everything.

### Optional: Deploy Only What Changed

These are for faster iteration when you changed only one part. You do not need to run these after a full deploy.

```bash
# Quick frontend-only deploy (~30 seconds)
./scripts/deploy-frontend.sh your-team-name

# Quick backend-only deploy (~60 seconds)
./scripts/deploy-backend.sh your-team-name
```

## Working with the HEDS Dataset

**Auto-deployed**: The official HEDS JSON files under `/data/heds-data` are automatically uploaded to the S3 data bucket when you run `./scripts/deploy.sh`.

By default, `/data/statistical` and `/data/presentation` are **not** uploaded to S3. Teams can still use these files locally, or extend backend routes if they want to expose them through the API.

```bash
# Deploy with the bundled HEDS data:
./scripts/deploy.sh your-team-name
# Done! HEDS files are available via the API.
```

If your team wants additional files in S3, you can upload them manually:

```bash
# Upload a single file
aws s3 cp dataset.json s3://your-team-name-data-ACCOUNT_ID/

# Upload only HEDS directory
aws s3 sync ./data/heds-data/ s3://your-team-name-data-ACCOUNT_ID/
```

Access data from the API:
- `GET /api/data` — List all files in the data bucket
- `GET /api/data/{filename}` — Get file contents (JSON parsed)

Access data from backend code:
```typescript
import { s3Client, DATA_BUCKET } from '../clients';
import { GetObjectCommand } from '@aws-sdk/client-s3';

const result = await s3Client.send(
  new GetObjectCommand({ Bucket: DATA_BUCKET, Key: 'course_unit_01.json' })
);
const data = JSON.parse(await result.Body!.transformToString());
```

## Adding New API Routes

1. Create a new file in `backend/src/routes/`:

```typescript
// backend/src/routes/my-feature.ts
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';

export const myFeatureRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Hello from my feature!' }),
  };
};
```

2. Register it in `backend/src/router.ts`:

```typescript
import { myFeatureRoute } from './routes/my-feature';

// Add to the routes array:
{ method: 'GET', path: /^\/api\/my-feature$/, handler: myFeatureRoute },
```

3. Deploy: `./scripts/deploy-backend.sh your-team-name`

## DynamoDB Usage

The table uses a single-table design with `PK` (partition key) and `SK` (sort key), plus a GSI (`GSI1PK`, `GSI1SK`).

```typescript
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';

// Write
await docClient.send(new PutCommand({
  TableName: TABLE_NAME,
  Item: { PK: 'USER#123', SK: 'PROFILE', name: 'Matti', email: 'matti@example.com' }
}));

// Query
const result = await docClient.send(new QueryCommand({
  TableName: TABLE_NAME,
  KeyConditionExpression: 'PK = :pk',
  ExpressionAttributeValues: { ':pk': 'USER#123' }
}));
```

## Environment Variables (Available in Lambda)

| Variable | Description |
|----------|-------------|
| `TABLE_NAME` | DynamoDB table name |
| `DATA_BUCKET` | S3 bucket with hackathon HEDS dataset |
| `TEAM_NAME` | Your team name |
| `STAGE` | Deployment stage (dev/prod) |

## Cleanup

```bash
./scripts/destroy.sh your-team-name
```

## Common Troubleshooting

- **`ExpiredToken` when running AWS commands**: Sandbox credentials expire periodically. Go back to https://learningfutures.opindev.fi/, open your lease, and copy fresh temporary credentials.
- **API returns 500 errors**: Check Lambda logs in CloudWatch to find the failing request and stack trace.

## Tips

- **Focus on your innovation** — The infra is done, build something unique!
- **Use the Technical Reference page** — See how CRUD operations work, then build your own models.
- **Frontend deploys are fast** — Use `deploy-frontend.sh` for quick iteration
- **The data bucket** is pre-configured with HEDS JSON data — use it directly via the API
