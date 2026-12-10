> Design exploration for a direction that was not built. The running app is described in the root README.

# DocHome reference v2

The study paired a neutral editor with a branded client page. See the [running app](../../../README.md) for the implemented project.

All business content is fictional. "Harbourline Home Loans", "Mia Chen", "Sam & Priya Kumar" and the documents shown are invented. Do not replace them with a real company, real people or real client data.

## Files

| File | What it shows |
| --- | --- |
| `png/01-merchant-editor.png` | Merchant workspace: page outline on the left, live client preview on the right, a section mid-drag |
| `png/02-asset-picker.png` | Unified asset picker: one search across Google Drive, Canva, library, upload and links; multi-select; files only the merchant can see are flagged |
| `png/03-quick-share.png` | Share popover after copying the link: access, expiry, open notifications, readiness check, open activity, turn off link |
| `png/04-mobile-client.png` | Client experience on a phone in three moments: Arrive, Review, Act |
| `png/04a/b/c-*.png` | The three phone screens at 390 × 844, one per file |
| `src/build.mjs` | Generates every screen from shared parts (icons, editor, client page) |
| `src/tokens.css` | Reference colour, type, radius and shadow values |
| `src/render.sh` | Builds the HTML and renders 2× PNGs with Chrome headless |

Re-render: `zsh src/render.sh` (needs Node and Google Chrome; fonts load from Google Fonts).

## Visual choices

Cool grey surfaces, Inter or the system UI font, grouped lists and a single evergreen accent keep the editor quiet. The client page uses navy, sand and Newsreader headings. The sharing concept flags restricted sources before a link goes out. The mobile sequence keeps the booking action within reach as the reader moves from the welcome video to the checklist.

The video poster, document thumbnails and device frames are illustrations generated in code. All values are in [tokens.css](src/tokens.css). See the [font licences](../FONT_LICENSES.md).
