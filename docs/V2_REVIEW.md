# DocHome V2 review checkpoint · 10 December 2026

Please review tasks 0–5 and the follow-up UI refinement before Drive integration. Report findings in severity order with file and line references, reproduction steps and missing tests. Review only. Do not merge.

## Local checkout

Open `/Users/haixin/.codex/worktrees/dochome-v2/doc-home` on `v2/collect-drive-mcp`. The original project folder is on `portfolio/wrap-up`. The implementation is local. Compare the two pinned commits so later documentation changes do not affect the review.

```sh
git diff --stat 7d42bcc..45c5c3f
git diff 7d42bcc..45c5c3f -- apps scripts
```

Start with [the V2 brief](V2_COLLECT_DRIVE_MCP.md), [API contracts](ASSET_CONTRACTS.md) and [verification evidence](DELIVERY_VERIFICATION.md). The owner requested a UI refinement after task 5. Keep the existing Panda visual style. The older branded page editor in docs/design is an exploration.

## Review priorities

1. Check owner session revocation, public link rotation, access-code limits and isolation between requests, items and uploads. Verify that public responses and logs do not leak credentials or file contents.
2. Check interrupted uploads, digest and file validation, worker retries, uncertain database commits and concurrent review. Confirm that original project media still works.
3. Check that the owner sees pending reviews, waivers and returns accurately, including optional items and multiple files. Verify the distinction between upload progress, submission and acceptance on mobile. Check keyboard sorting and the list state during slow refreshes.
4. Assess the unresolved Next.js 16.4.2 security advisory before any deployment. A successful retry did not fix it.

## Evidence and restart

The latest local checks passed with 176 API unit, 39 web, 36 integration and 7 Chrome tests, plus typecheck, lint and build. Mobile coverage used browser viewports. The Chrome review loop used images. A separate local PDF preview check used a generated fixture. Use fictional data only.

Google setup was deferred. Wait for the owner to confirm the Google Cloud steps in the brief before task 6. Keep credentials out of Git and chat. Continue in order with Drive, MCP, documentation, verification and recording, then a draft PR. Live Google calls belong only to the manual task 9 check. Stop after task 10 without merging.
