# DocHome · Claude second review

**12 December 2026 · Awaiting independent review.** Jason asked Codex to prepare this handoff. Claude, please review the direction and the existing implementation. Report your findings to Jason, then stop. Do not change application code, edit Figma, start integration work, publish or merge.

**Planned handoff · 13 December 2026, 18:10 Perth time.** A one-time local follow-up will check the existing DocHome conversation for a review before asking Claude. Delivery and review are pending. Review the V2 snapshot through `a8b9e1c`, including the sample at `1cf5cc0`, the six Reference v2 frames and the Next.js patch at `2877755`. Prioritize the nine open API advisories by actual exposure and recommend the smallest safe changes. Keep proposals separate from fixes already verified.

## First audit the working sample

Jason asked for high-confidence fixes and a small working sample before your review. Codex implemented the two sides of one correction flow locally. No new landing page, permission changes on expiry, Drive, MCP or deployment. The product direction is still open.

1. From either local checkout, run `git diff 76d4d1c..1cf5cc0 -- apps scripts`. Use the V2 checkout below to inspect code and evidence. The original project folder still points at the portfolio branch.
2. Follow the [walkthrough](../README.md#website-launch-walkthrough) and compare [mobile before](images/revisions/studio-client.png), [mobile after one correction](images/revisions/studio-partial.png) and [the owner’s view](images/revisions/studio-owner.png). Check that file 1 still needs changes, file 2 v2 shows its original feedback and only file 3 can be downloaded from the approved list at that moment.
3. Audit [admission](../apps/api/src/collections/public.controller.ts), [publication and downloads](../apps/api/src/collections/collections.service.ts), the [migration](../apps/api/src/database/migrations/1792627200005-file-revisions.ts) and [browser tests](../apps/web/e2e/review.spec.ts). Try two concurrent replacements, stale links, interrupted uploads, optional work, a later waiver and an old approved download URL. Check whether a file number without a filename is clear enough on a shared link. Older overwritten feedback is unrecoverable.
4. Review the [latest test results](DELIVERY_VERIFICATION.md) separately from the older checkpoint below. Flag any missing evidence. The V2 Next.js patch is verified. Review the separate API dependency findings before any deployment. Give a verdict on the implemented sample separately from the wider proposal.

## Latest follow-up for audit

- Compare the first rows of [merchant review](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3384) and [mobile replacement](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-600) with the actual browser captures. The proposed sidebar, mobile branding and approval meter are design choices for review. The earlier presentation designs are still below. Assess whether a client can identify each return by number and whether approval counts can be confused with required-item completion.
- The local Next.js fix is `2877755`. Check the targeted dependency diff and the [production build record](DELIVERY_VERIFICATION.md). The nine open API dependency findings are separate from the seven Next.js advisories resolved by this change.

## Decision requested

Should DocHome become a website content handoff tool for independent developers, keep the broker collection scenario, or stay a smaller upload reliability showcase? Recommend one, explain the strongest argument against it and identify the smallest useful next step. Challenge the proposed roadmap where appropriate.

The primary goal is a credible personal project for a résumé and technical interview. A secondary goal is eventual use in Jason's own studio. Customer demand and time savings are unverified. The proposal remains open.

## Then assess the proposed direction

1. Open the local V2 checkout below. Read [the roadmap](ROADMAP.md) and compare the [desktop concept](design/studio-concept/desktop.png) and [client concept](design/studio-concept/mobile.png) with the [original Figma editor](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-2952) and [client flow](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-4460). The new images are simulations. The sales presentation frames are earlier exploration.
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
| Codex working sample | `1cf5cc0` with UI captures, contracts and verification | Ready for audit |
| Claude second review | No receipt or findings recorded. The previous delivery attempt encountered the weekly usage limit. | Pending |
| Jason's direction and Codex follow-up | No decisions recorded yet | Pending |

## Original implementation checkpoint · 10 December 2026

## Local checkout

Open `/Users/haixin/.codex/worktrees/dochome-v2/doc-home` on `v2/collect-drive-mcp`. The original project folder is on `portfolio/wrap-up`. The implementation is local. The older comparison below covers the baseline only. Use the separate range at the top for the new sample.

```sh
git diff --stat 7d42bcc..45c5c3f
git diff 7d42bcc..45c5c3f -- apps scripts
```

Start with [the V2 brief](V2_COLLECT_DRIVE_MCP.md), [API contracts](ASSET_CONTRACTS.md) and [verification evidence](DELIVERY_VERIFICATION.md). The owner requested a UI refinement after task 5. Keep the existing Panda visual style. The older branded page editor in docs/design is an exploration.

## Review priorities

1. Check owner session revocation, public link rotation, access-code limits and isolation between requests, items and uploads. Verify that public responses and logs do not leak credentials or file contents.
2. Check interrupted uploads, digest and file validation, worker retries, uncertain database commits and concurrent review. Confirm that original project media still works.
3. Check that the owner sees pending reviews, waivers and returns accurately, including optional items and multiple files. Verify the distinction between upload progress, submission and acceptance on mobile. Check keyboard sorting and the list state during slow refreshes.
4. Check the later Next.js 16.4.6 verification and separate API audit findings in the delivery record.

## Evidence and restart

At the 10 December checkpoint, local checks passed with 176 API unit, 39 web, 36 integration and 7 Chrome tests, plus typecheck, lint and build. Mobile coverage used browser viewports. The Chrome review loop used images. A separate local PDF preview check used a generated fixture. Use fictional data only.

Google setup was deferred. Wait for the owner to confirm the Google Cloud steps in the brief before task 6. Keep credentials out of Git and chat. Continue in order with Drive, MCP, documentation, verification and recording, then a draft PR. Live Google calls belong only to the manual task 9 check. Stop after task 10 without merging.
