#!/bin/bash
set -euo pipefail

# =============================================================
# Learning Futures Hackathon - One-command deploy script
# =============================================================
# Usage: ./scripts/deploy.sh <team-name>
# Example: ./scripts/deploy.sh team-alpha
#
# This script:
#  1. Builds the backend Lambda
#  2. Builds the frontend React app
#  3. Builds the deployer Lambda (which includes frontend dist + HEDS dataset)
#  4. Deploys the CloudFormation stack
#
# After deployment, the stack's custom resources automatically:
#  - Upload the frontend to S3
#  - Upload the HEDS dataset to S3
#  - Deploy the Lambda code
# =============================================================

TEAM_NAME="${1:-}"
STAGE="${2:-dev}"
REGION="eu-north-1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

if [ -z "$TEAM_NAME" ]; then
  echo "❌ Usage: ./scripts/deploy.sh <team-name> [stage]"
  echo "   Example: ./scripts/deploy.sh team-alpha"
  echo ""
  echo "   team-name: lowercase, no spaces, hyphens ok (e.g. team-alpha)"
  echo "   stage: dev (default) or prod"
  exit 1
fi

# Validate team name
if ! [[ "$TEAM_NAME" =~ ^[a-z0-9-]+$ ]]; then
  echo "❌ Team name must be lowercase alphanumeric with hyphens only"
  exit 1
fi

STACK_NAME="${TEAM_NAME}-hackathon"
ARTIFACTS_BUCKET="${TEAM_NAME}-cfn-artifacts-$(aws sts get-caller-identity --query Account --output text)"

echo "🚀 Deploying hackathon stack for team: $TEAM_NAME"
echo "   Region: $REGION"
echo "   Stage: $STAGE"
echo "   Stack: $STACK_NAME"
echo ""

# Step 1: Install dependencies & build backend
echo "📦 [1/4] Building backend..."
cd "$ROOT_DIR/backend"
npm install
npm run build
echo "✅ Backend built"

# Step 2: Install dependencies & build frontend
echo "📦 [2/4] Building frontend..."
cd "$ROOT_DIR/frontend"
npm install
npm run build
echo "✅ Frontend built"

# Step 3: Build the deployer Lambda (includes frontend + HEDS dataset)
echo "📦 [3/4] Building deployer package..."
cd "$ROOT_DIR/deployment"
npm install
npm run build

# Copy frontend dist into deployer package
rm -rf "$ROOT_DIR/deployment/dist/frontend"
cp -r "$ROOT_DIR/frontend/dist" "$ROOT_DIR/deployment/dist/frontend"

# Copy only HEDS dataset into deployer package
rm -rf "$ROOT_DIR/deployment/dist/data"
if [ -d "$ROOT_DIR/data/heds-data" ]; then
  mkdir -p "$ROOT_DIR/deployment/dist/data"
  cp -r "$ROOT_DIR/data/heds-data" "$ROOT_DIR/deployment/dist/data/heds-data"
else
  echo "❌ Missing required HEDS dataset directory: $ROOT_DIR/data/heds-data"
  echo "   This repository expects the official HEDS JSON files under data/heds-data."
  exit 1
fi
echo "✅ Deployer package built (includes frontend + HEDS dataset)"

# Step 4: Create artifact bucket if it doesn't exist
echo "☁️  [4/4] Deploying CloudFormation stack..."
if ! aws s3 ls "s3://$ARTIFACTS_BUCKET" --region "$REGION" 2>/dev/null; then
  aws s3 mb "s3://$ARTIFACTS_BUCKET" --region "$REGION"
fi

# Package and deploy CloudFormation stack
cd "$ROOT_DIR/cloudformation"
aws cloudformation package \
  --template-file template.yaml \
  --s3-bucket "$ARTIFACTS_BUCKET" \
  --output-template-file packaged.yaml \
  --region "$REGION"

