# Stitchchart MD

[![CI](https://github.com/isatimur/stitchchart-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/stitchchart-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/stitchchart-md)](https://github.com/isatimur/stitchchart-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-111a35)](https://isatimur.github.io/stitchchart-md/)

Turn a pixel grid or text pattern into a printable cross-stitch or knitting chart.

![The strawberry sampler chart in the sampler theme: a red berry inside a blue cross-stitch frame, with a key below](site/shots/theme-sampler.jpg)

stitchchart-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/stitchchart-md/

## What it does

- Reads a text grid and a colour key, or a small PNG or PPM image.
- Draws a chart: a symbol and a colour in every cell, a bold line every ten stitches, row and column numbers, centre arrows.
- Adds a key with the stitch count for each colour. You name the colours and set your own codes.
- Knitting mode: rows numbered from the bottom, odd rows right to left, symbols for knit, purl, yarn over and decreases.
- Splits large charts into pages that repeat a few rows and columns.
- Checks that every grid character is in the key, and says where each mistake is.
- Prints on A4 or US Letter in five themes. Runs on Node 20 or newer with no dependencies.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/stitchchart-md
/plugin install stitchchart-md@stitchchart-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/stitchchart-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/stitchchart-md render pattern.json --out chart.html
```

## Ask your agent

> Make a cross-stitch chart from this 32 by 32 pixel heart. Use six colours and print it on A4.

The skill will:

1. Ask for the details it does not have yet.
2. Turn your image or grid into a small JSON file.
3. Validate it and fix every problem it finds.
4. Show the chart in every theme, so you can pick one.
5. Render the pages and open them for you to print.

## Themes

| | | |
| --- | --- | --- |
| ![Sampler theme](site/shots/theme-sampler.jpg) **sampler**: woven linen, indigo ink | ![Nordic theme](site/shots/theme-nordic.jpg) **nordic**: hairlines and air | ![Contrast theme](site/shots/theme-contrast.jpg) **contrast**: symbols only |
| ![Pixel theme](site/shots/theme-pixel.jpg) **pixel**: neon on dark | ![Booklet theme](site/shots/theme-booklet.jpg) **booklet**: two-ink leaflet | |

More in [skills/stitchchart-md/references/themes.md](skills/stitchchart-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/stitchchart-md.mjs <command>`. From anywhere, use `npx github:isatimur/stitchchart-md <command>`.

```text
stitchchart-md validate <pattern.json>
stitchchart-md render   <pattern.json> [--theme sampler|nordic|contrast|pixel|booklet] [--paper a4|letter] [--out chart.html]
stitchchart-md preview  <pattern.json> [--themes a,b] [--out previews.html]
stitchchart-md import   <image.png|image.ppm> [--max-colors 16] [--mode cross-stitch|knitting] [--out pattern.json]
stitchchart-md pdf      <chart.html> [--out chart.pdf]    # only when Playwright is installed
stitchchart-md themes
```

The input format is in [skills/stitchchart-md/references/schema.md](skills/stitchchart-md/references/schema.md) and [schema/stitchchart-md.schema.json](schema/stitchchart-md.schema.json). The seven patterns in [examples/](examples/) are invented.

## Develop

```bash
npm test             # engine, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on the planned pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
