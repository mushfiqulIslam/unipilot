#!/bin/bash
set -euo pipefail

# =============================================================
# Destroy the entire stack (cleanup)
# =============================================================
# Usage: ./scripts/destroy.sh <team-name>
# =============================================================

TEAM_NAME="${1:-}"
REGION="eu-north-1"

if [ -z "$TEAM_NAME" ]; then
  echo "❌ Usage: ./scripts/destroy.sh <team-name>"
  exit 1
fi

STACK_NAME="${TEAM_NAME}-hackathon"
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)

echo "⚠️  This will DELETE the entire stack: $STACK_NAME"
read -p "Are you sure? (y/N): " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
  echo "Cancelled."
  exit 0
fi

# Empty S3 buckets first (CloudFormation can't delete non-empty buckets)
echo "🗑️  Emptying S3 buckets..."
aws s3 rm "s3://${TEAM_NAME}-frontend-${ACCOUNT_ID}" --recursive --region "$REGION" 2>/dev/null || true
aws s3 rm "s3://${TEAM_NAME}-data-${ACCOUNT_ID}" --recursive --region "$REGION" 2>/dev/null || true
aws s3 rm "s3://${TEAM_NAME}-uploads-${ACCOUNT_ID}" --recursive --region "$REGION" 2>/dev/null || true

echo "☁️  Deleting CloudFormation stack..."
aws cloudformation delete-stack --stack-name "$STACK_NAME" --region "$REGION"
aws cloudformation wait stack-delete-complete --stack-name "$STACK_NAME" --region "$REGION"

# Clean up artifacts bucket
ARTIFACTS_BUCKET="${TEAM_NAME}-cfn-artifacts-${ACCOUNT_ID}"
aws s3 rm "s3://$ARTIFACTS_BUCKET" --recursive --region "$REGION" 2>/dev/null || true
aws s3 rb "s3://$ARTIFACTS_BUCKET" --region "$REGION" 2>/dev/null || true

echo "✅ Stack destroyed."
