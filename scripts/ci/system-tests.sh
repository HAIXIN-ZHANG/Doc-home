#!/usr/bin/env bash
# Keep private user files and the runner's shared temp directory out of CI artifacts.
set -euo pipefail
cd "$(dirname "$0")/../.."
export TMPDIR
TMPDIR=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/dochome-ci.XXXXXX")
export VIDEO_TEST_FILE="$TMPDIR/wide.mp4"
export PORTRAIT_VIDEO_TEST_FILE="$PWD/scripts/ci/fixtures/tall.mp4"

# MP4 permits a free-space box. Exercise two parts without tracking megabytes of padding.
node <<'JS'
const fs = require('node:fs');
const padding = Buffer.alloc(6 * 1024 * 1024);
padding.writeUInt32BE(padding.length);
padding.write('free', 4);
const clip = fs.readFileSync('scripts/ci/fixtures/wide.mp4');
fs.writeFileSync(process.env.VIDEO_TEST_FILE, Buffer.concat([clip, padding]));
JS
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "evidence=$TMPDIR" >> "$GITHUB_OUTPUT"
fi
pnpm --filter api test:integration
pnpm test:e2e
