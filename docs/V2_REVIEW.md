# DocHome V2 review record

[Claude’s second review](../README.md#how-this-was-built) covered changes through `a8b9e1c` on 13 December 2026. The owner accepted five decisions. The same reviewer rechecked `fd4b596...b23c2d7` and verified all eight original findings with no regressions. The two later fixes in `5c5f3d8` have separate local evidence.

| Finding | Decision | Fix commit | Test evidence |
| --- | --- | --- | --- |
| P1-a · Definite rejection retried like a lost commit | Fail closed items, revoked requests and stale targets immediately. Reconcile uncertain commits. | `2657c75`, `f81a53b` | One attempt and one object write per rejection. Lost-reply tests preserve publication. |
| P1-b · Worker delay and expiry blocked valid work | Use first completion time. Keep owner review available after expiry or revocation. | `2657c75`, `f81a53b` | Late worker, exact deadline, retry and revoked review cases. |
| P2-a · Waiver hid approvals | Resolve pending reviews first. Preserve approved downloads. | `2657c75`, `f81a53b` | HTTP 409 while pending, then approved PDF retrieval after waiver. |
| P2-b · Ambiguous counts | Separate files from items. Measure required items only. | `f81a53b` | Client header and owner summary component tests. |
| P2-c · Unclear file identity | Show the original name and time within the request. | `2657c75`, `f81a53b` | Public response field and isolation tests, mobile version checks. |
| P3 · Upload limit looked like progress | Mark an accepted item complete. | `f81a53b` | Component and Chrome cases with unused capacity. |
| Concurrent replacement | Admit one session per target. | `2657c75` | Two parallel admissions yielded 201 and 409. |
| Request parsers | Override body-parser and multer. | `f7a9351` | Frozen install passed. Production audit fell from nine to seven. |
| Follow-up P2 · Incorrect closed-link message | Allow scoped status after expiry for on-time completion only. | `5c5f3d8` | Processing and ready receipts in Chrome. API denies late, revoked, locked, mismatched and write requests. |
| Follow-up P3-a · File rule failure appeared as item closure | Return `FILE_REJECTED` and ask for another file. | `5c5f3d8` | FAILED after one attempt with the public code and message. |

[Integration cases](../apps/api/src/collections/collections.integration.spec.ts) · [Receipt test](../apps/web/e2e/checklist.spec.ts) · [Verification and CI](DELIVERY_VERIFICATION.md)

## The owner’s five decisions

1. Keep upload reliability and per-file replacement as the portfolio scope. Freeze the [studio expansion](ROADMAP.md). Read-only MCP precedes Drive if work resumes.
2. Completion strictly before expiry counts. Revocation blocks new uploads and publication. Owners can review existing submissions in both cases.
3. A waiver means no more files are needed. Pending review blocks it and existing approvals remain downloadable.
4. Show truncated original filenames and upload times next to file numbers and versions. Omit public thumbnails.
5. Future MCP writes are limited to `create_request`. Humans approve and waive in the UI. Sensitive items expose only title, status and counts. Label file content returned to an assistant as untrusted client input.

## Limits and deferred work

- **Receipt visibility** · Only a page opened before link expiry can show the receipt. Refreshing after expiry shows the unavailable message by design.
- **Receipt test coverage** · The browser E2E test mocks the receipt API. API integration tests exercise the real status endpoint.
- **Rejection after expiry** · The `FILE_REJECTED` message says “Choose another file,” but the expired link no longer accepts uploads.
- **P3-b** · Definitively rejected publications leave bytes at `submissions/<item>/<upload>`. Deletion is safe after confirmed rollback but deferred. An uncertain commit still requires reconciliation.
- **P3-c** · A waiver between completion and publication can cause `ITEM_CLOSED` within one worker tick. A future guard could block waiver while an item has a PROCESSING session.
- **Legacy sessions** · The [migration](../apps/api/src/database/migrations/1792627200006-upload-completion.ts) uses attempt start or migration time as an upper bound. Some older on-time uploads may be rejected.
- **Security** · The [15 December dependency update](DELIVERY_VERIFICATION.md#dependency-security--15-december-2026) resolved the seven findings in the TypeORM dependency tree. One owner, no MFA or malware scan. A shared link and optional code grant request-level access. Only fictional data in a local demo.
