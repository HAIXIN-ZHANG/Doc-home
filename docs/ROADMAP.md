# DocHome roadmap

**13 December 2026 · Scope agreed after [Claude’s second review](V2_REVIEW.md)**

Keep DocHome focused on reliable uploads and the existing return-and-replace flow. The [90-second demo](../README.md#website-launch-walkthrough) follows Northbank Studio and Riverside House from [two returns](images/revisions/studio-client.png) to [one replacement](images/revisions/studio-partial.png), [owner review](images/revisions/studio-owner.png) and interrupted MP4 recovery. Studio adoption remains unverified.

| Area | Decision |
| --- | --- |
| Existing project page and collection flow | Keep navigation, media management and the S4/C3 sample. Verify fixes against the [contracts](ASSET_CONTRACTS.md) and [local checks](DELIVERY_VERIFICATION.md). |
| Studio expansion | **Frozen.** No inbox, landing-route rewrite, eight-screen rollout, new S1–S3 or C1–C2 screens, or broader upload type refactor. |
| Figma | **Frozen.** Preserve all six existing frames. Leave 05 States and 06 Scenario B unchanged. |
| Integrations | **Deferred.** If resumed, build read-only MCP before Drive. Follow the [accepted permission policy](V2_REVIEW.md). The original task sequence and MCP write permissions are superseded. |

## Historical proposal · 12 December

The following inventory and six stages preserve the original design rationale. Unchecked tasks and proposed exit criteria are historical. Only the scope above is active.

## Figma coverage

On 12 December the existing **Reference v2** boards gained six editable frames. The original presentation examples remain in the second row. Start with [merchant review](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3384) and [mobile replacement](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-600). These are proposed layouts for the working sample. The current build still uses the original project page and its own checklist styling.

| Step | Desktop · 1440 × 900 | Mobile · 390 × 844 |
| --- | --- | --- |
| Return | [S4.1 · Request a lighter palette](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3387) | [C3.1 · Two files need corrections](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-603) |
| Replace file 2 first | [S4.2 · Compare v2 with feedback on v1](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3508) | [C3.2 · File 1 remains outstanding](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-664) |
| After both revisions are approved | [S4.3 · Download current versions](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3624) | [C4 · Approval receipt](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-717) |

| Figma page | What exists | What to carry forward |
| --- | --- | --- |
| [00 Cover](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=437-2) | Visual Sales Workspace pitch | Preserve as design history. Create a separate cover for the studio story. |
| [01 Foundations](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=435-266) and [02 Components](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=435-267) | Tokens, typography, controls, themes and component examples | Keep evergreen controls, neutral studio surfaces and the navy/sand client example. Check against [Panda](../apps/web/panda.config.ts). |
| [03 Merchant](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-2947) | Three review states and the earlier editor, asset picker and sharing panel | Reuse the compact rows, focused editor and client preview. Replace the sales content picker with request and review actions. |
| [04 Client](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=493-4458) | Two replacement states and a receipt above the earlier arrival, checklist and booking views | Keep sender identity and mobile hierarchy. Add initial submission and interrupted transfer recovery. |
| [05 States](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=435-270) and [06 Scenario B](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=435-271) | Both pages are empty | Frozen. Leave both pages unchanged. |
| [99 Archive](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=66-282) | Original take-home board | Preserve the engineering history. |

The six new states cover S4, C3 and C4. S1–S3, C1–C2, failure states and prototype connections are frozen. [Earlier design notes](design/README.md) also list three open visual issues. Recheck them only for components reused in the new flow.

## Six stages

### 1. Prove one story · demo complete, studio experiment frozen

- [x] Write a one-sentence pitch, a list of fictional assets and a [60–90 second walkthrough](../README.md#website-launch-walkthrough). Pick one project and two roles, studio owner and uploader.
- [x] Use Riverside House from the seed, Northbank Studio as sender and the same three illustrations in the captures, browser demo and README. Describe who sent the link separately from who owns the website.
- [ ] Compare one rehearsal with a shared folder and a checklist. Record where DocHome avoids a follow-up or prevents a wrong version from being used. Record any extra work it creates.

**Exit** — A reviewer can explain why the second illustration needs replacing, what stays approved and what the developer receives. If a shared folder is equally clear, keep the project as an engineering showcase and revisit the usage hypothesis before expanding it.

### 2. Finish the design before rebuilding the UI · frozen

Continue in the existing Reference v2 boards. Keep the earlier exploration below the new frames. The eight screen families are listed below.

| ID | Screen | Must communicate |
| --- | --- | --- |
| S1 | Studio inbox | Project, items waiting on the client, items waiting on the owner, expiry and next action |
| S2 | Request editor | Compact ordered rows, sensible defaults, expandable rules, keyboard ordering and mobile preview |
| S3 | Share | Recipient-facing message, one-time link, optional code, expiry, replacement and revocation consequences |
| S4 | Review | File preview, exact version, accept, return with reason, waiver and approved-only handoff |
| C1 | Client entry | Sender, purpose, due date, code challenge and how to get help |
| C2 | Upload | Item requirements, camera or file picker, progress, interruption and original-file reselection |
| C3 | Replacement | Exact file, reviewer feedback, replacement action and unaffected approvals |
| C4 | Receipt | Submitted, awaiting review, required items satisfied and final approved versions |

- [ ] Connect the eight screens in Figma. Show empty, loading, invalid type/size, wrong code, interrupted upload, verification failure, expired and revoked states.
- [ ] Show 1440 px studio and 390 px client layouts. Specify tablet behavior and check 320 px, long names, keyboard focus, feedback and contrast.
- [ ] Walk through the happy path and a rejected upload with a fresh reviewer. Record which frame or label caused confusion.

**Exit** — Someone can follow both roles through the clickable prototype without narration. Every visible control has a destination or a defined state. Keep unsupported integrations out of the flow.

### 3. Fix the collection rules and isolate the upload engine · rules updated, extraction frozen

Start with failing cases in [rules tests](../apps/api/src/collections/rules.spec.ts) and [collection integration tests](../apps/api/src/collections/collections.integration.spec.ts). The table records the original risks and targets. The checkpoint above lists the subset already implemented.

| Original risk | Target rule and regression check |
| --- | --- |
| A maximum of two files permits approval after one. | Give each explicitly required deliverable its own slot. Test two expected portraits, one received, one still missing. Keep maximum count as a cap. |
| One item-level reason can overwrite another. | Associate each return with its submission and replacement history. Return two files, replace one and preserve the other reason. |
| Expiry also blocks owner review. | Separate link access from review of previously received files. Test upload before expiry and review after expiry. Revoke access without silently deleting history. |
| A complete request can still have optional files awaiting review. | Track required coverage and the review queue separately. Show both in the UI and later MCP results. |
| Shared uploads still use video-specific types and errors. | Extract neutral session types, error codes and browser helpers. Keep the existing video API compatible. Validate each policy independently. |

Use additive migrations and backfill existing rows. Preserve original storage keys, retry behavior and previously published objects. Never delete potentially referenced bytes after an uncertain commit.

**Exit** — The five cases have automated coverage. Existing MP4 playback, range reads, interrupted transfers, hash mismatch and lost-commit recovery still pass.

### 4. Ship the local studio workflow · expansion frozen

- [ ] Replace the hard-coded [demo landing route](../apps/web/src/app/page.tsx) with the studio inbox. Keep the original media workspace reachable from its project.
- [ ] Rework [owner screens](../apps/web/src/features/collections/requests.tsx) and the [mobile checklist](../apps/web/src/app/r/%5Btoken%5D/page.tsx) in small slices. Preserve drafts while switching views and keep link secrets out of caches and logs.
- [x] Show an approved-only handoff with downloads of current versions. Exclude rejected, superseded and pending files. Defer ZIP generation and client MP4 support until the basic flow is useful.

**Exit** — Two independent browser sessions complete the story, including a reload mid-transfer and a replacement. Verify only missing parts are resent. Test keyboard navigation, axe and narrow layouts. Capture the actual build and a short walkthrough. This is the first résumé-ready milestone for the studio story.

### 5. Add integrations · deferred, order revised

- [ ] **Read-only MCP first** (original task 7). Test access restrictions, revocation, audit logs and sensitive-item redaction. Label any file content as untrusted client input.
- [ ] **Drive later** (original task 6), after Google setup confirmation. Test the export queue with a fake client, crash recovery, duplicate prevention, failures and reconnect.
- Any future MCP write scope is limited to `create_request`. Only a human can approve or waive in the UI.

### 6. Package the evidence and decide whether to use it · wider rollout frozen

- [ ] **Tasks 8–10.** Update the pitch, architecture, contracts and setup. Record every passed, failed and skipped check. Capture the final walkthrough and poster from the running build, credit all media, then open a draft PR and stop without merging.
- [ ] Include one interview example about a lost database commit acknowledgement and another about rejecting a superseded file. Distinguish implemented behavior from mockups and plans. Claim no time savings or customer adoption without evidence.
- [ ] Before considering real client use, reassess the remaining TypeORM dependency advisories, review access isolation and retention, add malware scanning, verify backup and deletion behavior, and review deployment risks. Continue using fictional data throughout the portfolio work.

**Exit** — A reviewer can run the project locally, reproduce a recovery case, and follow the demo from request through approval. Document whether the next real studio project would benefit and which evidence supports that conclusion.

## Working agreement

Keep new work small and reviewable. For implementation changes run the [project checks](../README.md) and record results in [delivery verification](DELIVERY_VERIFICATION.md). Update the roadmap checkboxes only after their evidence exists. Keep the original take-home, Figma exploration and actual product captures clearly labeled. Leave booking, CRM, questionnaires, billing and multi-tenant administration outside this iteration.
