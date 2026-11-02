#!/usr/bin/env bash
# One command: recompute every message ID in a fixture file from contracts/CANONICALIZATION.md alone.
#   scripts/conformance-check.sh [fixtures.json ...]    (default: fixtures/conformance/messages.json)
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
exec npx tsx scripts/conformance-check.ts "$@"
