# DocHome v2: collect files, copy them to Google Drive, expose them to AI over MCP

> **13 December 2026** — Historical brief. [Jason’s accepted decisions](V2_REVIEW.md) supersede the original sequence and permissions. Integrations are deferred. Read-only MCP would precede Drive, and approval and waiver stay with a human in the UI.

Written 9 Dec 2026, for Codex. **Start only after the portfolio wrap-up (`docs/PORTFOLIO_WRAPUP.md`, moved to `docs/archive/exploration/` at its end) is finished.** Commit this file on the v2 branch, and move it to `docs/archive/exploration/` when task 10 is done. This file is the user's explicit request for new features. It overrides the "no new features" rule that the wrap-up puts in `AGENTS.md`, for the scope below only.

## Goal

A showcase product, not a business. It proves four things end to end:
1. **Collect:** the owner sends a checklist link. Someone uploads on a phone with the existing resumable, hash-verified upload engine. The owner accepts each file, or sends it back with a reason.
2. **Keep:** accepted files are stored per project and copied by a background job into the owner's Google Drive. The copy survives Drive failures without duplicating files or losing them.
3. **AI access:** an MCP server lets an AI assistant (Claude, ChatGPT and the like) see what is missing, read accepted files, and create a request. Sensitive items are never exposed.
4. **Engineering:** tests, an access log and documentation at the same standard as the take-home.

**The differentiator to show:** client portals from aggregators and CRMs collect documents, but the broker's own AI cannot reach what they collect. DocHome is built to be connected to AI, with the owner in control of what the AI can see.

**The demo story** (recorded in task 9), with fictional data:
1. In Claude: "Ask Sam for his last two payslips and a bank statement."
2. Claude creates the request and returns the link.
3. On a phone: upload, interrupt, resume.
4. The owner sends one file back, and it is replaced.
5. Accepted files appear in Drive.
6. In Claude: "Is Sam's request complete? Summarise the payslips."

## Out of scope for v2

- Questionnaires.
- MFA.
- More than one owner account.
- Malware scanning.
- HEIC.
- OneDrive.
- Email or SMS sending.
- Public deployment.
- Passing Google's OAuth app verification. The app stays in Google's "Testing" mode, which allows only listed test users.

## Rules

1. **Fictional data only.** Never use real documents, even in the owner's own Drive.
2. **Behaviour:**
   - The take-home features keep working.
   - Every existing check passes after each task.
   - Existing migrations are never edited. Add new ones.
3. **Git:**
   - Work on branch `v2/collect-drive-mcp`, branched from `portfolio/wrap-up` if that is not merged yet, otherwise from `main`.
   - One draft PR, one or more commits per task.
   - Never merge, force-push or rewrite history.
4. **Secrets** (the Google client secret, the encryption key, tokens) live in `.env` only, never in Git. Add every new variable to `.env.example` with a placeholder.
5. **Dependencies:**
   - Pre-approved:
     - `@modelcontextprotocol/sdk`;
     - `@googleapis/drive`;
     - `google-auth-library`;
     - `@nestjs/throttler`;
     - `zod` (if the MCP SDK needs it).
   - Ask before adding anything else.
6. **Google:**
   - Unit and integration tests never call Google. Use a fake Drive client behind an interface.
   - Live Google calls happen only in the manual check in task 9.
7. **Reporting:**
   - Report only checks you actually ran, with commands and results.
   - Update `README.md`, `docs/ARCHITECTURE.md`, `docs/ASSET_CONTRACTS.md` and `docs/DELIVERY_VERIFICATION.md` as behaviour changes.

## What the user does first (Codex cannot do these)

Codex: show these steps to the user, and wait for the user to confirm them before task 6. Tasks 0–5 do not need them.

1. In Google Cloud Console, create a project (for example `dochome-dev`), and enable the **Google Drive API**.
2. **OAuth consent screen:**
   - user type External, publishing status **Testing**;
   - add their own Google account as a test user;
   - scope: `https://www.googleapis.com/auth/drive.file` only.
3. **Create an OAuth client:**
   - type Web application;
   - authorised redirect URI `http://localhost:3000/api/integrations/google/callback`.
