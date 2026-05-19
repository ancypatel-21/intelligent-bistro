#!/bin/bash
set -e

cleanup() {
  kill "$API_PID" 2>/dev/null || true
}
trap cleanup EXIT

cd "$(dirname "$0")"

(cd apps/api && npm run dev) &
API_PID=$!

cd apps/mobile
npx expo start -c