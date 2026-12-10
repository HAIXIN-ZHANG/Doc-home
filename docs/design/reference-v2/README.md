# DocHome reference v2 — Apple-style revision

The Apple-style revision of reference v1, chosen by the user after Checkpoint A. It keeps v1's product structure and content and changes the visual language: system typography (Inter as the licence-safe stand-in for SF Pro), cool neutral greys, larger continuous corners, grouped inset lists, segmented controls, iOS-style switches, Reminders-style round checkboxes, capsule client buttons, sheets that push the page back, and light translucency on bars only. It also fixes the contrast problems found at Checkpoint A (faint text, Harbourline eyebrow colour, control borders).

The visual values are defined in [tokens.css](src/tokens.css).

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

## Design intent

1. **Two expressions.** The merchant workspace is DocHome's own product UI: neutral warm pearl, graphite ink, a single custom evergreen accent (`#1F4A3D`) on primary actions only, Geist for UI text. The client page belongs to the merchant: their colours (here navy `#14304A` on sand `#F5F0E8`), a display serif (Newsreader) for headings, and only a small "Shared with DocHome" credit.
2. **Content, not files.** Sections have human titles and purposes ("Welcome video", "Preparation checklist"), not file names or sizes. A source (Google Drive, Canva) appears as a quiet chip; the file stays where it lives.
3. **Organised by story, not file type.** A page is an ordered list of sections that reads top to bottom: welcome → prepare → read → resources → book.
4. **Every page ends with an action.** The client always has a booking or contact action in reach (sticky bar on mobile).
5. **Trust before sharing.** The picker flags files that only the merchant can open; the share panel confirms every section opens without a sign-in before the link goes out.
6. **Depth from hairlines and soft shadows, not borders on everything.** Surfaces use a 1px low-alpha ring plus a small shadow. Lifted and floating layers (drag, popover, modal) use progressively larger, softer shadows.
7. **Privacy boundary.** The client checklist stores ticks on the device and tells clients not to upload documents. DocHome presents material; it does not collect sensitive client files.

## Reference values (exploratory)

- Product neutrals: pearl `#F6F5F1`, surface `#FFFFFF`, mist `#EFEEE9`, line `#E4E2DB`, ink `#1B1C1E`, ink-2 `#54565A`, ink-3 `#85878B`
- Accent: evergreen `#1F4A3D`, sage `#E4EBE4` / `#2D5848`; warning `#FBF2DF` / `#7A4E00`; danger `#A8321F`
- Product type (Geist): 28/34 semibold page title (−0.022em), 20/28 title, 15/22 heading, 14/20 body, 13/18 small, 12/16 caption; weights 400 / 500 / 600
- Client type: Newsreader 34/37 hero (−0.022em), 27/31 section, Geist 15/21 body
- Radius: 6 / 8 / 12 / 16 / 22; 8 for controls, 12 for rows and cards, 16–18 for popovers and modals, 22 for mobile sheets
- Shadows: see `--shadow-1`, `--shadow-2`, `--shadow-lift` and `--shadow-pop` in `tokens.css`
- Icons: 16px grid, 1.5px stroke, round caps and joins

Fonts: Geist and Newsreader are both under the SIL Open Font License; check current licence text before shipping.

## Placeholders to replace later

- The video poster is a drawn gradient stand-in for a real recorded frame.
- Document thumbnails are drawn in CSS; real previews come from the source (Drive/Canva thumbnail APIs).
- The status bar and phone bezel are generic drawings, not a device mock-up of a specific product.
