---
name: stitchchart-md
description: Turn a pixel grid, a small PNG or PPM image, or a text pattern into a print-ready cross-stitch or knitting chart, as one HTML file the user prints or saves as PDF. Use when the user wants a cross-stitch pattern, a knitting chart, a Fair Isle or colourwork chart, a pixel-art pattern for thread or yarn, or asks to turn an image or a text grid into a stitch chart with a key and stitch counts.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/stitchchart-md/
  repository: https://github.com/isatimur/stitchchart-md
---

# stitchchart-md

Turn the user's pattern into a chart: symbol and colour cells, bold lines every ten stitches, row and column numbers, centre arrows, and a key with stitch counts. The output is one HTML file. The user opens it and prints it, or saves it as PDF. Large charts split into pages that overlap.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/stitchchart-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/stitchchart-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/stitchchart-md.mjs` runs the same engine. Without a clone: `npx github:isatimur/stitchchart-md help`.

Below, `ENGINE` stands for the full path to `scripts/stitchchart-md.mjs`.

## Rules

- **Never invent the pattern.** Use only the grid, colours and counts the user gives, or the image they give. Ask for what is missing.
- **Use generic colour names and your own codes** (`F01`, `Y02`). Never use a real thread or yarn brand's numbers.
- **Keep the user's files.** Do not overwrite or delete their images or JSON.
- Write labels in the user's language. Set `lang` so Arabic, Hebrew, Persian and Urdu pages read right to left.

## Workflow

### 1. Collect the details

Ask in one message for what you do not have yet:

- The source: a text grid, a small PNG or PPM image (one pixel = one stitch, at most 300 by 300), or a description you can draw as a grid.
- Cross-stitch or knitting. For knitting: flat or in the round, and any knit, purl or lace stitches.
- The colours: names, and hex values if the user has them.
- Paper: A4 (default) or US Letter. Fabric or yarn note, if any.

If the user says "no questions", take the defaults: cross-stitch, A4, theme `sampler`, colours from the image. Say which defaults you took.

### 2. Write the pattern JSON

From an image:

```bash
node "ENGINE" import picture.png --max-colors 12 --title "Little fox" --out pattern.json
```

`import` merges colours down to `--max-colors` and names each one with a plain colour name. Open `pattern.json`, then rename colours and set `code` values. Add `"mode": "knitting"` for a knitting chart.

From a text grid, write `pattern.json` yourself. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Tiny heart",
  "grid": [".R.R.", "RRRRR", ".RRR.", "..R.."],
  "key": {
    ".": { "blank": true },
    "R": { "name": "Red", "code": "F01", "color": "#cc2233" }
  }
}
```

### 3. Validate

```bash
node "ENGINE" validate pattern.json
```

The check lists every problem. A grid character missing from the key is reported with its row and column: add it to `key` or fix the grid. Fix every error and run it again. Read the warnings too.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render the first sheet in every theme side by side and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview pattern.json --out pattern-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render and open

```bash
node "ENGINE" render pattern.json --theme sampler --paper a4 --out chart.html
```

The command prints the page count and the cell size. Open `chart.html`. To print: margins "None", "Background graphics" on, scale 100%.

`node "ENGINE" pdf chart.html --out chart.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the theme, the paper, the page count, the colour count and the total stitch count. Keep it short.

## Troubleshooting

- **"is not in the key".** A grid character has no key entry. Add it or fix the grid.
- **"look the same".** Two cross-stitch colours share a symbol. Change one `symbol`, or leave it out.
- **Too many pages.** Use fewer stitches, or set `cell` smaller (not below 3 mm for easy reading).
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past stitchchart-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/stitchchart-md.

- `nonogram-md`, when the pixel picture makes a nonogram: `/plugin install nonogram-md@artifacts`
- `paper-md`, when the crafter needs graph paper: `/plugin install paper-md@artifacts`
- `greetingcard-md`, when the finished stitch goes into a card: `/plugin install greetingcard-md@artifacts`
