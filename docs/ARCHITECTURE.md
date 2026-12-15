# Architecture and UI foundations

One Next.js view brings together requests, project links, photos and videos. A modular NestJS API owns storage, validation and publication on a single local instance.

## System overview

```mermaid
flowchart LR
    Browser["Browser"] -->|"Page requests and same-origin /api"| Web["Next.js · localhost:3000"]
    Web -->|"Server reads and /api rewrite"| API["NestJS REST API · localhost:3001"]
    subgraph Process["One API process · local Node.js"]
        API
        Worker["UploadWorker · periodic scan"]
    end
    subgraph Compose["Docker Compose · local infrastructure"]
        DB[("PostgreSQL · metadata and upload state")]
        S3["Adobe S3Mock · file bytes"]
    end
    API -->|"TypeORM"| DB
    API -->|"StorageService"| S3
    Worker -->|"Claim, reconcile and publish"| DB
    Worker -->|"Read parts and write final object"| S3
```

Both apps run locally; Compose runs only PostgreSQL and S3Mock. The browser does not access the database or object storage directly. The worker runs inside the API process, using persisted upload state; it is not a separate service or a production queue. The current deployment model is one API instance.

## Owner authentication

A global Nest guard verifies the session signature and checks its expiry in PostgreSQL. The Next.js server forwards only the owner cookie during the initial project read. The browser sends it through the same-origin API proxy on later requests. Login checks the configured scrypt digest. Each handler has its own one-minute limit per Express `req.ip` (8 login attempts, 6 unlock attempts, 180 requests for each other public checklist handler). Logout deletes the row before clearing the cookie.

