# DocHome

**Which illustration is approved for the website?** Northbank Studio is developing the Riverside House site for Maya Chen. Maya sends three illustrations. Two need revisions, and the second correction arrives first. DocHome keeps the feedback, versions and approval for each file together.

[Run locally](#start-locally) · [Architecture](docs/ARCHITECTURE.md) · [Test results](docs/DELIVERY_VERIFICATION.md) · [Scope](docs/ROADMAP.md)

## Website launch walkthrough

![Reviewing coast.png against its earlier feedback while dawn.png is outstanding and river.png is approved](docs/images/revisions/studio-owner.png)

1. **Collect.** Northbank Studio shares a private link for *Website launch*. Maya uploads `dawn.png`, `dusk.png` and `river.png` under *Homepage illustrations*.
2. **[Return two files](docs/images/revisions/studio-return.png).** The developer approves the river, asks for more space above the hills in file 1 and a lighter palette in file 2. [Maya’s phone](docs/images/revisions/studio-client.png) shows each filename beside its own feedback.
3. **Replace file 2 first.** Maya uploads `coast.png`. It becomes file 2 v2. [File 1 still needs work](docs/images/revisions/studio-partial.png), and the river stays approved.
4. **Choose what to publish.** The [developer’s review](docs/images/revisions/studio-owner.png) shows the original feedback beside the new artwork. Accepting v2 makes the coast and river available for download. The original dusk illustration stays out of the approved list. After the last correction, [Maya sees confirmation](docs/images/revisions/studio-complete.png) and [the developer downloads all three approvals](docs/images/revisions/studio-approved.png).

The [Chrome walkthrough](apps/web/e2e/review.spec.ts) uses a local production build, fictional participants and [original demo artwork](docs/images/CREDITS.md#website-illustrations).

## Upload recovery

The project media workspace supports resumable MP4 uploads. The client checklist accepts PDF, JPEG and PNG.

<a href="docs/images/recovery.gif"><img src="docs/images/recovery.gif" width="480" alt="After a reload, DocHome restores 53% progress, rejects a changed file and publishes the original after one missing part uploads."></a>

**25 seconds in Chrome.** Parts 0 and 2 survived a reload. A different file of the same size was rejected. Only part 1 was sent on resume. [Still frame](docs/images/recovery-poster.png) · [Repeat the walkthrough](#recovery-walkthrough).

## What this project demonstrates

- **Resumable uploads.** The [React hook](apps/web/src/features/videos/use-video-upload.ts) checks the reselected file. The [worker](apps/api/src/uploads/upload-worker.ts) verifies the assembled MP4 against the original SHA-256 digest.
- **Safe recovery after a lost commit reply.** [Integration tests](apps/api/src/videos/videos.integration.spec.ts) simulate a successful SQL commit that looks like a failure and check for one intact publication.
- **Durable processing.** The [worker](apps/api/src/uploads/upload-worker.ts) scans PostgreSQL for unfinished work after a restart.
- **Runtime validation.** The [API](apps/api/src/photos/photo-upload.pipe.ts) inspects photo signatures. The [web client](apps/web/src/features/project-assets/project-assets-types.ts) checks asset types and project IDs.
- **Verification.** [CI](.github/workflows/ci.yml) checks affected apps. The local [Chrome suite](apps/web/e2e/mixed-assets.spec.ts) compares resumed requests with the server’s missing parts.

## Architecture

The Next.js workspace talks to a NestJS API. PostgreSQL holds metadata and upload progress. S3Mock stores file bytes. The worker runs inside the API process. [See the system diagram](docs/ARCHITECTURE.md#system-overview).

## Key decisions and trade-offs

A 20 MiB MP4 limit keeps in-memory assembly bounded on a single API instance. Soft deletion hides an asset while retaining its original. If a database write has an uncertain outcome, the API keeps the object and logs its identifiers. That protects referenced files at the cost of possible orphaned bytes.

## Checks that ran

The [15 December verification](docs/DELIVERY_VERIFICATION.md#dependency-security--15-december-2026) passed 178 API unit tests, 45 web tests, 50 integration cases and nine Chrome workflows. Both the full and production-only dependency audits reported zero known vulnerabilities.

## Design exploration

These screens explore a different, unbuilt product direction where a broker arranges material into a page to share with a client. The running workspace appears in [Running app screenshots](#running-app-screenshots).

<a href="docs/design/reference-v2/png/01-merchant-editor.png"><img src="docs/design/reference-v2/png/01-merchant-editor.png" width="46%" alt="Unbuilt merchant editor"></a>
<a href="docs/design/reference-v2/png/04-mobile-client.png"><img src="docs/design/reference-v2/png/04-mobile-client.png" width="46%" alt="Unbuilt client journey on mobile"></a>

The screens were generated from [build.mjs](docs/design/reference-v2/src/build.mjs) and [tokens.css](docs/design/reference-v2/src/tokens.css). See the [design notes and rendering instructions](docs/design/).

## What I would build next

The [roadmap](docs/ROADMAP.md) freezes the inbox, landing page rewrite and additional screens. If integration work resumes, the first step is read-only MCP with restricted access to approved files. Drive would follow. Neither integration is implemented.

## Running app screenshots

Riverside House is a fictional project. These full-page Chrome captures use the production build and [CC0 construction media](docs/images/CREDITS.md). Select a view to inspect it at full size.

| [Desktop · 1440 px](docs/images/mixed-assets-desktop.jpg) | [Tablet · 834 px](docs/images/mixed-assets-tablet.jpg) | [Mobile · 390 px](docs/images/mixed-assets-mobile.jpg) |
| --- | --- | --- |
| <img src="docs/images/mixed-assets-desktop.jpg" width="400" alt="Desktop workspace with a three-column photo gallery"> | <img src="docs/images/mixed-assets-tablet.jpg" width="216" alt="Tablet workspace with two photo columns"> | <img src="docs/images/mixed-assets-mobile.jpg" width="84" alt="Mobile workspace with stacked cards"> |

## Recovery walkthrough

The recording covers the interruption and recovery. This longer manual exercise also checks persistence, playback and deletion.

| Time | Action | What to watch |
| --- | --- | --- |
| 0–15s | Open Riverside House and add a reference link and a photo. | Both survive a refresh. |
| 15–35s | Block the request matching `*/uploads/*/parts/1` in browser developer tools and upload an MP4 over 10 MiB and up to 20 MiB. | At least one part can be acknowledged before recovery. |
| 35–55s | Remove the block, refresh, choose **Resume upload** and select a different MP4. | The file check rejects the replacement. |
| 55–75s | Reselect the original and inspect the part requests. | Confirmed parts are reused. Publication follows server verification. |
| 75–90s | Play, seek, confirm deletion and refresh. | The video disappears. Soft deletion retains the original object. |

The [browser tests](apps/web/e2e/mixed-assets.spec.ts) reproduce the interruption and check that repeating completion after deletion returns HTTP 410.

```mermaid
flowchart TD
    A[Select MP4] --> B[Hash file and upload missing parts]
    B --> C{All parts confirmed?}
    C -->|Interrupted| D[Reload session and reselect file]
    D --> E{Original hash matches?}
    E -->|No| D
    E -->|Yes| B
    C -->|Yes| F[Worker assembles and verifies bytes]
    F -->|Invalid| G[Fail without publishing]
    F -->|Valid| H[Write object and commit asset metadata]
    H -->|Commit confirmed| I[Ready for playback]
    H -->|Reply lost| J[Keep object and check upload association]
    J -->|Already published and active| I
```

A lost database reply can follow a successful commit. The [worker](apps/api/src/uploads/upload-worker.ts) checks for an existing publication before another attempt. Deleting the object immediately could break a valid video. See [storage trade-offs](docs/ARCHITECTURE.md#sql-and-object-storage-are-not-one-transaction).

**Stack:** Next.js / React / Panda CSS, NestJS, TypeORM / PostgreSQL, AWS SDK / local Adobe S3Mock. Source and tests use TypeScript. No cloud account is required.

## Start locally

Requirements: Node.js >=24, pnpm 10.24.0 and Docker. From the repository root:

```bash
pnpm install --frozen-lockfile
# First setup only; keep an existing local environment file.
test -f apps/api/.env || cp apps/api/.env.example apps/api/.env
# In zsh, supply the owner password via stdin without placing it in shell history.
read -rs 'password?Owner password: '
printf '%s' "$password" | pnpm --filter api owner:hash
unset password
# Set OWNER_EMAIL and paste the printed hash into OWNER_PASSWORD_HASH in apps/api/.env.
# Generate SESSION_SECRET locally and copy it into the same file.
node -p "require('node:crypto').randomBytes(32).toString('hex')"
docker compose up -d --wait db object-storage
pnpm --filter api migration:run
pnpm --filter api seed
pnpm dev
```

Open **http://localhost:3000**. The stable demo project is **Riverside House**, ID `39f7c890-a5aa-4a74-8a3a-7fba28ac58b6`. Seeding adds a missing project without overwriting edits or existing assets. Run `pnpm dev:web` or `pnpm dev:api` for one app.

### Configuration

| Setting | Read by / when | Local default or source |
| --- | --- | --- |
| `DATABASE_URL` | API and migration/seed CLI | `apps/api/.env`; matches Compose's PostgreSQL credentials |
| `PORT` | API startup | `3001` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | API startup | `http://localhost:9090`, `us-east-1`, `doc-home-assets` |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | API startup | Local-only example values in [`.env.example`](apps/api/.env.example) |
| `API_INTERNAL_URL` | Next.js server and rewrite build | `http://localhost:3001` |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Docker Compose | Shell/root Compose environment; defaults are in [compose.yaml](compose.yaml) |

Compose does **not** read `apps/api/.env`. If changing PostgreSQL credentials, update the Compose settings and API `DATABASE_URL` together. A custom bucket must match Compose's initial bucket setting. Set `API_INTERNAL_URL` at both build and start when using another API origin: Next's `/api` rewrite is compiled at build time.

| Service | Local address | Purpose |
| --- | --- | --- |
| Web | `http://localhost:3000` | Project UI; same-origin `/api/*` proxy |
| API | `http://localhost:3001` | Validation, persistence, private file access; `/health` checks SQL and bucket connectivity |
| PostgreSQL | `localhost:5432` | Projects, assets, upload sessions and part manifests |
| S3Mock | `http://localhost:9090` | Original files and temporary parts |

Docker runs storage only; web/API run with pnpm. `docker compose down` retains named volumes; **`down -v` deletes database and file data**. Schema synchronization/startup migrations are disabled. Apply pending migrations before starting an existing installation; `migration:revert` undoes one migration and may be refused to protect retained data. S3Mock does not enforce AWS IAM.

## Mobile uploads

For the demo, keep `OWNER_DISPLAY_NAME=Northbank Studio` in `apps/api/.env` (add it to an existing file). The [seed](apps/api/src/database/seed.ts) supplies Riverside House. Use *Website launch* as the demo request title. Set the same optional display name on the web server for the owner toolbar. Open the shared path on the local web origin. Enter the optional code, choose a matching file or use the camera, and keep the original until verification finishes. After interruption, reopen the link in the same browser and reselect the original. Refresh the checklist for review feedback. Returned items appear first. The approval bar counts current files, including outstanding corrections, once per slot. Multi-item checklists show required item coverage separately from transfer progress. A received file can still be awaiting review. If the link expires while an on-time upload is being verified, the open page keeps its receipt. A file rejected during publication asks the uploader to choose another file.

## Collection requests

1. Use the project navigation to jump between Requests, Links, Photos and Videos. In **Requests**, choose **+ New request**. Add items and set allowed types, file counts, size limits, required and sensitive flags. Drag an item or use **Move up** and **Move down**, then save the draft.
2. Optionally enter a six-digit code and choose **Create link**. Copy the message and share the code separately. Leaving the view discards the displayed link and code. Replacing a link invalidates its predecessor. DocHome sends no messages.
3. Open the link in a separate browser session with fictional files. In the owner view, choose **Refresh request** to see submissions. Review an image or PDF, accept it, request a replacement with a reason, or waive an item. Open **Instructions and item settings** to waive an item after reviewing its pending files. A waiver stops further submissions and preserves approved downloads. Owners can still review existing files after expiry or revocation. Refresh after the replacement arrives. The review workspace selects a pending file first. Choose another current version in **Files** to inspect it. Use **All requests** or Escape to return to the list. Open **Manage link** to replace the link or revoke access.

See the [collection API](docs/ASSET_CONTRACTS.md#collection-requests).

## Try the workflows

- **Links:** add an HTTP/HTTPS URL with an optional name. Blank names display the complete URL. Links open safely in a new tab; the API does not fetch the destination.
- **Photos:** choose a real JPEG/PNG up to 5 MiB, upload, view the original, then reload. Optional content query parameters `w`/`h` resize proportionally without enlarging; each is 1–2048 pixels.
- **Videos:** choose an MP4 up to 20 MiB. File hashing precedes upload. Confirmed chunks drive progress; 100% transfer is followed by Finalizing, then a published native player. Keep the original file for refresh/reselect/hash-verified resume.
- **Recovery:** hiding upload controls keeps the task. Cancel ends sessions that have not entered processing; processing cannot be canceled. Uncertain network results require a status/list check before retry; a confirmed missing session allows a new upload.
- **Deletion:** confirm deletion of any type. The card disappears after server confirmation; original files and metadata remain. New reads reject deleted assets. There is no restore/Undo action in this scope.

The native player supports play/pause/seek, no autoplay and portrait/landscape containment. READY confirms publication, not compatibility with every MP4 codec.

## Recreate the demo

The [seed](apps/api/src/database/seed.ts) inserts only Riverside House at 24 Sample Street, Perth WA. Running it again preserves edits and assets. Use a fresh local database for an empty project. Add the following records through the UI.

1. Add **Riverside site plan** with the illustrative URL `https://example.org/riverside/site-plan`.
2. Download the three JPEGs in [media credits](docs/images/CREDITS.md). Use the listed local names and upload them in table order. For the captured sizes, auto-orient each original, resize to 1920 px wide and export as JPEG at quality 90 with Sharp. Each file must be at most 5 MiB.
3. Save the linked excavator WebM outside the repository as `earthworks.webm`. With an existing FFmpeg installation that supports H.264, prepare a silent multipart sample in that directory.

```sh
ffmpeg -i earthworks.webm -t 12 -an -vf scale=1280:-2 -c:v libx264 -pix_fmt yuv420p \
  -b:v 8M -minrate 8M -maxrate 8M -bufsize 16M -x264-params nal-hrd=cbr \
  -movflags +faststart "Riverside earthworks.mp4"
```

Check that the MP4 is over 10 MiB and at most 20 MiB, then use it for the [recovery walkthrough](#recovery-walkthrough). This FFmpeg command is an alternative recipe. The recorded sample used Chrome and macOS avconvert as described in the [credits](docs/images/CREDITS.md).

## Read the code

```text
apps/web/src/
  app/r/                 Shared checklist entry and access-code flow
  features/collections/   Request editor, file review and client replacements
  components/ui/         Button, TextInput, AssetSection, InlineFeedback
  features/project-assets/  Project composition, initial server read, page/query/layout
  features/links/         Link parsing, requests and creation/list UI
  features/photos/        Compatible photo upload/query/card behavior
  features/videos/        Upload protocol, response parsing, recovery hook, task and player
  lib/validation.ts      Small runtime guards shared by feature parsers
apps/web/panda.config.ts  Design tokens, semantic roles, typography and control recipes
apps/api/src/
  auth/                  Owner login, sessions and access guard
  collections/           Requests, public checklist and revision decisions
  assets/                Shared asset model, typed responses, mixed reads and soft deletion
  photos/                Existing image validation, upload and bounded read-time resizing
  uploads/               Shared sessions, manifests, integrity checks and durable finalizer
  videos/                Video HTTP boundary and MP4 publication policy
  storage/               S3 byte transport; no media or publication business rules
  projects/              Project entity, lookup and seeded project context
  database/              Connection configuration, explicit migrations and repeatable seed
  http/                  Request IDs/logging and sanitized error responses
```

Start with [Architecture and UI foundations](docs/ARCHITECTURE.md), then [asset contracts](docs/ASSET_CONTRACTS.md) for data/API/lifecycle details. [Delivery verification](docs/DELIVERY_VERIFICATION.md) separates unit, emulator and real-browser evidence.

Entities live with their owning business modules; `database/` owns database setup and migrations.

The signed-in workspace URL remains `/projects/:projectId/photos` for compatibility; its component/module names describe the mixed-asset view. No new `common` framework, base repository or shared contracts package is needed.

## HTTP API

Use API port 3001 directly, or prefix paths with `/api` through the web app. Resource IDs are UUIDs. Project routes check project association. The single owner can access any `/requests/:id` route with an owner session, without a project filter. Items and files still have to belong to the specified request. Sign in at `/login`. Owner routes require a signed, expiring session cookie. See [session details](docs/ASSET_CONTRACTS.md#owner-sessions).

| Method / path | Behavior |
| --- | --- |
| `GET /projects/:projectId/assets` | Active mixed list, newest first; explicit link/photo/video types |
| `POST /projects/:projectId/links` | JSON `{ url, name? }`; validates absolute HTTP/HTTPS without credentials; 201 after atomic persistence |
| `DELETE /projects/:projectId/assets/:assetId` | Idempotent soft deletion; 204, first deletion time retained |
| `GET /projects/:projectId/assets/:assetId/content` | Photo original/resize or MP4; video single-range 206 / unsatisfiable or multiple range 416; links/deleted assets 404 |
| `GET/POST /projects/:projectId/photos` | Compatible photo list and one multipart `file` upload |
| `GET /projects/:projectId/photos/:photoId/content` | Compatible original/resized content |
| `DELETE /projects/:projectId/photos/:photoId` | Photo-only soft-delete alias |
| `POST /projects/:projectId/uploads` | JSON file name/size/MIME/whole-file SHA-256; 201 persisted session |
| `PUT /projects/:projectId/uploads/:uploadId/parts/:partNumber` | Raw `application/octet-stream`; zero-based 5 MiB parts, final part uses the exact remainder; 201 first confirmation / 200 identical retry while accepting parts |
| `GET /projects/:projectId/uploads/:uploadId` | Persisted status, confirmed parts/bytes, expiry, active asset or processing error |
| `POST /projects/:projectId/uploads/:uploadId/complete` | 202 processing / 200 already ready / 410 `ASSET_DELETED` |
| `DELETE /projects/:projectId/uploads/:uploadId` | Cancel a pre-processing session; processing/ready conflict with 409 |

Mixed responses contain public metadata and API-relative content URLs, never storage keys or deletion markers. Photo DTOs retain `originalName`; shared assets use `name`. Errors include `requestId`, also returned as `X-Request-Id`. Validation/conflicts use 400/409, actual byte excess 413, unsupported request/media 415 and busy upload capacity 429 with Retry-After. Unexpected failures are sanitized. Exact DTOs, status codes, limits and migration rollback guards are in [asset contracts](docs/ASSET_CONTRACTS.md).

## Check the project

```bash
pnpm typecheck
pnpm lint
pnpm --filter api test
pnpm --filter web test
pnpm build
```

Unit/component checks need no Docker or environment file. The production screenshots use the default Turbopack build. The E2E runner uses Webpack. Coverage reports are optional (`test:coverage` in each app) and ignored by Git.

For real PostgreSQL/S3Mock checks, have Docker and the existing `postgres:17-alpine` / `adobe/s3mock:5.2.3` images available:

```bash
VIDEO_TEST_FILE=/absolute/sample.mp4 pnpm --filter api test:integration
```

For full browser checks, also have Google Chrome and two local MP4s (each ≤20 MiB, landscape >5 MiB to exercise multiple parts):

```bash
VIDEO_TEST_FILE=/absolute/landscape.mp4 \
PORTRAIT_VIDEO_TEST_FILE=/absolute/portrait.mp4 \
pnpm test:e2e
```

Both runners create disposable storage, preserve normal volumes and remove only their own containers. E2E builds/starts both apps, creates PNG/JPEG fixtures and prints an external screenshot/log directory. Input videos and generated test artifacts stay outside Git; selected documentation screenshots are committed separately. Neither runner installs dependencies or pulls images. Test ports default to 33500/33501; override `E2E_WEB_PORT`/`E2E_API_PORT` if occupied.

[GitHub Actions](.github/workflows/ci.yml) checks pull requests and main. App changes run the selected builds and unit suites plus isolated PostgreSQL, S3Mock and Chrome tests using synthetic clips. Documentation-only changes still check local links and release guards. [CI and release preparation](docs/RELEASING.md) explains the verification gate, screenshot artifacts and manual draft-only release process. See [executed evidence](docs/DELIVERY_VERIFICATION.md) for historical runs. No cloud deployment is included.

## Deliberate limits

One API/worker instance, 20 MiB MP4, bounded in-memory assembly and finite MP4 container checks. Single owner. No malware scanning, transcoding, HLS/DASH/CDN, generated poster, restore UI, completed-original purge or full orphan-object sweeper. Temporary cleanup retries; uncertain SQL/storage outcomes retain potentially referenced bytes and log identifiers. This setup targets local use.

## How this was built

[OWNER TO CONFIRM]

Built by Haixin Zhang with AI coding agents: OpenAI Codex wrote most of the implementation and Anthropic Claude performed independent reviews. I set the scope, made the product and architecture decisions recorded in docs/V2_REVIEW.md, reviewed every change and verified the results.
