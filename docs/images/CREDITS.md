# Media credits

## Historical Riverside House recovery inputs

The earlier workspace captures and the retained recovery recording used these inputs for a fictional project. The source pages specify [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The originals and any local conversions stay outside Git. The scenes illustrate construction at different sites.

| Local name | Original and creator |
| --- | --- |
| Site overview.jpg | [Houses being built](https://commons.wikimedia.org/wiki/File:Houses_being_built.jpg) by Nashucks |
| Site progress.jpg | [House Construction](https://commons.wikimedia.org/wiki/File:House_Construction.jpg) by SrikanthLunavath |
| Roof framing.jpg | [House framing](https://commons.wikimedia.org/wiki/File:House_framing.jpg) by Wikideas1 |
| Riverside earthworks.mp4 | [Excavator footage](https://commons.wikimedia.org/wiki/File:Miejscu-pracy-koparka-budowlanych-3741.webm) by bellergy, excerpt converted from WebM for local use |

Sharp auto-oriented the photos, resized them to 1920 px wide and exported JPEGs at quality 90 without metadata. Chrome captured about 12 seconds of the excavator clip as silent H.264 using a 1920 × 1080 canvas and MediaRecorder. macOS avconvert remuxed it with PresetPassthrough. The resulting MP4 is 11,365,456 bytes.

## Running application

The [desktop](mixed-assets-desktop.jpg), [tablet](mixed-assets-tablet.jpg) and [mobile](mixed-assets-mobile.jpg) screenshots show the local production build in Chrome with the Requests navigation, three original illustrations and playback paused at three seconds. The eight-second River study MP4 is a slow zoom into the original river illustration encoded locally with AVFoundation. It contains no third-party media or audio. The stills and clip may be reused for the DocHome demo and portfolio. The [recovery recording](recovery.gif) uses timestamped Playwright captures of the same application encoded with Sharp. Its [poster](recovery-poster.png) is a decoded frame showing the wrong-file message. Playwright interrupted one network request. The API, PostgreSQL, S3Mock, worker and player ran locally throughout. The rejected sample was a copy with one byte changed.

See the [demo instructions](../RUNNING.md#recreate-the-demo). Earlier development captures were retired because the source of the street video could not be verified.

## Website illustrations

The [browser runner](../../scripts/run-mixed-assets-e2e.sh) renders [original vector fixtures](../../scripts/ci/illustrations.mts) with Sharp. File 1 changes from `dawn.png` to `hills.png`, lowering the peaks to leave more sky. File 2 changes from `dusk.png` to `coast.png`, moving the sun higher and replacing the dark blues with sea green and pale yellow. File 3, `river.png`, stays approved. The six [review captures](../RUNNING.md#website-launch-walkthrough) use this artwork and fictional names. The illustrations and captures may be reused for DocHome’s demo, documentation and portfolio.

The [68-second walkthrough](review.gif) and [still frame](review-poster.png) were edited from Playwright recordings of the [revision scenario](../../apps/web/e2e/review.spec.ts) on a local production build. The recording pass entered both return reasons in the UI, presented fictional daytime timestamps in Perth and used a 1440 × 900 desktop and 390 × 844 phone viewport. Captions and illustrations beside the phone are editorial. The nine cuts shorten waits and hold decisions for readability. The recording and still may be reused for DocHome documentation and portfolio material.

## Repository assets

The seven [design renders](../design/reference-v2/png/) were generated from the project's [HTML generator](../design/reference-v2/src/build.mjs) and [CSS](../design/reference-v2/src/tokens.css). The editor, picker, sharing panel, mobile overview and individual Arrive, Review and Book screens use fictional content and drawn illustrations. See the [font licences](../design/FONT_LICENSES.md).

The [home, image, pin and upload icons](../../apps/web/public/icons/) are original SVG geometry drawn in code for the portfolio revision.

## CI clips

The [wide](../../scripts/ci/fixtures/wide.mp4) and [tall](../../scripts/ci/fixtures/tall.mp4) MP4s are original synthetic H.264 test patterns generated for DocHome with AVFoundation. Each consists of 168 solid grayscale frames at 24 fps, without audio or third-party footage. They may be reused and redistributed for this project's tests. The [system test runner](../../scripts/ci/system-tests.sh) appends a six MiB MP4 free-space box to a temporary copy of the wide clip to exercise multipart transfer.
