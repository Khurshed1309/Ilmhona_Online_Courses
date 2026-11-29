#!/usr/bin/env bash
set -euo pipefail
: "${AUTH_ORIGIN:=http://localhost:3101}"
case "$AUTH_ORIGIN" in http://localhost:*|http://127.0.0.1:*) ;; *) exit 1 ;; esac
case "${DATABASE_URL:-}" in postgresql://*@localhost:*|postgresql://*@127.0.0.1:*) ;; *) exit 1 ;; esac
test "$DATABASE_URL" = "$DATABASE_URL_UNPOOLED"
fixtures=$(mktemp -d)
export AUTH_ORIGIN AUTH_PROVIDER_FIXTURE=1 AUTH_FIXTURE_MAILBOX="$fixtures/mail.jsonl" AUTH_FIXTURE_FLOWS="$fixtures/flows.json"
export RESEND_API_KEY=fixture AUTH_FROM='Ilmhona <auth@example.test>'
export GOOGLE_CLIENT_ID=fixture-google GOOGLE_CLIENT_SECRET=fixture-secret
node --require ./scripts/auth-test/providers.cjs node_modules/next/dist/bin/next start -H localhost -p "${AUTH_ORIGIN##*:}" > "$fixtures/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -r "$fixtures"' EXIT
if ! curl --retry 15 --retry-connrefused --fail --silent "$AUTH_ORIGIN/api/auth/me" >/dev/null ||
   ! node scripts/auth-test/integration.mjs; then
  cat "$fixtures/server.log"
  exit 1
fi
