#!/usr/bin/env bash
# Runs every test level and saves the raw output in docs/test-results/.
#   1. back-end unit tests          (no database)
#   2. back-end integration tests   (real MongoDB in memory + HTTP)
#   3. back-end coverage report
#   4. front-end unit tests
#   5. system tests in a real browser against a running stack
#
# The system tests need the stack to be up:  docker compose up -d --build
# Against AWS:  BASE_URL=http://<public-ip> ADMIN_EMAIL=... ADMIN_PASSWORD=... scripts/run-all-tests.sh
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/test-results"
mkdir -p "$OUT"
unset FORCE_COLOR
export NO_COLOR=1 CI=1
status=0

run() { # run <name> <dir> <command...>
  local name="$1" dir="$2"; shift 2
  echo "== $name"
  ( cd "$ROOT/$dir" && { echo "\$ (cd $dir && $*)"; echo; "$@"; } ) > "$OUT/$name.txt" 2>&1
  local code=$?
  tail -n 6 "$OUT/$name.txt"
  [ $code -eq 0 ] || status=1
}

run 1-backend-unit         Backend  npx vitest run tests/unit --reporter=verbose
run 2-backend-integration  Backend  npx vitest run tests/integration --reporter=verbose
run 3-backend-coverage     Backend  npx vitest run --coverage
run 4-frontend-unit        Frontend npx vitest run --reporter=verbose
run 5-system-e2e           e2e      npx playwright test

exit $status
