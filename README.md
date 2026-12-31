# DocHome

DocHome helps a web studio collect files from a client, ask for corrections and download the approved version of each file. The client needs only a private link.

![Over 68 seconds, the studio returns two illustrations, Maya replaces file 2 first on her phone and the studio approves all three.](docs/images/review.gif)

[Still frame](docs/images/review-poster.png) · [Text walkthrough](docs/RUNNING.md#website-launch-walkthrough)

## What it does

- **Collect.** The studio sends a checklist of the files it needs, with an optional access code.
- **Review.** Each file is approved or returned with its own instructions.
- **Replace.** The client can replace returned files in any order. Approved files stay approved.
- **Resume.** An interrupted video upload continues from the missing parts after a page reload.

<a href="docs/images/revisions/studio-owner.png"><img src="docs/images/revisions/studio-owner.png" width="74%" alt="Studio reviews the coast against earlier feedback"></a>
<a href="docs/images/revisions/studio-client.png"><img src="docs/images/revisions/studio-client.png" width="21%" alt="Maya sees two separate corrections"></a>

## How it is built

```mermaid
flowchart LR
    Client[Browser] --> Web[Next.js + React]
    Web --> API[NestJS API]
    API --> DB[(PostgreSQL)]
    API --> S3[S3Mock]
    Worker[In-process worker] --> DB
    Worker --> S3
```

- **A lost database reply does not lose or duplicate a file.** The [worker](apps/api/src/uploads/upload-worker.ts) keeps the stored file and looks for an existing record before it retries. A [fault injection test](apps/api/src/videos/videos.integration.spec.ts) covers this case.
- **Resumed uploads are verified.** The [client](apps/web/src/features/videos/use-video-upload.ts) sends only the missing parts, and the [server](apps/api/src/uploads/policy.ts) checks the SHA-256 digest of the assembled file.
- **Two replacements cannot both win.** The database allows one active replacement for each returned file. A [concurrency test](apps/api/src/collections/collections.integration.spec.ts) expects one success and one conflict.

[Architecture and data model](docs/ARCHITECTURE.md) · [API contracts](docs/ASSET_CONTRACTS.md) · [Guide to the code](docs/RUNNING.md#read-the-code)

## Run locally

You need Node.js 24 or later, pnpm 10.24.0 and Docker. The commands below are for zsh, from the repository root.

```bash
pnpm install --frozen-lockfile
# First setup only; keep an existing local environment file.
test -f apps/api/.env || cp apps/api/.env.example apps/api/.env
# Hash an owner password without placing it in shell history.
read -rs 'password?Owner password: '
printf '%s' "$password" | pnpm --filter api owner:hash
unset password
# Set OWNER_EMAIL and paste the printed hash into OWNER_PASSWORD_HASH in apps/api/.env.
# Generate SESSION_SECRET and copy it into the same file.
node -p "require('node:crypto').randomBytes(32).toString('hex')"
docker compose up -d --wait db object-storage
pnpm --filter api migration:run
pnpm --filter api seed
pnpm dev
```

Open <http://localhost:3000>. The seed adds one fictional project, **Riverside House**. [Create a request](docs/RUNNING.md#collection-requests), then open the client link in a separate browser session. See [configuration](docs/RUNNING.md#configuration) for the other settings and [checks](docs/RUNNING.md#check-the-project) for the tests.

## Limits

DocHome is a local demonstration with one owner account, and is not ready for public deployment. It has no multi-factor authentication or malware scanning, so use fictional files only. Client checklists accept PDF, JPEG and PNG files. Project videos are MP4 files of up to 20 MiB. [Full list of limits](docs/RUNNING.md#deliberate-limits)
