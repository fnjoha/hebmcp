#!/usr/bin/env bash
set -euo pipefail

# Change to the directory containing this script
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

# Load environment from .env file
if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi

# Validate required variables
: "${HEB_STORE_ID:?Must set HEB_STORE_ID in .env}"
: "${HEB_SHOPPING_CONTEXT:?Must set HEB_SHOPPING_CONTEXT in .env}"

export HEB_COOKIE_TSV="$(cat cookies.tsv)"

exec ./node_modules/.bin/tsx src/index.ts
