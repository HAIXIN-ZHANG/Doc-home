#!/usr/bin/env bash
set -euo pipefail

fail() { printf '%s\n' "$1" >&2; exit 1; }
mode=${1:-check}
[[ "$mode" == check || "$mode" == draft ]] || fail "Unknown release mode"
[[ "$GITHUB_EVENT_NAME" == workflow_dispatch && "$GITHUB_REF" == refs/heads/main ]] ||
  fail "Dispatch from main only"
[[ "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ ]] || fail "Expected a full commit SHA"
number='(0|[1-9][0-9]*)'
[[ "$VERSION" =~ ^v$number\.$number\.$number$ ]] || fail "Use a stable vMAJOR.MINOR.PATCH tag"

# Capture each API call separately. A failed request must never mean that a tag is available.
repo="repos/$GITHUB_REPOSITORY"
tags=$(gh api --paginate "$repo/tags?per_page=100" --jq '.[].name')
releases=$(gh api --paginate "$repo/releases?per_page=100" --jq '.[].tag_name')
if grep -Fxq "$VERSION" <<< "$tags"$'\n'"$releases"; then
  fail "This tag or release already exists"
fi
head_sha=$(gh api "$repo/commits/main" --jq '.sha')
[[ "$head_sha" == "$GITHUB_SHA" ]] || fail "main moved. Start a fresh run."

run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
printf 'Candidate **%s** at `%s` · %s\n' "$VERSION" "$GITHUB_SHA" "$mode" >> "$GITHUB_STEP_SUMMARY"
if [[ "$mode" == draft ]]; then
  gh release create "$VERSION" --repo "$GITHUB_REPOSITORY" --draft --target "$GITHUB_SHA" \
    --title "DocHome $VERSION" --generate-notes --notes "Verified commit $GITHUB_SHA in $run_url."
fi
