# Maintaining DocHome

DocHome is a finished portfolio project in maintenance. Preserve the project media workspace, including link and photo management, resumable SHA-256-verified MP4 uploads, playback and soft deletion. Add features only at the user's explicit request. Use fictional data only. Record the provenance and reuse rights of demo media.

## Working locally

- Use Node.js 24 or newer and pnpm 10 with one root lockfile.
- Run the Next.js App Router web app on port 3000 and the NestJS REST API on 3001. Use Docker Compose for PostgreSQL and the local S3 emulator. Preserve existing data and document any reset behaviour.
- Keep React and TypeScript in `apps/web`. Style with Panda CSS and name layouts mobile, tablet and desktop. Do not introduce Tailwind.
- Keep database and object storage access behind `apps/api`. Use TypeORM for PostgreSQL. Validate incoming requests with NestJS DTOs and global validation. Inspect uploaded bytes and enforce limits on the server.
- Handle storage and SQL failures separately. Never delete potentially referenced bytes when a commit outcome is uncertain.

## Changes and evidence

- Prefer small, readable functions and names that describe the work. Explain non-obvious recovery and failure paths.
- Write source and tests in TypeScript. Use colocated Jest `*.spec.ts` API tests, React Testing Library for components, Playwright for browser workflows and axe for accessibility.
- Run typecheck, lint, both unit suites, build and browser checks. Report what ran, the results and any gaps. Update the README and relevant contracts when implementation changes.
- Use a separate branch and draft PR per change. Describe scope, omissions, verification, AI assistance and remaining work. Never merge, force-push or rewrite remote history without explicit authorisation.
- Keep secrets, credentials and local environment files out of Git. Do not contact others on the user's behalf without explicit authorisation.

## Documentation

| Topic | File |
| --- | --- |
| Setup and checks | [README.md](README.md) |
| Architecture | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Contracts | [docs/ASSET_CONTRACTS.md](docs/ASSET_CONTRACTS.md) |
| Evidence | [docs/DELIVERY_VERIFICATION.md](docs/DELIVERY_VERIFICATION.md) |
| Design exploration | [docs/design/](docs/design/) |
| Take-home record | [docs/archive/take-home/](docs/archive/take-home/) |
