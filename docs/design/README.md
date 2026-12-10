# Design exploration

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
