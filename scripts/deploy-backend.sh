#!/bin/bash
set -euo pipefail

# =============================================================
# Quick backend-only deploy (faster iteration)
# =============================================================
# Usage: ./scripts/deploy-backend.sh <team-name>
# =============================================================

TEAM_NAME="${1:-}"
STAGE="${2:-dev}"
REGION="eu-north-1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

if [ -z "$TEAM_NAME" ]; then
  echo "❌ Usage: ./scripts/deploy-backend.sh <team-name>"
  exit 1
fi

STACK_NAME="${TEAM_NAME}-hackathon"
ARTIFACTS_BUCKET="${TEAM_NAME}-cfn-artifacts-$(aws sts get-caller-identity --query Account --output text)"

echo "📦 Building backend..."
cd "$ROOT_DIR/backend"
npm run build

echo "☁️  Deploying..."
cd "$ROOT_DIR/cloudformation"
aws cloudformation package \
  --template-file template.yaml \
  --s3-bucket "$ARTIFACTS_BUCKET" \
  --output-template-file packaged.yaml \
  --region "$REGION"

aws cloudformation deploy \
  --template-file packaged.yaml \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND \
  --parameter-overrides \
    TeamName="$TEAM_NAME" \
    Stage="$STAGE" \
    FrontendDeploymentId="$(date +%s)" \
  --no-fail-on-empty-changeset

echo "✅ Backend deployed!"
