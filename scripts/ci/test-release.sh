#!/usr/bin/env bash
# Exercise the actual release script against a local GitHub CLI stand-in, never a real credential.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -f "$dir/gh" "$dir/calls" "$dir/summary"; rmdir "$dir"' EXIT
cat > "$dir/gh" <<'MOCK'
#!/usr/bin/env bash
set -eu
case "$*" in
  *'/tags?'*) echo "${TAG:-v0.0.1}" ;;
  *'/releases?'*) echo "${RELEASE:-v0.0.2}" ;;
  *'/commits/main'*) echo "${HEAD_SHA:-$GITHUB_SHA}" ;;
  'release create '*) echo "$*" >> "$CALLS" ;;
  *) exit 2 ;;
esac
MOCK
chmod +x "$dir/gh"
export PATH="$dir:$PATH" CALLS="$dir/calls" GITHUB_STEP_SUMMARY="$dir/summary"
export VERSION=v1.2.3 GITHUB_REF=refs/heads/main GITHUB_EVENT_NAME=workflow_dispatch
export GITHUB_REPOSITORY=example/demo GITHUB_RUN_ID=1 GITHUB_SERVER_URL=https://example.org
export GITHUB_SHA=0123456789abcdef0123456789abcdef01234567
unset GH_TOKEN GITHUB_TOKEN HEAD_SHA RELEASE TAG
reject() {
  if env "$@" bash scripts/ci/release.sh draft 2>/dev/null; then
    echo "Expected rejection for $*" >&2
    exit 1
  fi
}
reject VERSION=v1.2
reject VERSION=v01.2.3
reject 'VERSION=v1.2.3;echo'
reject GITHUB_REF=refs/heads/topic
reject GITHUB_EVENT_NAME=pull_request
reject HEAD_SHA=stale
reject TAG="$VERSION"
reject RELEASE="$VERSION"
bash scripts/ci/release.sh check
test ! -f "$CALLS"
bash scripts/ci/release.sh draft
grep -Fq "release create $VERSION --repo $GITHUB_REPOSITORY --draft --target $GITHUB_SHA " "$CALLS"
test "$(wc -l < "$CALLS")" -eq 1
echo "8 rejected inputs, read-only preview and SHA-pinned draft passed"
