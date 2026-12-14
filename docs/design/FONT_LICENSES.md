# DocHome design font licences

Reference v2 uses Inter for product and client UI text and Newsreader for client display headings. Both families are licensed under the SIL Open Font License, Version 1.1.

| Family | Copyright holder | Licence text |
| --- | --- | --- |
| Inter | The Inter Project Authors (2020) | [Inter OFL](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) |
| Newsreader | The Newsreader Project Authors (2020) | [Newsreader OFL](https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt) |

When distributing font files with the application, include each family's copyright notice and licence text. Client headings use the [Newsreader Latin 500 web font](../../apps/web/public/fonts/newsreader-latin-500.woff2) from [Google Fonts](https://fonts.googleapis.com/css2?family=Newsreader:wght@500&display=swap), served locally with its [OFL and copyright notice](../../apps/web/public/licenses/Newsreader-OFL.txt).

The running app loads Inter locally from `@fontsource-variable/inter` and serves its [bundled copyright notice and OFL](../../apps/web/public/licenses/Inter-OFL.txt). No Apple font files are bundled.
