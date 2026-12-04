# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-04

First release.

### Added

- Agent skill `stitchchart-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes a pattern file, validates it, shows theme previews and renders the chart.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `import`, `pdf` and `themes`.
- Charts from a text grid and a colour key. Symbol and colour in every cell, a bold line every ten stitches, row and column numbers, centre arrows, and a key with stitch counts.
- Knitting mode: rows numbered from the bottom, odd rows right to left, flat or in the round, and symbols for knit, purl, yarn over, k2tog and ssk.
- Large charts split into pages that repeat a few rows and columns, with a cover map and a part label on each page.
- `import` turns a small PNG or PPM into a pattern file, with a built-in PNG decoder and colour merging.
- Validation that every grid character is in the key, with the row and column of each mistake.
- Five themes: `sampler`, `nordic`, `contrast` (symbols only), `pixel` and `booklet`.
- Print-ready HTML for A4 and US Letter. Right-to-left and non-Latin text work. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/stitchchart-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/stitchchart-md/releases/tag/v0.1.0
