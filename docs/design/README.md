# Design exploration

## Current review sample

Open the first row of [merchant review](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=649-3384) and [mobile replacement](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home?node-id=648-600) in Reference v2. The six editable frames use existing components, color variables, text styles and original landscape SVGs from the [browser test runner](../../scripts/run-mixed-assets-e2e.sh). Northbank Studio is a fictional sender. The [working sample](../../README.md#website-launch-walkthrough) implements the desktop file sidebar and themed mobile checklist. It also keeps filenames, local upload times, refresh and item settings. The six linked browser captures are from the application. The Figma status bar belongs to the device frame.

## Earlier HTML simulation

The [roadmap](../ROADMAP.md) freezes the wider studio proposal. Its [desktop](studio-concept/desktop.png) and [mobile](studio-concept/mobile.png) images are Chrome captures of a standalone HTML simulation created with Codex for DocHome on 12 December 2026. The examples use fictional names, original interface markup and inline icons. They contain no third-party photography or client documents and can be reused for this project's documentation. They do not depict a connected application or completed Figma screens.

## Earlier broker presentation concept

This study explored how a broker could arrange guides, videos and booking links into a branded page for a client. The concept was never built. The [running project media workspace](../../README.md#running-app-screenshots) has a different interface.

Start with the [merchant editor](reference-v2/png/01-merchant-editor.png) and the [three mobile moments](reference-v2/png/04-mobile-client.png). The [picker](reference-v2/png/02-asset-picker.png) and [sharing popover](reference-v2/png/03-quick-share.png) show how source permissions could affect sharing.

## Reproduce the images

From this directory on macOS with Node.js, zsh and Google Chrome installed, run the following command with access to Google Fonts.

```sh
zsh reference-v2/src/render.sh
```

The [renderer](reference-v2/src/render.sh) builds HTML from [shared markup](reference-v2/src/build.mjs) and [design tokens](reference-v2/src/tokens.css), then captures each screen at 2×. See [font licences](FONT_LICENSES.md) and the [screen index](reference-v2/).

## Figma record

The [Figma file](https://www.figma.com/design/8C3K9vrJg9zXlVye9ist7t/Doc-home) is paused at stage B2. Three review items remain open.

- The share URL domain wraps in nodes `509:2827` and `492:1386`.
- The Preview eye icon needs review in `487:885`.
- The scaled preview has detached effects in `487:1137`.