Express [trusts loopback only](https://expressjs.com/en/guide/behind-proxies.html). It ignores forwarded addresses from other socket peers. In a production-build check, Next.js 16.4.6 preserved incoming `X-Forwarded-For` on the external `/api` rewrite but did not add a missing header. Direct browser traffic without that header still shares the local proxy address. Keep the demo local. Before exposing it, have a trusted ingress overwrite the header with the socket client address and prevent direct access to Next and the API. Otherwise a caller can supply its own address through Next.

## Owner review

Project navigation uses heading anchors so changing sections preserves unfinished edits. The project route supplies a Requests section under the existing query provider. The project-scoped query caches summaries. Returning to the list applies the last confirmed summary before reloading, without caching file details or sharing credentials. The selected detail is refreshed explicitly and replaced by each review response. Stable item keys keep edited fields attached to the right item during keyboard and drag reordering. The browser holds the newly issued link and optional code only in component state. Review and upload views prioritize received and returned items respectively without changing saved checklist order. Native PDF and image previews use the authenticated API directly, so every fetch is logged.

## Frontend ownership

`features/project-assets` owns project composition, the QueryClient boundary and the initial server read. It fetches the mixed list once, validates the response and adapts photo metadata to the existing photo view contract. Each creation feature owns its input, mutation and recovery behavior. The public `/projects/:projectId/photos` URL remains compatible.

| Area | Responsibility |
| --- | --- |
| `project-assets.server.ts` | Server-only same-origin/internal API boundary; preserve not-found vs infrastructure errors |
| `project-assets-types.ts` | Runtime composition of explicit link/photo/video types; no silent malformed/unknown asset fallback |
| `links/` | URL validation, safe anchors and database-only link creation |
| `photos/` | Compatible photo upload, bounded preview and mutation reconciliation |
| `videos/video-types.ts` | Validated public video/status shapes and state predicates |
| `videos/video-api.ts` | Raw binary transport, whole-file hashing and at most two part workers |
| `videos/use-video-upload.ts` | Operation cancellation, polling, project-scoped recovery ID and status/list reconciliation |
| `videos/video-upload-task.tsx` / `video-card.tsx` | Incomplete work vs a published playable resource |

Query keys include project ID and resource type. Each page owns its QueryClient; server-user state is not stored in a module singleton. A confirmed write updates the relevant cache, with older queries canceled before deletion so stale responses cannot restore a card. Unknown outcomes block another write until an authoritative read succeeds. These semantics are feature-specific; one generic optimistic CRUD hook would hide meaningful differences.

Browser response types are runtime-validated, not simply cast from `response.json()`. Small guards shared by the parsers live in `lib/validation.ts`. Backend and frontend transport types are intentionally separate: no additional contracts package is needed for this scope, and HTTP validation remains necessary either way.

## Design system

The [original Figma reference](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=66-282) records the workspace layout and upload states. The current theme uses Inter, neutral surfaces and evergreen controls from the product palette in [reference v2](design/reference-v2/src/tokens.css). The separate [broker concept](design/) remains unbuilt.

[Panda configuration](../apps/web/panda.config.ts) is the source for semantic colors, typography, responsive names and component recipes.

| Layer | Examples / rule |
| --- | --- |
| Primitive tokens | Brand colors, Inter font, spacing, control and row radii, surface shadows |
| Semantic roles | `bg.surface`, `bg.canvas`, `bg.media`, `bg.accentSubtle`, `fg.muted`, `action.primary`, `status.danger`, `focus.ring` |
| Typography | `pageTitle`, `heading`, `body`, `small`, `label` |
| Recipes | `button`, `textInput`, `assetSection`; runtime variants have their small necessary styles emitted |
| Components | `Button`, `TextInput`, `AssetSection`, `InlineFeedback` in `components/ui` |
| Feature composition | Photo upload, link form, video task/player; their domain state stays outside the UI primitives |

`AssetSection` gives Links, Photos and Videos the same heading/count/description structure, with surface/plain presentation. `Button` owns 44px minimum height, focus, disabled/hover and primary/secondary/danger roles. `TextInput` owns field dimensions/focus/disabled style. `InlineFeedback` consistently distinguishes alert/status semantics. Components do not accept an API client or hide network mutations.

Page padding is 20px mobile / 32px tablet and desktop. Breakpoints are called `mobile`, `tablet`, `desktop`; grid children use `minmax(0, 1fr)` and wrap long names/URLs. Native video uses a semantic media background, aspect-ratio container and `object-fit: contain`. No custom playback framework is necessary.

This is a project-sized foundation, not a claim to have delivered a complete multi-product component library. Figma remains an editable layout reference; no generated Code Connect or full library binding is claimed.

## Backend ownership

| Module | Owns | Does not own |
| --- | --- | --- |
| `assets` | Shared Asset/LinkDetail/FileDetail model, public mapping, mixed list and soft deletion | Uploading arbitrary client-chosen object keys |
| `photos` | Image boundary validation, original upload and bounded read-time resizing | Video processing or a second writable photo metadata table |
| `videos` | VideoUpload/UploadPart entities, immutable identity, session state and durable finalization | Universal codec support or production multi-instance coordination |
| `storage` | S3 object write, bounded buffer read, ranged stream, deletion and operation cancellation | Asset publication, image resizing or deletion policy |
| `http` | Request correlation and sanitized error envelope | Leaking SQL parameters, private keys or infrastructure errors to clients |

Storage operations are named for objects (`putObject`, `readObjectBuffer`, `openObjectStream`, `deleteObject`), because photos, chunks and final videos share them. Services receive StorageService directly instead of reaching through another service's internal fields. `UploadStatusResponse` and shared video mapping make the public boundary explicit; internal storage keys never belong to the DTO.

The shared Asset has an explicit type and one matching detail written atomically by its feature. SQL enforces scalar checks, keys and FKs; the application transaction enforces the type/detail relationship. FKs alone are not a polymorphic exclusivity constraint. Defensive response mapping rejects inconsistent metadata.

## Database relationships

The current model has 11 application tables, including the independent owner session store. This diagram shows the relationships and selected columns; entities and SQL migrations define the full schema and constraints. `photos` is a retired table, and TypeORM migration history is not a business table.

```mermaid
erDiagram
    projects ||--o{ assets : contains
    projects ||--o{ video_uploads : receives
    assets ||--o| link_details : has
    assets ||--o| file_details : has
    video_uploads ||--o{ upload_parts : tracks
    video_uploads |o--o| file_details : publishes

    projects ||--o{ collection_requests : owns
    collection_requests ||--o{ collection_items : lists
    collection_requests ||--o{ access_events : records
    collection_items ||--o{ submissions : receives
    collection_items |o--o{ video_uploads : scopes
    video_uploads ||--o| submissions : publishes
    submissions |o--o{ video_uploads : targets
    submissions |o--o| submissions : supersedes

    owner_sessions {
        uuid id PK
        timestamptz expires_at
    }
    collection_requests {
        uuid id PK
        uuid projectId FK
        text tokenHash UK
        text status
        timestamptz expiresAt
    }
    collection_items {
        uuid id PK
        uuid requestId FK
        integer position
        integer maxFiles
        text status
    }
    submissions {
        uuid id PK
        uuid itemId FK
        uuid uploadId FK,UK
        integer slot
        integer version
        uuid supersededBy FK,UK
        text returnReason
        text status
        text storageKey UK
    }
    access_events {
        uuid id PK
        uuid requestId FK
        uuid targetId
        text actor
        text action
        timestamptz at
    }
    projects {
        uuid id PK
        varchar name "200 characters"
        text address
        timestamptz created_at
    }
    assets {
        uuid id PK
        uuid project_id FK
        varchar type "photo, link or video; length 12"
        varchar name "2048 characters"
        timestamptz created_at
        timestamptz deleted_at "nullable; soft deletion"
    }
    link_details {
        uuid asset_id PK,FK
        text url
    }
    file_details {
        uuid asset_id PK,FK
        text storage_key UK
        varchar mime_type "32 characters"
        integer size_bytes
        uuid upload_id FK,UK "nullable; video publication only"
    }
    video_uploads {
        uuid id PK
        uuid project_id FK
        uuid item_id FK "nullable for project video"
        uuid replaces_id FK "nullable replacement target"
        timestamptz completed_at
        varchar name "255 characters"
        integer size_bytes
        varchar sha256 "64 characters"
        varchar state "16 characters; CHECK constraint"
        integer attempts
        timestamptz expires_at
        timestamptz created_at
    }
    upload_parts {
        uuid upload_id PK,FK "composite primary key"
        integer part_number PK "composite primary key; zero-based"
        integer size_bytes
        varchar sha256 "64 characters"
        text storage_key UK
    }
```

- `assets` is the published resource identity. Links use `link_details`; photos and videos use `file_details`. Application transactions enforce the matching detail for each asset type; the diagram's optional detail relationships do not imply SQL alone enforces exclusivity.
- `video_uploads` and `upload_parts` describe work in progress. A session can exist without a published file. A published video has one unique upload association; photo file details have no upload association. Temporary part records can be cleaned up after completion.
- `storage_key` identifies an object in S3Mock, not bytes stored in PostgreSQL. The media foreign keys use `ON DELETE RESTRICT`. The collection and replacement references use PostgreSQL’s default `NO ACTION`. Soft deletion preserves rows and completed objects. The upload-related foreign keys are defined in migrations even where the entity only declares a scalar UUID column.
- The [collection migration](../apps/api/src/database/migrations/1792627200004-collections.ts) uses quoted camelCase columns. `access_events.targetId` is a contextual identifier, not a foreign key. Each revision has a unique `(itemId, slot, version)`. A returned submission may have multiple attempts over time, with one active replacement at most.
- `owner_sessions` holds UUIDs and expiry times for a single configured owner. The [migration](../apps/api/src/database/migrations/1792627200002-owner-sessions.ts) creates it without a user table or project foreign key.

## Uploader access

Only the SHA-256 digest of a link token is persisted. A successful access-code check sets an expiring HttpOnly grant derived from the current token. Regeneration changes the grant. Every public upload operation verifies the request, item and session association. Admission and publication both check limits under a request lock. The browser retains the session identifier for recovery.

## Collection requests

Requests own ordered items. Accepted, received and superseded submissions keep a unique upload reference. Owner decisions and publication lock the request row before reading current item state. Review and access events are persisted in PostgreSQL. Required coverage and review work are separate. Completion requires all required items accepted or waived, with no outstanding return. An optional replacement may still be pending review after required coverage is met.

The [file revisions migration](../apps/api/src/database/migrations/1792627200005-file-revisions.ts) assigns separate slots to historical submissions, all at v1. It uses the latest return event to associate the one surviving reason on each returned item. Previously overwritten feedback cannot be recovered. Back up before migrating. Downgrade refuses to drop persisted return history or replacement sessions.

New uploads bind to one returned submission at admission. A partial unique index prevents duplicate active sessions for the same target. Publication rechecks the target under the request lock, inserts the next version and marks its predecessor superseded in one transaction. An unrelated session cannot consume a reserved replacement slot. No original bytes are discarded.

### Transfer deadlines and review

The [completion migration](../apps/api/src/database/migrations/1792627200006-upload-completion.ts) records the first verified transfer completion in the same transaction as the transition to processing. Queue delay and retries never move that timestamp. For already queued legacy uploads, only a worker start or the migration time provides an upper bound. A legacy upload with no evidence of timely completion can therefore be refused. Drain queued documents before rolling this migration back.

Publication checks revocation and the completion timestamp under the request lock. Owner review requires a non-draft request and cannot reopen a revoked link. Waiving an item ends collection. It preserves approved downloads and requires reviewing any pending files first.

An exception inside the publication callback precedes COMMIT. A business refusal becomes a terminal failure immediately. A transient failure follows the ordinary retry policy. After a successful callback a lost COMMIT reply can hide a successful publication. In that case the worker retains the object and checks the upload association before retrying. The service retains final objects conservatively, including possible unreferenced objects after rejection. Temporary parts use the normal cleanup path.

## Shared upload engine

**Naming debt.** `VideoUpload`, the `video_uploads` table and the `InvalidVideo` validation error also cover document uploads. Keep these historical names until a separate compatibility review.

The [collections module](../apps/api/src/collections/collections.module.ts) provides the document policy through a Nest token. The upload service receives it at construction and selects it for sessions with an item ID. Project MP4 sessions use the video policy.

The upload service and worker in `apps/api/src/uploads` use the existing session and manifest tables. Existing rows default to MP4. Each policy defines accepted types, maximum bytes, byte validation, publication and a lookup for uncertain commits. The worker verifies the original digest before applying image orientation and stripping metadata. The published digest covers the resulting bytes.

## Video invariants and decisions

| Decision | Reason and trade-off |
| --- | --- |
| 20 MiB, 5 MiB parts, two browser workers | Limits memory use during transfer and assembly |
| Four active/reserved sessions, four receiving requests | Bounds admission and byte buffering for one API instance; temporary reservation is not S3 free capacity |
| PostgreSQL session/manifest | Progress and queued work survive process restart; in-memory flags are not a durable queue |
| Row locks around registration/state transitions | A late part cannot undo cancel/complete; browser byte reception and S3 writes happen outside SQL locks |
| Unique immutable temporary part keys | Simultaneous conflicting PUTs cannot overwrite confirmed bytes |
| Separate PROCESSING and READY | 100% confirmed transfer precedes checksum/container validation and publication |
| Unique upload association and final key | Retried completion cannot publish two assets; a deleted original cannot be recreated |
| Single periodic worker | Reuses the existing database and has a readable state machine; deployment is explicitly one instance |
| Bounded merge buffer | Acceptable at 20 MiB with one merge; includes copy/buffer overhead and is not constant memory |

`VideoWorker` reads as a sequence: scan → reconcile existing publication → claim an attempt → assemble/validate → write final object → publish atomically → retry or record failure. Attempts/deadlines/retry time are persisted. Each attempt uses a 60-second deadline, at most two attempts and a two-second transient retry delay; storage has its own ten-second operation budget. Bad hash/format is terminal. An earlier operation must settle before retry, and publication rechecks attempt/deadline under lock.

`video-policy.ts` names runtime limits with units. SQL migrations keep their historical scalar bounds: changing policy later requires an explicit schema/contract change, not editing already-applied migration SQL. API environment validation fails startup with setting names, never credential values.

## SQL and object storage are not one transaction

A part counts only after S3 write and a unique SQL manifest confirmation. While a session accepts parts, same-index/same-hash retries are safe; different bytes conflict. Processing and terminal states reject further parts. A storage timeout may still have written bytes, so its internal key is logged for reconciliation.

Finalization writes the complete object before the Asset/FileDetail/READY transaction. A lost COMMIT reply may mean success: retain the object, query the unique upload association on a later scan and avoid destructive compensation. A full inventory/sweeper is deferred. SQL publication is atomic; SQL and S3 together are not.

Soft deletion sets its first timestamp once and retains completed metadata, originals and upload association. Ordinary reads exclude tombstones. Canceled/expired/failed temporary parts have retryable cleanup. Restoring or purging a completed original would be separate product actions; neither is implemented.

## What verification proves

Unit/component tests cover parsing, request boundaries and state/UI outcomes. Disposable PostgreSQL/S3Mock tests exercise real HTTP/SQL/bytes with selected failure injection. Chrome E2E covers the complete mixed-asset flows and responsive layouts. [Delivery evidence](DELIVERY_VERIFICATION.md) records counts, commands and remaining gaps. This is separate from real AWS, other browsers, high-load behavior, user authorization.
