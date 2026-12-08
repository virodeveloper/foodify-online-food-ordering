#!/usr/bin/env bash
# Runs the browser system tests against the live AWS deployment and saves the
# output to docs/test-results/6-system-e2e-aws.txt.
#
#   ./scripts/test-aws.sh                 # all 16 tests
#   ./scripts/test-aws.sh --grep "ST-0"   # extra arguments go to Playwright
#
# The site address is read from the CloudFormation stack (or BASE_URL), and the
# admin login from deploy/aws/admin-credentials.local (or ADMIN_EMAIL /
# ADMIN_PASSWORD in the environment). That file is git-ignored.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STACK="${STACK_NAME:-foodify}"
CREDENTIALS="$ROOT/deploy/aws/admin-credentials.local"

if [ -z "${BASE_URL:-}" ]; then
  BASE_URL="$(aws cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" --output text)"
fi
BASE_URL="${BASE_URL%/}"

if [ -z "${ADMIN_PASSWORD:-}" ] && [ -f "$CREDENTIALS" ]; then
  ADMIN_EMAIL="$(grep '^ADMIN_EMAIL=' "$CREDENTIALS" | cut -d= -f2-)"
  ADMIN_PASSWORD="$(grep '^ADMIN_PASSWORD=' "$CREDENTIALS" | cut -d= -f2-)"
fi
unset FORCE_COLOR
export BASE_URL ADMIN_EMAIL ADMIN_PASSWORD NO_COLOR=1 CI=1

OUT="$ROOT/docs/test-results/6-system-e2e-aws.txt"
mkdir -p "$(dirname "$OUT")"
cd "$ROOT/e2e"
{
  echo "\$ BASE_URL=$BASE_URL npx playwright test $*"
  echo
  npx playwright test "$@"
} 2>&1 | tee "$OUT"