4. Put the client ID and secret in the local `.env`. The variable names come from task 6.

Testing mode is enough for the demo. Google may expire refresh tokens in Testing mode after about 7 days, so reconnecting is a normal, documented step.

## Tasks, in order

### 0. Ask, then branch

- **Ask the user in one message:**
  1. Has the wrap-up PR been merged?
  2. Will you do the Google Cloud steps above now, or later? Tasks 0–5 do not need them.
- Create the branch.
- **Done when:** you are on `v2/collect-drive-mcp`.

### 1. Owner login

- **One owner account:**
  - `OWNER_EMAIL` and `OWNER_PASSWORD_HASH` in `.env`;
  - the hash is made with Node `crypto.scrypt`;
  - document a small `pnpm --filter api owner:hash` script that prints a hash.
- **Login:**
  - Login page in `apps/web`.
  - The API issues an httpOnly, SameSite=Lax session cookie, signed with `SESSION_SECRET`. Sessions are stored in a `owner_sessions` table with an expiry. Logout deletes the session.
- **Every existing owner route and API endpoint now requires a session:**
  - the projects page;
  - links, photos and videos.

  Public routes are only health, the client upload page and its endpoints (task 4), and the Google callback (task 6).
- **Rate limits:** apply them to login (`@nestjs/throttler`).
- **Tests:**
  - Update the Playwright e2e to log in through a test helper.
  - Add unit tests for: wrong password, expired session, logout, and a protected route returning 401.
- **Done when:** without a session, every owner endpoint returns 401, and all existing tests pass with login.

### 2. General resumable upload

- **Extract the resumable upload engine** (sessions, parts, SHA-256 identity, retry, recovery, the durable worker) from `apps/api/src/videos/` into a general module, such as `apps/api/src/uploads/`. Its rules come from an **upload policy object**:
  - allowed types;
  - maximum bytes;
  - content check;
  - what happens on publish.
- **The video flow becomes one policy** with the existing limits: MP4, 20 MiB, 5 MiB parts. Its behaviour and API responses stay the same.
- **Add content checks** for PDF (`%PDF-` header and `%%EOF` near the end), JPEG and PNG (magic bytes). They follow the same pattern as the existing `validateMp4`.
- **Location data:** remove location and other metadata from JPEG and PNG on publish. Use `sharp`, which is already a dependency, the same way the photos flow does.
- **Keep the consistency rule:** an unconfirmed commit never deletes bytes that might be referenced.
- **Tests:**
  - The existing video tests pass unchanged.
  - Add unit tests for each content check and for a policy that rejects wrong types and sizes.
- **Done when:** the video e2e passes, and a PDF can go through the general engine in a unit or integration test.

### 3. Collection model and owner API

- **Entities and migrations:**
  ```text
  Project (existing)
   └─ CollectionRequest (title, link token hash, optional access code hash, expires at, status: draft|sent|complete|closed|revoked)
       └─ CollectionItem (title, instructions, accepted types ⊂ {pdf, jpeg, png}, max files 1–10,
                          max bytes ≤ 20 MiB, required, sensitive, status: pending|uploaded|accepted|sent_back|waived, send-back reason)
           └─ Submission (upload id, file name, mime, size, sha256, storage key, status: received|accepted|replaced, timestamps)
  AccessEvent (actor: owner|uploader|mcp, action, target id, at, request id)
  ```
- **Link token:**
  - 32 random bytes, encoded base64url;
  - only its SHA-256 is stored;
  - the full link is shown once, at send time;
  - "Regenerate link" revokes the old one.
- **Access code:** optional, 6 digits, stored as a scrypt hash, with rate-limited checking.
- **Owner endpoints** (session required):
  - create, edit and send a request;
  - list requests for a project with progress ("3 of 5 accepted");
  - accept a submission, send it back with a reason, waive an item;
  - revoke a request;
  - download one file (logged in `AccessEvent`).
- **Request state:**
  - A request becomes `complete` when every required item is `accepted` or `waived`.
  - A send-back moves the item to `sent_back` and the request back to `sent`.
