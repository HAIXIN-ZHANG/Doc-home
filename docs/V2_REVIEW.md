# DocHome V2 review and fixes

**13 December 2026** — Claude completed the second review through `a8b9e1c`. Jason accepted all five recommendations. The base `v2/collect-drive-mcp` includes two later handoff commits through `fd4b596`. The implementation is on `fix/v2-review`. A focused recheck is pending.

## 交给 Claude 的复核 prompt

> Claude，请在 `/Users/haixin/.codex/worktrees/dochome-v2/doc-home` 阅读 AGENTS.md 和 docs/V2_REVIEW.md，查看 `git diff v2/collect-drive-mcp...fix/v2-review`。只复核本轮修复和可能引入的回归。Jason 已确认五项决定，无需重新讨论产品方向。
>
> 请按下表逐项核对实现和缺失测试。重点看事务回滚与提交回包丢失、完成时间和撤销边界、审核和豁免后的下载、同一目标并发补交、共享链接的字段隔离、文件和必填项计数，以及两个依赖覆盖。结合 docs/DELIVERY_VERIFICATION.md 区分已验证的行为和剩余风险。
>
> 用中文回复 Jason，列出审到的提交、结论、分级问题、文件与行号、复现证据、最小修复建议和未验证项。若未发现问题，请说明覆盖范围。只读复核，不改代码、依赖或 Figma，不启动集成开发，不发布、不合并。

## Jason’s five decisions

1. Keep an upload reliability showcase with the existing return-and-replace flow. Freeze the studio inbox, eight-screen expansion including S1–S3 and C1–C2, landing rewrite and Figma 05/06. Preserve all six Figma frames. If integrations resume, read-only MCP precedes Drive.
2. Completion before expiry counts even when the worker runs later. Owners may review existing files after expiry and revocation. Revocation blocks new uploads and publication.
3. Waiver means no further files are needed. Review every pending file first. Existing approvals remain downloadable.
4. On the client checklist, show a truncated original filename and upload time alongside the file number and version. No public thumbnails.
5. **Future MCP policy only.** A human approves and waives in the UI. The only permitted future write is `create_request`. Sensitive items expose title, status and counts only. Omit filenames, content and feedback. Label any file content returned to an assistant as **untrusted client input**.

## Findings and evidence

| Claude’s finding | Change | Regression evidence |
| --- | --- | --- |
| P1-a · A definite rollback consumed publication retries | `2657c75` records terminal `ITEM_CLOSED`, `REQUEST_CLOSED` and `REPLACEMENT_STALE` failures. Only uncertainty after preparing the commit triggers reconciliation. `f81a53b` explains recovery in the client. | Waive, revoke or supersede between completion and the worker tick. Each case checks one attempt, the code and one object write across repeated ticks. Existing lost-commit tests pass. |
| P1-b · Expiry and revocation prevented review, and worker delay could reject an on-time upload | `2657c75` persists first completion, compares it strictly before expiry and checks revocation under lock. Review excludes drafts and preserves revocation. `f81a53b` keeps review available. | Delayed publication, completion at expiry, repeated completion, late review, revoked review and denied new upload. |
| P2-a · Waiver hid approved files | `2657c75` preserves approved downloads and returns 409 while review is pending. `f81a53b` explains why the owner must review first. | Pending waiver conflict, then approve, waive and retrieve the approved PDF. |
| P2-b · Counts mixed items and files | `f81a53b` labels file totals and measures required items submitted or waived. | React Testing Library checks the client header and owner summary, including multiple files on one item. |
| P2-c · File numbers alone were ambiguous | `2657c75` projects name and creation time for the current request. `f81a53b` renders them for files and open returns. | Public response shape and foreign request isolation, no storage key or digest. Chrome checks replacement identity. |
| P3 · Remaining capacity looked like unfinished work | `f81a53b` marks acceptance complete and keeps the file cap as a limit. No acceptance rule change. | Client copy and browser checks with unused capacity. |
| Missing concurrency test | `2657c75` exercises concurrent upload creation for one `replacesId`. | Exactly one HTTP 201 and one 409. |
| Two request-facing dependency advisories | `f7a9351` updates only the body-parser and multer overrides and lockfile. | Frozen install and app checks pass. The production audit drops from nine to seven findings. |

[API cases](../apps/api/src/collections/collections.integration.spec.ts) · [Client header](../apps/web/src/features/collections/checklist-header.test.tsx) · [Owner summary](../apps/web/src/features/collections/requests.test.tsx) · [Chrome workflow](../apps/web/e2e/review.spec.ts)

Final local results were 178 API unit, 44 web, 48 integration and 8 Chrome tests passed. Typecheck, lint and production builds passed. See the [verification log](DELIVERY_VERIFICATION.md) for initial failures, the nonzero audit and checks outside scope.

## Limits and deferred work

- A request link and optional code identify a shared request. Anyone with that access can see its displayed filenames and times. There are no individual uploader accounts.
- [Migration 1792627200006](../apps/api/src/database/migrations/1792627200006-upload-completion.ts) uses attempt start or migration statement time as an upper bound for older processing sessions. An on-time legacy completion can be rejected if the bound falls after expiry. Drain queued document uploads before rollback.
- Seven TypeORM dependency findings remain open. See [the audit and rationale](DELIVERY_VERIFICATION.md). The [upload naming debt](ARCHITECTURE.md) is documented. No renaming, new screens, Figma edits, integrations or deployment in this change.
- Earlier checkpoints remain in Git. Tasks 0–5 and UI refinement reached `45c5c3f`, the proposal reached `0387914`, the runnable replacement demo reached `1cf5cc0` and the Next.js patch reached `2877755`. The [roadmap](ROADMAP.md) records the scope freeze.
