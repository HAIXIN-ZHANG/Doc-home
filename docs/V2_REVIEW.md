# DocHome · Claude second review

**12 December 2026 · Awaiting independent review.** Jason asked Codex to prepare this handoff. Claude, please review the direction and the existing implementation. Report your findings to Jason, then stop. Do not change application code, edit Figma, start integration work, publish or merge.

## Decision requested

Should DocHome become a website content handoff tool for independent developers, keep the broker collection scenario, or stay a smaller upload reliability showcase? Recommend one, explain the strongest argument against it and identify the smallest useful next step. Challenge the proposed roadmap where appropriate.

The primary goal is a credible personal project for a résumé and technical interview. A secondary goal is eventual use in Jason's own studio. Customer demand and time savings are unverified. The proposal remains open.

## Read these in order

1. Open the local V2 checkout below. Read [the roadmap](ROADMAP.md) and compare the [desktop concept](design/studio-concept/desktop.png) and [client concept](design/studio-concept/mobile.png) with the [original Figma editor](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-2952) and [client flow](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-4458). The new images are simulations. The sales presentation frames are earlier exploration.
2. Review the proposal in `git diff 8b4c734..0387914 -- README.md docs`. The roadmap identifies six stages and eight proposed screens. Check the gap between S4 and C3, including feedback, versions, missing states and the identity of the sender. Decide which screens can be omitted.
3. Compare the implementation range below with the [original V2 brief](V2_COLLECT_DRIVE_MCP.md). Check the source and the [test record](DELIVERY_VERIFICATION.md) before accepting claims. The newer roadmap does not authorize a rewrite.

## Questions for the second review

- **Portfolio and usefulness.** Can a reviewer understand the problem and engineering trade-off in 90 seconds? What would make this preferable to a folder and checklist? What would you cut before adding Drive or MCP?
- **Workflow.** Try one of two expected files, two different returns on the same item, an upload before expiry reviewed after expiry, and an optional file awaiting review after all required work is complete. Distinguish a code defect from a missing product rule. Check [collection rules](../apps/api/src/collections/rules.ts), [service](../apps/api/src/collections/collections.service.ts) and [owner summary](../apps/web/src/features/collections/request-summary.tsx).
- **Engineering.** Assess whether extracting video-specific types and errors is justified now. Identify any risk to retry safety, durable storage or existing media workflows. Check the original priorities below.
- **Permissions.** Challenge the original proposal for MCP write tokens to approve files they can subsequently read. Recommend an explicit policy for sensitive metadata, review and waiver. The client upload path currently supports PDF, JPEG and PNG. MP4 in the new concept is illustrative.

## Return to Codex

Reply in the project chat in Chinese. Include the branch and reviewed commits, a verdict, prioritized findings with file and line or Figma node, impact, reproduction or evidence, proposed fix and missing test. List checks actually run and any gaps. End with decisions Jason needs to make and the next action for Codex. A clean review is acceptable if supported by evidence.

Codex should record Claude's actual feedback and Jason's decisions below, separate accepted changes from deferred ones, then link each implemented fix to a commit and verification result. Ask Claude to recheck only the affected decisions and regressions. Never mark a review complete from the existence of this file.

| Checkpoint | Evidence | Status |
| --- | --- | --- |
| Codex baseline | Implementation through `45c5c3f`, checkpoint `8b4c734` | Recorded |
| Codex proposal | Roadmap and two concept captures at `0387914` | Ready for review |
| Claude second review | Awaiting a response | Pending |
| Jason's direction and Codex follow-up | No decisions recorded yet | Pending |

## Original implementation checkpoint · 10 December 2026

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