- **Tests:** unit tests for every state transition, token and code checks, limits taken from item rules, and the access log.
- **Done when:** the whole request life cycle works through the API in integration tests.

### 4. Uploader page (public, mobile first)

- **Route:** `/r/[token]` in `apps/web`. No account is needed.
- **Pages, in order:**
  1. Trust header: the owner's display name and project title.
  2. Code entry, if the request has a code.
  3. Checklist, with item instructions and accepted types and size.
  4. Upload with the camera or from files, using the general resumable upload.
  5. A "sent back" banner with the reason.
  6. A "done" page.
- **Endpoints:**
  - Public endpoints accept only actions on their own request's items.
  - Limits come from the item's rules, never from the client.
  - Rate limits apply.
- **Copy:** English only for v2. Keep all copy in one file, so Chinese can be added later.
- **Tests:**
  - Playwright: open the link, upload a PDF, interrupt a multi-part upload and resume it after a reload, see a send-back and replace the file.
  - axe: no violations on these pages.
- **Done when:**
  - the e2e passes at 390 px;
  - the layout holds at 320 px;
  - the keyboard reaches every control.

### 5. Owner screens

- **Pages:**
  - On a project, a "Requests" section next to links, photos and videos.
  - Request builder: add items, set the rules for each, reorder them by drag-and-drop **and** keyboard, mark items sensitive or required.
  - Send step: copy the link and an optional code, plus a short message to copy.
  - Request view: each item's status, a preview (image, or the PDF's first page in the browser's viewer), accept, send back with a reason, and waive.
- **Style:**
  - Use the existing components and Panda tokens.
  - If the wrap-up re-skin was done, use its tokens.
  - No new design work.
- **Tests:** React Testing Library for the builder (adding, removing and reordering by keyboard) and for the review actions. Extend the e2e to cover owner review.
- **Done when:** the full collect → review → send back → replace → accept loop works in the browser.

### 6. Google Drive copy

**Needs the user's Google setup.**

- **Environment variables** (all in `.env.example`):
  - `GOOGLE_CLIENT_ID`;
  - `GOOGLE_CLIENT_SECRET`;
  - `GOOGLE_REDIRECT_URI` (`http://localhost:3000/api/integrations/google/callback`);
  - `TOKEN_ENCRYPTION_KEY` (32 bytes, base64).
- **Settings page with "Connect Google Drive":**
  - OAuth with scope `drive.file` only.
  - `state` is checked against the session.
  - The refresh token is stored encrypted with AES-256-GCM.
  - The page shows the connected account's email.
  - Disconnect revokes the token and deletes it.
  - If the Google variables are missing, the settings page does not show the Drive section at all. No dead buttons.
- **On accept, write a `drive_exports` row in the same transaction** (an outbox):
  - submission;
  - status `pending|done|failed`;
  - attempts;
  - next attempt at;
  - last error;
  - Drive file id.
- **A worker job, following the existing worker pattern, copies each pending row into Drive:**
  - **Folders:** `DocHome/<project title>/<request title>/<item title>/`. Create missing folders, and cache their ids.
  - **Idempotent:** before uploading, search the app's own files for `appProperties.dochomeSubmissionId`. If the file exists, record its id instead of uploading again.
  - **Retry:** exponential backoff for 429 and 5xx; stop after N attempts and mark the row `failed`.
  - **Revoked access:** mark the row `failed` and tell the owner to reconnect.
  - A sent-back or replaced file is never deleted from Drive automatically. Only new accepted files are added.
- **Owner UI:**
  - each accepted file shows "Copied to Drive", "Waiting", or "Failed" with a retry button;
  - a link opens the Drive folder.
- **Tests:**
  - with the fake Drive client: success, a retry after a 503, idempotency after a crash between upload and DB update, revoked access, and the missing-config case;
  - one test that the token is never logged or returned by any endpoint.
- **Done when:** all Drive tests pass with the fake client, and the manual check in task 9 copies a file into the user's real Drive.

### 7. MCP server

