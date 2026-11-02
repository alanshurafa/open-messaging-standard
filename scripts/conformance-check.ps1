# One command: recompute every message ID in a fixture file from contracts/CANONICALIZATION.md alone.
#   scripts\conformance-check.ps1 [fixtures.json ...]    (default: fixtures\conformance\messages.json)
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  npx tsx scripts/conformance-check.ts @args
  exit $LASTEXITCODE
} finally {
  Pop-Location
}
