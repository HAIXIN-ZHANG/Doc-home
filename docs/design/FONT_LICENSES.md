# DocHome design font licences

Reference v2 uses Inter for product and client UI text and Newsreader for client display headings. Both families are licensed under the SIL Open Font License, Version 1.1.

| Family | Copyright holder | Licence text |
| --- | --- | --- |
| Inter | The Inter Project Authors (2020) | [Inter OFL](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) |
| Newsreader | The Newsreader Project Authors (2020) | [Newsreader OFL](https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt) |

When distributing font files with the application, include each family's copyright notice and licence text. This study includes no font binaries. The web system font stack can select a font already available on the device.

The running app loads Inter locally from `@fontsource-variable/inter` and serves its [bundled copyright notice and OFL](../../apps/web/public/licenses/Inter-OFL.txt). No Apple font files are bundled.