- **Endpoint:** inside the API, at `/mcp`, using the Streamable HTTP transport from `@modelcontextprotocol/sdk`. It shares services with the REST API. Do not duplicate logic.
- **Authentication with personal access tokens:**
  - The owner creates a token in settings, with a name and a scope: `read` or `read_write`.
  - The token is shown once and stored only as a hash.
  - The settings list shows each token's last-used time, and tokens can be revoked.
  - MCP requests send it as `Authorization: Bearer`.
- **Tools.** Each tool has a clear description and an input schema. All results are plain JSON and small.

  | Tool | Scope | Returns |
  | --- | --- | --- |
  | `list_projects` | read | id, title, request counts |
  | `list_requests` | read | for a project, or all: status, progress, expiry |
  | `get_request` | read | items with status, rules and send-back reasons; missing required items |
  | `list_files` | read | accepted submissions: name, type, size, item, accepted at. Items marked sensitive are listed as "sensitive: hidden". |
  | `read_file` | read | the content of one accepted, **non-sensitive** submission, at most 5 MiB: PDF as an embedded resource, images as image content. Refused for sensitive items, with a clear error. |
  | `create_request` | read_write | creates and sends a request: title, project, items with rules, expiry in days. Returns the link once. |
  | `review_item` | read_write | accepts, sends back (reason required) or waives an item |

- **Access log:** every MCP call writes an `AccessEvent` with actor `mcp` and the token name. `read_file` is always logged.
- **Rate limits** on `/mcp`.
- **Tests:**
  - An integration test uses the SDK's client against the running server: list, create, read a non-sensitive file, refuse a sensitive file, refuse `create_request` with a `read` token, and reject a revoked token.
  - A unit test checks that no tool returns file content for sensitive items.
- **README section "Connect an AI assistant":**
  - how to create a token;
  - the Claude Code command: `claude mcp add --transport http dochome http://localhost:3001/mcp --header "Authorization: Bearer <token>"`;
  - the general setup for other MCP clients;
  - an example conversation.
- **Done when:** the integration test passes, and the user can connect Claude Code locally and run `list_requests`.

### 8. Documentation

- **README:**
  - Update the pitch: collect → keep in Drive → reach with AI.
  - Add the demo story, setup (Google steps, `.env`, owner hash) and the MCP connection.
  - Move "What I would build next" forward: questionnaires, MFA, malware scanning, OneDrive, deployment.
- **`docs/ARCHITECTURE.md`:**
  - the general upload engine and its policies;
  - collection states;
  - the Drive outbox and its failure handling;
  - MCP authentication and the sensitive-item rule;
  - an updated diagram.
- **`docs/ASSET_CONTRACTS.md`:** the new REST endpoints and the MCP tools, with their schemas.
- **`AGENTS.md`:** describe the v2 scope as built, and keep the maintenance-mode rules.
- **Done when:** a new reader can set it up from the README alone.

### 9. Verify and record

- **Run:**
  - `pnpm typecheck`;
  - `pnpm lint`;
  - unit tests in both apps;
  - `pnpm build`;
  - `pnpm test:e2e` (Docker);
  - the MCP integration test;
  - the Markdown link check.
- **Manual check with the user's Google test account and fictional files.** Do it only with the user present, or ask the user to do it and report back:
  1. Connect Drive.
  2. Create a request with Claude through MCP.
  3. Upload on a phone-sized browser, interrupt and resume.
  4. Send a file back and replace it.
  5. Accept it, and see it appear in Drive.
  6. In Claude, ask "is it complete?" and read a non-sensitive file.
  7. Disconnect Drive.
- **Record** a 60–90 second video of the demo story and save it as `docs/images/v2-demo.mp4` (with a poster image). Credit it in `docs/images/CREDITS.md`.
- **Write everything** in a dated v2 section of `docs/DELIVERY_VERIFICATION.md`.
- **Done when:** every check passes, or each failure or skipped check is written down with its reason.

### 10. Deliver

- Push the branch and open a **draft** PR.
- **PR description:**
  - scope delivered;
  - deliberate omissions (see "Out of scope for v2");
  - validation evidence;
  - AI assistance;
  - known limits (Testing-mode OAuth, single owner, no malware scan);
  - suggested next steps.
- **Stop. Do not merge.**
