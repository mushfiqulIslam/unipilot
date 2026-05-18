#!/bin/bash
set -euo pipefail

# =============================================================
# Quick frontend-only deploy (faster iteration)
# =============================================================
# Usage: ./scripts/deploy-frontend.sh <team-name>
# =============================================================

TEAM_NAME="${1:-}"
REGION="eu-north-1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

if [ -z "$TEAM_NAME" ]; then
  echo "❌ Usage: ./scripts/deploy-frontend.sh <team-name>"
  exit 1
fi

STACK_NAME="${TEAM_NAME}-hackathon"
FRONTEND_BUCKET_NAME="${TEAM_NAME}-frontend-$(aws sts get-caller-identity --query Account --output text)"

echo "📦 Building frontend..."
cd "$ROOT_DIR/frontend"
npm run build

echo "📤 Uploading to S3..."
aws s3 sync dist/ "s3://$FRONTEND_BUCKET_NAME" --delete --region "$REGION"

DISTRIBUTION_ID=$(aws cloudformation describe-stack-resource \
  --stack-name "$STACK_NAME" \
  --logical-resource-id CloudFrontDistribution \
  --region "$REGION" \
  --query "StackResourceDetail.PhysicalResourceId" \
  --output text)

echo "🔄 Invalidating CloudFront cache..."
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" > /dev/null

echo "✅ Frontend deployed!"
