# DocHome

DocHome helps a web studio collect client files, request corrections and download the approved version of each file, even when replacements arrive out of order.

![Over 68 seconds, the studio returns two illustrations, Maya replaces file 2 first on her phone and the studio approves all three.](docs/images/review.gif)

[Still frame](docs/images/review-poster.png) · [Text walkthrough](docs/RUNNING.md#website-launch-walkthrough) · [Run locally](#run-locally)

## What it does

- **Collect.** Northbank Studio sends Maya Chen a private checklist for three homepage illustrations for the Riverside House website.
- **Review.** The studio approves the river scene and returns two files with different instructions. Each correction stays with its file.
- **Replace.** Maya sends the lighter coast illustration first. The river stays approved while the studio waits for the revised hills.

## From feedback to approval

<a href="docs/images/revisions/studio-owner.png"><img src="docs/images/revisions/studio-owner.png" width="74%" alt="Studio reviews the coast against earlier feedback"></a>
<a href="docs/images/revisions/studio-client.png"><img src="docs/images/revisions/studio-client.png" width="21%" alt="Maya sees two separate corrections"></a>

<a href="docs/images/revisions/studio-partial.png"><img src="docs/images/revisions/studio-partial.png" width="21%" alt="Only the hills still need a replacement"></a>
<a href="docs/images/revisions/studio-approved.png"><img src="docs/images/revisions/studio-approved.png" width="74%" alt="The studio can download the three approved versions"></a>

## Engineering highlights

- **Lost commit acknowledgement.** A database commit can succeed even if its reply is lost. The [worker](apps/api/src/uploads/upload-worker.ts#L76) keeps the stored object and checks for an existing publication before retrying. A [fault injection test](apps/api/src/videos/videos.integration.spec.ts#L424) verifies a single publication and intact bytes.
- **Resumable uploads.** The [client](apps/web/src/features/videos/use-video-upload.ts#L190) verifies the reselected file and resends only missing parts. The [server](apps/api/src/uploads/policy.ts#L75) checks the assembled SHA-256 digest. [Chrome test](apps/web/e2e/mixed-assets.spec.ts#L71) · [Recovery clip](docs/images/recovery.gif).
- **Concurrent replacements.** A [partial unique index](apps/api/src/database/migrations/1792627200005-file-revisions.ts) admits one active replacement per returned file. [Publication](apps/api/src/collections/collections.service.ts#L157) rechecks the target under a lock. The [concurrency test](apps/api/src/collections/collections.integration.spec.ts#L371) expects one success and one conflict.

The [project media workspace](docs/RUNNING.md#running-app-screenshots) is the upload engine’s second consumer. It uses the engine for MP4s and also manages photos and links.

## Architecture

```mermaid
flowchart LR
    Client[Browser] --> Web[Next.js + React]
    Web --> API[NestJS API]
    API --> DB[(PostgreSQL)]
    API --> S3[S3Mock]
    Worker[In-process worker] --> DB
    Worker --> S3
```

[Architecture and data model](docs/ARCHITECTURE.md) · [Read the code](docs/RUNNING.md#read-the-code) · [API contracts](docs/ASSET_CONTRACTS.md)

## Tests and CI

The [verification record](docs/DELIVERY_VERIFICATION.md) covers 185 API unit tests, 45 web tests, 50 API integration tests and 9 Chrome workflows. [GitHub Actions](https://github.com/HAIXIN-ZHANG/Doc-home/actions/workflows/ci.yml) checks affected apps and runs system tests with disposable PostgreSQL and S3Mock instances. [Reproduce the checks](docs/RUNNING.md#check-the-project).

## Run locally

<details>
<summary>Start the local demo with Node.js 24+, pnpm 10.24.0 and Docker</summary>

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

The seed creates the project only. [Create a request](docs/RUNNING.md#collection-requests) and open the client link in a separate browser session. See [configuration](docs/RUNNING.md#configuration) and [HTTP endpoints](docs/RUNNING.md#http-api).

</details>

## Deliberate limits

Local demo with fictional data, one owner and one API process. MP4 assembly is in memory and capped at 20 MiB. The client checklist accepts PDF, JPEG and PNG. No MFA, malware scanning or public deployment. [Proxy and rate-limit boundaries](docs/ARCHITECTURE.md#owner-authentication) · [Other limits](docs/RUNNING.md#deliberate-limits).

## How this was built

[OWNER TO CONFIRM]

Built by Haixin Zhang with AI coding agents: OpenAI Codex wrote most of the implementation and Anthropic Claude performed independent reviews. I set the scope, made the product and architecture decisions recorded in docs/V2_REVIEW.md, reviewed every change and verified the results.

## Project history

DocHome began as a [project media take-home](docs/archive/take-home/PRODUCT_BLUEPRINT.md). The personal project added client checklists, per-file revisions and owner review. [Design studies](docs/design/) · [Decisions and review](docs/V2_REVIEW.md) · [Scope](docs/ROADMAP.md).
