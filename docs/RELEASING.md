# CI and release preparation

## What runs

[CI](../.github/workflows/ci.yml) checks pull requests against any base, pushes to main, and manual runs. A branch without a PR has no push run. New commits supersede earlier runs for the same PR. Every run checks tracked local Markdown paths, ordinary heading anchors and the release guard tests. The link checker does not fetch remote URLs or implement a full Markdown parser.

| Scope | App jobs | Storage and browser |
| --- | --- | --- |
| Documentation only | Skip both | Skip |
| Web | Web | Run |
| API implementation | API | Run |
| Shared configuration, unknown paths, collection/upload contracts and listed public DTOs | Both | Run |
| Manual verification or release candidate | Both | Run |

The **CI gate** job checks actual job outcomes against the selected scope. It fails if detection fails or a selected job fails, is skipped or is cancelled. Requiring that check in branch protection is a separate repository decision.

[System tests](../scripts/ci/system-tests.sh) run the existing integration and Chrome runners with two [synthetic clips](images/CREDITS.md#ci-clips). The hosted runner pulls the pinned image versions before invoking the scripts. To reproduce locally, install the locked dependencies, have Chrome and Docker running, and cache the two images first.

```sh
docker pull postgres:17-alpine
docker pull adobe/s3mock:5.2.3
bash scripts/ci/system-tests.sh
```

Both runners create fresh isolated containers. The browser runner prints its local output directory. GitHub retains the review captures and any Playwright failure PNGs for seven days. No video inputs, logs, cookies, traces or database volumes are included in that upload. Compare the desktop and phone captures with the [design references](design/README.md) before approving UI changes.

## Prepare a release

1. After the workflow lands on main, choose **Actions → Prepare release → Run workflow** on main. Use a new stable tag such as `v1.2.3`. Leave **Create an unpublished GitHub Release draft** unchecked for the first run.
2. Review the exact SHA, the full CI gate and the screenshots. Check open dependency alerts and known limitations with the owner. A successful run verifies functionality and does not grant deployment approval.
3. When a draft is wanted, repeat with the checkbox selected. The [workflow](../.github/workflows/release.yml) repeats full CI. Only the final draft job has write permission. It verifies that main still points at the tested SHA and rejects existing tags or releases visible to the token. A moved branch or failed API call stops the run.
4. Review the generated notes, commit, screenshots and remaining risks in GitHub Releases. Publishing is a separate manual owner action. There is no deployment or automatic publication step.

Use the release tag as the version of the repository snapshot. Package versions remain private workspace metadata. For a correction after publication, merge a fix through review and select a fresh patch tag. Do not move existing tags. If a run stopped after writing a draft, inspect Releases before trying again.

## Local checks

```sh
node scripts/ci/check-links.mts
bash scripts/ci/test-release.sh
```

The release tests use a local CLI stand-in with no GitHub credentials. They cover invalid versions, a non-main ref, a non-manual event, moved main, duplicate tags and releases, a read-only rehearsal and the exact target of a simulated draft. They do not verify live release permissions.