echo "📤 Uploading template and creating changeset..."
aws cloudformation deploy \
  --template-file packaged.yaml \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND \
  --parameter-overrides \
    TeamName="$TEAM_NAME" \
    Stage="$STAGE" \
    FrontendDeploymentId="$(date +%s)" \
  --no-fail-on-empty-changeset &
DEPLOY_PID=$!

# Poll for progress while deploy is running
sleep 5
SEEN_RESOURCES=""
SPINNER_CHARS="⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"
SPINNER_IDX=0
while kill -0 $DEPLOY_PID 2>/dev/null; do
  LATEST=$(aws cloudformation describe-stack-events \
    --stack-name "$STACK_NAME" \
    --region "$REGION" \
    --max-items 10 \
    --query "StackEvents[?ResourceStatus!='CREATE_IN_PROGRESS' && ResourceStatus!='UPDATE_IN_PROGRESS'].[LogicalResourceId,ResourceStatus]" \
    --output text 2>/dev/null)
  HAS_NEW=false
  if [ -n "$LATEST" ]; then
    while IFS=$'\t' read -r resource status; do
      KEY="${resource}:${status}"
      if ! echo "$SEEN_RESOURCES" | grep -qF "$KEY"; then
        SEEN_RESOURCES="${SEEN_RESOURCES}${KEY}"$'\n'
        HAS_NEW=true
        case "$status" in
          *COMPLETE*) echo "   ✅ $resource" ;;
          *FAILED*)  echo "   ❌ $resource — $status" ;;
        esac
      fi
    done <<< "$LATEST"
  fi
  if [ "$HAS_NEW" = false ]; then
    SPINNER_CHAR="${SPINNER_CHARS:$SPINNER_IDX:1}"
    printf "\r   %s Waiting for resources..." "$SPINNER_CHAR"
    SPINNER_IDX=$(( (SPINNER_IDX + 1) % ${#SPINNER_CHARS} ))
  fi
  sleep 5
done
printf "\r                                \r"

# Check if deploy succeeded
wait $DEPLOY_PID
DEPLOY_EXIT=$?
if [ $DEPLOY_EXIT -ne 0 ]; then
  echo "❌ CloudFormation deployment failed!"
  echo "   Check: aws cloudformation describe-stack-events --stack-name $STACK_NAME --region $REGION"
  exit 1
fi

# Get outputs
echo ""
echo "📋 Getting stack outputs..."
CLOUDFRONT_URL=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='CloudFrontUrl'].OutputValue" \
  --output text)

API_URL=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" \
  --output text)

HEALTH_URL="${API_URL%/}/health"

DATA_BUCKET=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='DataBucketName'].OutputValue" \
  --output text)

TABLE_NAME=$(aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='TableName'].OutputValue" \
  --output text)

# Invalidate CloudFront cache
echo "🔄 Invalidating CloudFront cache..."
DISTRIBUTION_ID=$(aws cloudformation describe-stack-resource \
  --stack-name "$STACK_NAME" \
  --logical-resource-id CloudFrontDistribution \
  --region "$REGION" \
  --query "StackResourceDetail.PhysicalResourceId" \
  --output text)
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" > /dev/null 2>&1 || true

echo ""
echo "============================================"
echo "✅ Deployment complete!"
echo "============================================"
echo ""
echo "🌐 Application URL:  $CLOUDFRONT_URL"
echo "🔌 Backend API URL:  $API_URL"
echo "❤️  Health endpoint:   $HEALTH_URL"
echo "📊 Data bucket:      $DATA_BUCKET"
echo "🗄️  DynamoDB table:   $TABLE_NAME"
echo ""
echo "The frontend, backend, and HEDS dataset are all deployed!"
echo ""
echo "HEDS data source: /data/heds-data (auto-synced to S3 on deploy)"
echo "Note: /data/presentation and /data/statistical are kept local by default."
echo "      Teams can expose them from backend if needed."
echo ""
echo "For faster iteration (code changes only):"
echo "  ./scripts/deploy-frontend.sh $TEAM_NAME"
echo "  ./scripts/deploy-backend.sh $TEAM_NAME"
echo "============================================"
