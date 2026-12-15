# Delivery verification

## Portfolio finish · 15 December 2026

The [loopback throttle change](../apps/api/src/http/client-ip.spec.ts) adds six HTTP cases to the API unit suite. After a Jest module-loading failure, the harness now loads the CommonJS throttler after Nest initialises. The focused rerun passed all six cases.

| Local coverage command | Tests passed | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- | --- |
| `pnpm --filter api test:coverage` | 185 in 17 suites | 82.29% | 84.72% | 68.49% | 82.29% |
| `pnpm --filter web test:coverage` | 45 in 6 suites | 81.37% | 81.37% | 75.60% | 81.37% |

These are unit-run results under the [API](../apps/api/jest.config.ts) and [web](../apps/web/jest.config.ts) coverage filters. The API filter omits collections, auth and the shared uploads directory. Integration cases run separately.

The production Next.js rewrite check sent three requests to a temporary loopback receiver. A missing forwarding header stayed absent. Single and chained addresses passed through unchanged. See the [trust boundary](ARCHITECTURE.md#owner-authentication).

All five [hosted checks](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49475245825) passed on `d0d1b88` before the policy refactor. The final unit count includes a [provider test](../apps/api/src/uploads/uploads.service.spec.ts) for document and video policy selection.

The local portfolio run passed frozen installation, typecheck, lint and both builds, 185 API unit tests, 45 web tests, 50 API integration cases (20 assets, 15 videos and 15 collections) and 9 Chrome workflows. Both audits reported zero known vulnerabilities. The [system runner](../scripts/ci/system-tests.sh) used synthetic clips, temporary PostgreSQL memory mounts and isolated S3Mock containers.

In the populated workspace, axe found one `label-content-name-mismatch` at each of 1440, 834 and 390 px. After the request button exposed its visible summary, the same scans returned zero. The review screen at 1440 px stayed at zero. These automated checks used Chrome viewports. The capture-only harness initially failed TypeScript checks. After typing its helpers both capture scenarios passed. The [edited GIF](images/review.gif) measures 1088 × 752, 68 seconds and 1,090,823 bytes.

## Dependency security · 15 December 2026

The lockfile at `17b723d` matched 13 open Dependabot advisories. The full audit counted 17 findings because four advisories matched two installed versions each. Neither audit used exclusions.

| Local check | Before | Updated lockfile |
| --- | --- | --- |
| `pnpm audit --json` | 17 findings across 985 dependencies | 0 across 980 |
| `pnpm audit --prod --json` | 7 findings across 323 dependencies | 0 across 312 |

| Dependency | Dependabot alerts | Resolved version |
| --- | --- | --- |
| cross-spawn | #27, #29, #30 | 7.1.2 |
| fast-uri | #2–5 | 3.1.9 |
| ws | #25 | 8.23.2 |
| glob | #24, #28, #31 | 14.0.9 |
| minimatch | #9, #26 | 11.0.13 |

The [workspace overrides](../pnpm-workspace.yaml) move glob 10 and 13 to 14 and minimatch 10 to 11. Replacing glob 10 also removes minimatch 9 and the production path to cross-spawn. ESLint still uses the unaffected minimatch 3 API. Remove these overrides once upstream ranges allow patched releases and both audits and the regression suite pass without them.

With Node 24.14.1 and pnpm 10.24.0, a clean copy passed frozen installation, typecheck, lint and both production builds. API unit tests passed 178/178, web 45/45, API integration 50/50 and Chrome 9/9. A separate CommonJS check used TypeORM's glob and the Nest CLI's minimatch to find and match all 10 migration files. Windows was not tested.

## CI and release checks · 15 December 2026

The [UI PR](https://github.com/HAIXIN-ZHANG/Doc-home/pull/9) at `38863f8` passed [detection and web checks](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49347957960). Its original workflow skipped API checks. The new [system runner](../scripts/ci/system-tests.sh) passed locally with its own synthetic test clips, 50 integration tests and 9 Chrome workflows. Local draft guards passed 8 rejection cases, a read-only preview and a simulated draft. No live release was created. The [release guide](RELEASING.md) describes the new workflow. Earlier results below reflect their original workflows.

## Review workspace and client corrections · 15 December 2026

Local production checks on the UI branch based on `5a24e6e` used a copy with the locked dependencies, disposable PostgreSQL and S3Mock, and synthetic clips. Typecheck, lint and build passed for both apps. API unit tests passed 178/178, web 45/45, API integration 50/50 and Chrome 9/9. Visual inspection caught incorrect sidebar labels in the first run. The repeat also switches files, verifies approval labels and captures the six [running screens](RUNNING.md#website-launch-walkthrough) at 1440×900 and 390×844. The narrow layout is checked at 320 px. No physical device testing.

## PR #7 local verification · 14 December 2026

The first run tested `fix/v2-review` at `f02b726e2a82a475f4b8d43b299d99ae95cf16d0` with the three review notes pending. The full suite ran again on a clean checkout of `ec25d43fb6816fa6d84fc9aca2cbdb1c2bcc9e4a` after those notes were committed. Both runs passed with the same counts below. Node 24.14.1 and pnpm 10.24.0 ran the checks below. The integration and browser runners used disposable PostgreSQL and S3Mock containers and synthetic MP4s. Existing volumes were preserved.

| Local command | Result |
| --- | --- |
| `pnpm typecheck` | 2 of 2 apps passed |
| `pnpm lint` | 2 of 2 apps passed |
| `pnpm --filter api test:unit` | 178 passed in 15 suites. Unit mode skipped 50 integration cases in 3 suites, all run separately below. |
| `pnpm --filter web test` | 44 passed in 6 suites |
| `pnpm --filter api test:integration` | 50 passed in 3 suites, covering assets (20), videos (15) and collections (15) |
| `pnpm build` | 2 of 2 production builds passed, NestJS API and Next.js with Turbopack |
| `pnpm test:e2e` | 9 of 9 Chrome workflows passed against production builds, including the mocked receipt scenario. The API integration suite covers the real receipt endpoint. |

## Hosted GitHub Actions · 13 December 2026

The original workflow selected all pushes and only PRs into main. The two stacked PRs initially had push evidence only. Commit `8413715` on the V2 branch adds the other two PR targets. GitHub Actions runs change detection, typecheck, lint, tests and production builds for selected apps. Disposable storage and Chrome remain local.

| Draft | Commit and event | Hosted result |
| --- | --- | --- |
| [#6](https://github.com/HAIXIN-ZHANG/Doc-home/pull/6) · portfolio into main | `7d42bcc` · [PR run](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/48518639104) | Detection, API and web passed |
| [#8](https://github.com/HAIXIN-ZHANG/Doc-home/pull/8) · V2 into portfolio | `8413715` · [PR run](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49111261078) and [push](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49111256746) | Detection, API and web passed on both |
| [#7](https://github.com/HAIXIN-ZHANG/Doc-home/pull/7) · fixes into V2 | `5c5f3d8` · [push](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49111047433) | Detection, API and web passed |
| [#7](https://github.com/HAIXIN-ZHANG/Doc-home/pull/7) · demo and review record | `58298d6` · [PR run](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49111720349) and [push](https://github.com/HAIXIN-ZHANG/Doc-home/actions/runs/49111716478) | Detection, API and web passed on both |

Runs above are pinned to the revisions tested. The [current PR checks](https://github.com/HAIXIN-ZHANG/Doc-home/pull/7/checks) include subsequent evidence-only updates. A docs-only push skips both app jobs. A PR run checks the cumulative diff.

## Final local demo verification · 13 December 2026

Northbank Studio collects homepage illustrations from fictional client Maya Chen for Riverside House. The seed creates the project and describes the participants. The browser fixture creates the named request. The desktop update interrupted the first capture run before Playwright reported results. The two disposable containers were removed and the repeat passed all nine workflows. The [owner](images/revisions/studio-owner.png), [phone](images/revisions/studio-client.png) and [partial replacement](images/revisions/studio-partial.png) images were inspected from that production run.

The following checks ran again after replacing all three captures and updating the documentation. Node 24.14.1 and pnpm 10.24.0 ran against disposable local services.

| Local command | Result |
| --- | --- |
| `pnpm typecheck`, `pnpm lint` | Both apps passed both checks |
| `pnpm --filter api test:unit` | 178 passed. The unit runner skipped 50 integration cases, all run separately below. |
| `pnpm --filter web test` | 44 passed |
| `pnpm --filter api test:integration` | 50 passed across assets (20), videos (15) and collections (15) |
| `pnpm build` | API and Next.js Turbopack production builds passed |
| `pnpm test:e2e` | Production Webpack build and all 9 Chrome workflows passed, including axe and narrow viewports |
| Markdown link check | All 13 tracked Markdown files checked for paths, heading anchors and embedded images. All 140 local references resolved. Public HTTPS checks returned 200 for the initial 24 distinct URLs and seven added PR and CI links. Four Figma URLs returned 403 anonymously. Authenticated read-only metadata confirmed the file and all three nodes. The additional #7 run and checks links were also checked via GitHub. |

No deployment, live integrations, Figma edits or physical device checks.

## P2 and P3-a follow-up · 13 December 2026

Local run on `fix/v2-review` after `b23c2d7`, Node 24.14.1, pnpm 10.24.0, disposable PostgreSQL/S3Mock and fictional media.

| Check | Local result |
| --- | --- |
| `pnpm typecheck`, `pnpm lint` | Both apps passed twice, including after narrowing the Chrome assertion. |
| `pnpm --filter api test:unit`, `pnpm --filter web test` | 178 API and 44 web passed. The 50 integration tests skipped in unit mode ran separately. |
| `pnpm --filter api test:integration` | First two attempts failed as detailed below. Both subsequent runs passed all 50 cases (20 assets, 15 videos, 15 collections). |
| `pnpm build` | API and Turbopack web production builds passed. |
| `pnpm test:e2e` | Both production Webpack builds passed. First run passed 8 of 9 workflows. The new receipt assertion also matched the Next.js route announcer. Scoping it to main fixed the test. All 9 passed on rerun. |

The first integration run passed 20 asset, 15 video and 6 collection cases. Nine collection cases failed. The unfixed API returned 410 for an on-time receipt and 404 for an invalid status token. Leftover sessions then exhausted test capacity (429). The second passed 20 + 15 + 7, with eight collection failures. The locked-link test lacked a session secret and returned 500. A queued fixture then displaced later work because the worker processes one upload per tick. An ephemeral test secret, finishing both fixture submissions and canceling the incomplete fixture removed that interference. No production limits changed.

The Chrome receipt test simulates status transitions at the network boundary. The API tests use actual persisted completion times and worker ticks, including exact expiry, late completion, revocation, foreign sessions and single-attempt file rejection. No physical devices, live integrations or deployment.

## V2 review fixes · 13 December 2026

Local `fix/v2-review`, application changes through `f81a53b`, Node 24.14.1 and pnpm 10.24.0. The integration and Chrome runners used disposable PostgreSQL and S3Mock, locally generated MP4s and fictional illustrations.

| Check | Result |
| --- | --- |
| Override install and `pnpm install --offline --frozen-lockfile --ignore-scripts` | Passed. Lockfile reproduced offline. Install warned about deprecated ESLint, glob and whatwg-encoding. |
| `pnpm typecheck` | Both apps passed, including earlier individual API and web checks. |
| `pnpm lint` | Both apps passed on rerun. Initial failure below. |
| `pnpm --filter api test:unit` | 178 passed. The unit runner skipped all 48 integration cases by design. All ran separately below. |
| `pnpm --filter web test` | 44 passed, including client progress, acceptance and owner summary coverage. |
| `pnpm --filter api test:integration` | 48 passed across assets (20), videos (15) and collections (13). Includes rejection without retry, lost commit acknowledgement, expiry, revocation, waiver, request isolation and concurrent replacement. |
| `pnpm build` | API and Next.js Turbopack production builds passed. |
| `pnpm test:e2e` | API and Webpack production builds passed. All 8 Chrome workflows passed, including axe checks, narrow viewports, out-of-order revisions and resumed transfers. |
| `pnpm audit --prod --json` | **Exit 1** across 323 dependencies. Seven findings remain, one critical, two high and four moderate. |

**Earlier runs.** The first integration run passed 20 asset and 15 video tests. The collections suite failed before executing because Jest encountered a CommonJS/ESM cycle loading the throttler. Loading the public controller and throttler dynamically in the harness fixed it. The next run passed 20 + 15 + 12 cases. A later first full run passed the frozen install, typecheck and web lint, then stopped at four API lint errors for untyped response access in the new test. Unit, integration, build and browser checks were skipped in that run. After typing the response and adding a rule-change case, the full rerun above passed.

**Earlier capture scope.** Only the phone images changed in that run. The final production run above supersedes all three captures.

### Production dependency audit

The overrides resolve body-parser to 2.4.0 ([GHSA-27r3-jxmh-p828](https://github.com/advisories/GHSA-27r3-jxmh-p828), request parsing before login) and multer to 2.5.0 ([GHSA-q7qp-rjg7-q26m](https://github.com/advisories/GHSA-q7qp-rjg7-q26m), owner photo uploads). Neither appears in the new audit.

| Remaining via TypeORM | Severity | Advisory |
| --- | --- | --- |
| minimatch | 2 moderate | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| glob | 2 moderate | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| cross-spawn | 1 critical, then 2 high | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |

These findings were deferred at review time and resolved in the [15 December lockfile](#dependency-security--15-december-2026). [TypeORM configuration](../apps/api/src/database/database-options.ts) registers entity and migration classes directly. Requests do not supply discovery patterns. The cross-spawn issues concern Windows command handling through glob’s foreground-child dependency. The nine findings below describe the earlier revision.

## Next.js security patch · 12 December 2026

On the local V2 branch, `next` and `eslint-config-next` moved from 16.4.2 to 16.4.6. The npm bulk advisory query returned seven moderate advisories for 16.4.2 and none for the installed Next.js 16.4.6. The affected ranges end at 16.4.4. The advisories describe [cache isolation](https://github.com/advisories/GHSA-mfr8-8qww-v76h), [nested caches](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8), [binary cache keys](https://github.com/advisories/GHSA-rhh4-g77r-r9qj), [fallback shells](https://github.com/advisories/GHSA-vvgp-ww4w-46vf), [SVG handling](https://github.com/advisories/GHSA-7qx7-33qx-rqx2), [Edge cookies](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) and [forwarded responses](https://github.com/advisories/GHSA-pc58-hwjq-p385). A package match alone does not establish exploitation in this app.

The frozen offline install, typecheck, lint, 178 API unit tests, 40 web tests, 38 disposable integration tests and 8 Chrome workflows passed. Both `pnpm build` (Turbopack) and the Webpack production build in `pnpm test:e2e` succeeded on the first run after upgrading, without the earlier security stop. The historical logs below describe earlier revisions.

**Separate API follow-up** — `pnpm audit --prod` still listed nine advisories across the Nest Express adapter and TypeORM dependency paths, including one critical, four high and four moderate. Review body-parser, multer, minimatch, glob and cross-spawn before deployment. Check upstream compatibility before changing major versions. This patch leaves those dependencies unchanged.

## Per-file replacement sample · 12 December 2026

Local V2 checkout, Node 24.14.1, pnpm 10.24.0. No dependency installation, live integration or changes to regular storage.

| Check | Observed result |
| --- | --- |
| `pnpm typecheck`, `pnpm lint` | Both apps passed |
| `pnpm --filter api test:unit`, `pnpm --filter web test` | 178 API and 40 web passed |
| `pnpm --filter api test:integration` with a synthetic MP4 | 20 asset, 15 video and 3 collection tests passed against disposable PostgreSQL and S3Mock. Includes legacy feedback backfill, rollback protection and out-of-order replacement. |
| `pnpm test:e2e` with two local synthetic MP4s | Nest build, Panda and Next production Webpack build, 8 Chrome tests passed. Includes mobile checklist axe checks, 320 and 390 px viewports, two independent browser sessions, stale targets and owner-only approved downloads. |

[Client](images/revisions/studio-client.png) · [After one replacement](images/revisions/studio-partial.png) · [Reviewer](images/revisions/studio-owner.png). The two MP4s were generated locally using AVFoundation, with a padding box for multipart transfer, and kept outside Git. No real customer media was used. See the [demo and artwork provenance](RUNNING.md#website-launch-walkthrough).

Next.js 16.4.2 stopped the first production build with a security advisory. A repeated local build succeeded. The later V2 patch above supersedes this warning. These checks cover local Chrome only. They do not establish device, hosted CI, deployment or user validation.

## Portfolio verification · 10 December 2026

Local macOS run with Node.js 24.14.1, pnpm 10.24.0, Chrome 158 and Playwright 1.64.1. The existing locked workspace dependencies and Docker images were available locally. No hosted CI result is inferred from these checks.

| Command or check | Result |
| --- | --- |
| `pnpm typecheck` and `pnpm lint` | Both apps passed both commands |
| `pnpm --filter api test` | 157 passed across 12 suites. The 35 integration tests are opt-in and ran separately. |
| `pnpm --filter web test` | 37 passed across four suites |
| `VIDEO_TEST_FILE=… pnpm --filter api test:integration` | 20 asset and 15 video cases passed against disposable PostgreSQL 17 and S3Mock 5.2.3 |
| `pnpm build` | NestJS and the default Next.js Turbopack production build passed on retry |
| `VIDEO_TEST_FILE=… PORTRAIT_VIDEO_TEST_FILE=… pnpm test:e2e` | All four serial Chrome workflows passed with the production Webpack build and isolated storage |
| Playwright with axe-core 4.14.0 | Zero reported violations, including contrast, in the populated project at 1440, 834 and 390 px and the interrupted and wrong-file states at 860 px. The automated caption check was inconclusive for the silent clip. |
| Local Markdown checker and `git diff --check` | All tracked relative links, images and heading fragments resolved. No whitespace errors. |

**Build warning.** Next.js 16.4.2 reported a known security vulnerability and stopped initial builds, including the Webpack build inside E2E. Repeating the commands succeeded with the warning still present. Dependencies were unchanged. Review and upgrade Next.js before exposing this local demo to untrusted traffic.

The earlier workspace captures, since replaced by the [studio walkthrough](RUNNING.md#running-app-screenshots), used a separate Compose project seeded with Riverside House. Chrome uploaded the [CC0 inputs](images/CREDITS.md) through the UI. For the [24.81-second recording](images/recovery.gif), Playwright held back part 1 until part 0 was confirmed, then aborted that request. Parts 0 and 2 returned HTTP 201 before reload. The restored session showed 53%. A same-length copy with one changed byte triggered no PUT. Reselecting the original sent only part 1, followed by finalization, publication and native playback.

The [browser regression](../apps/web/e2e/mixed-assets.spec.ts) also preserves the original filename for the altered input and compares resumed PUTs with the missing indices calculated from the API manifest. Its portrait fixture uses a 90-degree track transform on the landscape MP4. Checks included 320 px overflow, desktop and mobile layouts, and video seeking. These are emulated viewports in Chrome, without physical-device or screen-reader testing.

## Historical evidence · 20 October 2026

Evidence below spans multiple revisions. The October code review reran typechecks, lint and unit/component tests; integration, browser and local build results come from the earlier mixed-asset verification. Documentation-only changes do not constitute another execution of those suites. Hosted CI status is available in [PR #2 checks](https://github.com/HAIXIN-ZHANG/Doc-home/pull/2/checks).

## October local code checks

Executed after the naming and response-validation changes in `1617e4c`:

| Check | Result |
| --- | --- |
| `pnpm typecheck` | Both applications passed |
| `pnpm lint` | Both applications passed |
| `pnpm --filter api test` | 12 suites, 157 passed; 35 opt-in integration cases skipped |
| `pnpm --filter web test` | 4 suites, 37 passed |

That review clarified controller/DTO/entity names and explicit public-field mapping. Mixed-response parsing now verifies every asset's project association before adapting photos to the legacy DTO; a new regression covers a mismatched photo project. No dependency or migration SQL changed.

## Earlier integration, browser and build checks

These passed during the mixed-asset delivery and architecture follow-up, before `1617e4c`. They were not rerun for that final naming/validation review.

| Check | Recorded result |
| --- | --- |
| `VIDEO_TEST_FILE=/absolute/sample.mp4 pnpm --filter api test:integration` | 20 asset + 15 video cases passed with disposable PostgreSQL/S3Mock |
| `pnpm --filter api build` | Passed |
| `pnpm --filter web exec next build --webpack` | Passed; also used by the local E2E runner |
| `pnpm test:e2e` with two external video inputs | Four serial Chrome workflows passed against real API/storage/production web builds |
| Shell syntax / whitespace | Runner and CI change-detection script syntax passed `bash -n`; `git diff --check` passed |

Integration coverage includes existing photo/tombstone migration and rollback guards; preserved originals/IDs; link validation/transaction rollback; correct project/type boundaries; actual receiving-size/admission limits; duplicate and conflicting parts; part/cancel and complete/cancel races; expiry; processing restart and bounded retry; cleanup outage; uncertain storage writes and SQL commit acknowledgement; video Range/416; soft deletion and no resurrection. Fault injection uses in-process test hooks with real SQL/storage boundaries; it is not a claim that arbitrary infrastructure failures have been simulated.

## Browser evidence

The automated run used the existing Playwright and Google Chrome installations, headless, at loopback ports 33500/33501. Tests generate real PNG/JPEG fixtures with the existing Sharp dependency. Input videos and generated runner artifacts stay outside Git; the October screenshots have since been retired.

| Workflow | Verified behavior |
| --- | --- |
| Links and photos | Invalid URL feedback; named/unnamed links; safe new-tab attributes; PNG/JPEG upload and refresh persistence; mixed list has explicit types and hides storage keys |
| Landscape video | Oversize rejection; multipart-session transfer and finalization; native play/pause/seek; exact same-origin 206 bytes; 416 for an unsatisfiable range; refresh persistence |
| Interrupted upload | Intentionally failed PUT; confirmed progress retained; refresh/reselection; wrong-file hash rejected; missing chunks resumed; explicit cancel publishes nothing; confirmed missing recovery ID clears |
| Portrait / mixed deletion | Portrait orientation plays; native player contains it; 1440/834/390/320 widths have no horizontal overflow; video/link/photo delete with confirmations; survivor records persist after refresh; deleted video content is 404 and complete is 410 `ASSET_DELETED` |

The player error message is exercised by dispatching its DOM error event; it does not claim a particular unsupported codec was encoded for that check. Page identity, meaningful content, no framework overlay and no JavaScript page errors were checked. Resource errors for deliberately aborted PUTs, missing-session/content 404 and deleted-complete 410 are expected test outcomes; unexpected console errors fail the suite.

The local successful landscape sample was a user-authorized 15-second H.264/AAC copy, 14,187,243 bytes. The portrait sample is a derived MP4 with a 90-degree track transform, preserving encoded media, not an independently filmed portrait recording. Native intrinsic portrait orientation was checked after playback. The Downloads original was preserved and its over-limit rejection had been verified in increment 6. This is Chrome coverage, not cross-browser certification.

## Repeat the browser checks

Have the existing local PostgreSQL 17 / S3Mock 5.2.3 images and Google Chrome available. Provide two local MP4 files, each at most 20 MiB; the landscape file must exceed 5 MiB to exercise multiple parts. The second file must present in portrait orientation.

```bash
VIDEO_TEST_FILE=/absolute/landscape.mp4 \
PORTRAIT_VIDEO_TEST_FILE=/absolute/portrait.mp4 \
pnpm test:e2e
```

The runner checks port availability, creates dedicated containers with random storage ports, applies migrations/seeds only to its disposable database, generates photo fixtures, builds/starts both apps, runs `apps/web/e2e/mixed-assets.spec.ts`, then stops only its own app processes/containers/anonymous volumes. It prints an external evidence directory containing build/server logs and browser screenshots. It never pulls images, installs dependencies, fetches external link destinations or resets normal Compose volumes. Override `E2E_WEB_PORT` / `E2E_API_PORT` if the default test ports are occupied; `E2E_BROWSER_CHANNEL` selects an already installed Playwright browser channel.

These E2E tests are opt-in local verification, not part of the current hosted CI. The counts here record local execution. Hosted CI status is reported separately in the pull request checks; cloud deployment and real AWS remain outside these checks.

## Historical limits · October 2026

One API/worker instance, 20 MiB MP4, bounded merge buffers and finite container checks. No auth, malware scanning, transcoding, HLS/DASH/CDN, generated poster, restore UI, completed-original purge or full orphan inventory sweeper. Temporary cleanup retries; soft-deleted originals remain stored. A whole-file hash verifies consistency, not safety or authorization. No full accessibility audit, high-concurrency load test, real AWS or other-browser coverage is claimed.

## History and review boundaries

Feature increments and review fixes remain separate. At the user's request, the feature history was made linear on the existing README-only `main`; earlier histories and retired backup branches were preserved in verified external Git bundles. History normalization retained application file trees and did not itself rerun functional tests. A prior audit checked historical source snapshots with existing dependencies; it was not a frozen reinstall or a full browser/integration/build run for every commit.

## October mixed-asset screenshots

The October captures used a development server and manually added records. They were removed because the video source could not be verified. The browser results above describe the historical run.

## V2 local checks · 10 December 2026

Each row covers `pnpm typecheck`, `pnpm lint`, `pnpm --filter api test`, `pnpm --filter web test`, `pnpm build`, `pnpm --filter api test:integration` and `pnpm test:e2e`. Integration and browser runs used disposable Docker storage and synthetic local landscape and portrait MP4 inputs. Next.js 16.4.2 issued a security advisory during initial builds. Retrying the affected commands succeeded with the advisory outstanding.

| Task | API unit | Web | Integration | Chrome | Typecheck, lint, build |
| --- | --- | --- | --- | --- | --- |
| Owner sessions | 161 | 37 | 35 | 5 | Passed |
| Upload policies | 168 | 37 | 35 | 5 | Passed |
| Collection API | 175 | 37 | 36 | 5 | Passed |
| Mobile checklist | 175 | 37 | 36 | 6 | Passed |
| Owner screens | 175 | 39 | 36 | 7 | Passed |

Chrome exercised a coded link at 390 px, a 320 px layout check, keyboard navigation, and axe scans of the code, narrow checklist, resume, returned and submitted states. The interrupted PDF sent only the missing part after reload. Separate owner and uploader contexts exercised drag ordering, waiver, JPEG preview, return with a reason, PNG replacement and acceptance. RTL covered keyboard ordering and the PDF page-one URL. A separate local Chrome check rendered a generated fictional PDF in an iframe with the sandbox response header. The browser review flow used images. No Google or live client data was used.

### Collection UI refinement · 10 December 2026

The same seven commands above passed with 176 API unit tests, 39 web tests, 36 integration cases and 7 Chrome workflows. After fixing a stale draft label, typecheck, lint, the web suite, build and Chrome ran again. A held list response verified that the latest confirmed summary appears immediately. Chrome checked project navigation targets, link controls, review and waiver counts, a 320 px owner view, a 390 px replacement and acceptance flow, and restored transfer progress at 95%. These are browser viewport checks, not physical device tests. The later V2 patch above resolves the earlier Next.js warning.
