# Deployment Guide — AWS Innovation Sandbox

Step-by-step guide from zero to deployed app. Total time: ~10 minutes.

---

## Step 1 — Get AWS Sandbox Credentials

Go to the Innovation Sandbox portal: **https://learningfutures.opindev.fi/**

1. Click **"Acquire lease"** for your team's account
2. Click **"Login to account"** to open AWS Console
3. Click **"Access keys"** at the top
4. Copy the **Option 1: environment variables**

It looks like this:

```
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="wJal..."
export AWS_SESSION_TOKEN="IQoJ..."
```

---

## Step 2 — Configure Your Terminal

Paste the 3 `export` lines into your terminal:

```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="wJal..."
export AWS_SESSION_TOKEN="IQoJ..."
export AWS_REGION="eu-north-1"
```

**Verify it works:**

```bash
aws sts get-caller-identity
```

Should show your sandbox account ID. If it says `ExpiredToken`, get fresh credentials from the portal.

---

## Step 3 — Pick a Team Name

Your team name becomes part of all AWS resources. Rules:
- Lowercase letters, numbers, and hyphens only
- Examples: `team-alpha`, `pilot-01`, `unipilot`

---

## Step 4 — Deploy Everything

One command deploys the full stack:

```bash
cd /Users/salmanprottoy/code/unipilot
./scripts/deploy.sh unipilot
```

**What happens automatically (4 steps):**

```
📦 [1/4] Building backend...       # TypeScript → Lambda bundle
📦 [2/4] Building frontend...       # React → static files
📦 [3/4] Building deployer...       # Packages frontend + HEDS dataset
☁️  [4/4] Deploying stack...        # CloudFormation creates everything
```

You'll see resources appearing:

```
   ✅ LambdaFunction — CREATE_COMPLETE
   ✅ DynamoDBTable — CREATE_COMPLETE
   ✅ S3FrontendBucket — CREATE_COMPLETE
   ✅ S3DataBucket — CREATE_COMPLETE
   ✅ ApiGateway — CREATE_COMPLETE
   ✅ CloudFrontDistribution — CREATE_COMPLETE
```

**Time:** ~5 minutes first time, ~2 minutes subsequent deploys.

---

## Step 5 — Get Your URLs

At the end, the script prints everything:

```
============================================
✅ Deployment complete!
============================================

🌐 Application URL:  https://d123abc.cloudfront.net
🔌 Backend API URL:  https://abcd1234.execute-api.eu-north-1.amazonaws.com
❤️  Health endpoint:  https://abcd1234.execute-api.eu-north-1.amazonaws.com/health
📊 Data bucket:       team-name-data-123456789012
🗄️  DynamoDB table:   team-name-hackathon-Table-ABCDEF
```

**Save the API URL** — you'll need it for local development.

---

## Step 6 — Verify It Works

```bash
# Test health endpoint
curl https://YOUR-API-URL/health
# → {"status":"ok","timestamp":"...","team":"unipilot"}

# Test at-risk endpoint
curl -X POST https://YOUR-API-URL/api/at-risk \
  -H "Content-Type: application/json" \
  -d '{"studentId":"hed://09999.opin.fi/OrganizationLearner/OL-001-01"}'
# → {"studentId":"...","programmeName":"...","riskLevel":"green",...}

# Test courses
curl https://YOUR-API-URL/api/courses
# → {"courses":[{...}]}
```

Open the **Application URL** in your browser — you should see the UniPilot dashboard.

---

## Step 7 — Connect Local Frontend

To develop locally while using the deployed backend:

1. Open `frontend/vite.config.ts`
2. Replace the proxy target with your API URL:

```typescript
server: {
  proxy: {
    '/api': {
      target: 'https://abcd1234.execute-api.eu-north-1.amazonaws.com',
      changeOrigin: true,
    },
  },
},
```

3. Start the frontend:

```bash
cd frontend
npm run dev
```

Now `http://localhost:5173` uses your local code but calls the live AWS backend.

---

## Redeploying (After Code Changes)

You don't need to run the full deploy every time. Use targeted scripts:

```bash
# Frontend-only (text/CSS/UI changes)
./scripts/deploy-frontend.sh unipilot    # ~30 seconds

# Backend-only (API/route changes)
./scripts/deploy-backend.sh unipilot     # ~60 seconds

# Full deploy (infrastructure changes, or first time)
./scripts/deploy.sh unipilot             # ~2-5 minutes
```

---

## AWS Sandbox Limits (Important)

```
⏰  Session: 8 hours max
🔄  Credentials expire periodically — re-fetch from portal
📦  Resources auto-destroyed when session ends
💾  DynamoDB data is NOT persisted across sessions
```

**Every new session = fresh deploy.** Your code is safe in Git. Deploy again with the same team name.

---

## Quick Reference

```bash
# Get fresh credentials
# → https://learningfutures.opindev.fi/ → Access keys → Copy

# Set up terminal
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
export AWS_REGION="eu-north-1"

# Verify
aws sts get-caller-identity

# Deploy
./scripts/deploy.sh unipilot

# Test
curl https://YOUR-API-URL/health

# Develop locally (update vite.config.ts proxy first)
cd frontend && npm run dev

# Clean up
./scripts/destroy.sh unipilot
```

---

## Troubleshooting

| Error | Solution |
|-------|----------|
| `ExpiredToken` | Re-fetch credentials from the portal |
| `AccessDenied` | Credentials may have expired or region is wrong |
| `Bucket already exists` | Use a different team name |
| `Stack rollback` | Check: `aws cloudformation describe-stack-events --stack-name unipilot-hackathon` |
| `Bedrock 403` | Ask organizers to add `bedrock:InvokeModel` to the Lambda IAM role |
| `S3 data not found` | Check if `data/heds-data/` directory exists with JSON files |
| TypeScript build errors | Run `npm install` in the failing directory first |

---

## Teardown

```bash
./scripts/destroy.sh unipilot
```

Destroys all AWS resources. Run at end of session to avoid leaving resources behind.
