# Pattern JSON

One pattern is one JSON object. The JSON Schema is in [../schema.json](../schema.json).

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 120 characters | The name of the pattern. |
| `grid` | yes | list of row strings, or text with one row per line | 300 by 300 | One character per stitch. Every row has the same length. |
| `key` | yes | object | 48 entries | Maps each grid character to a colour. See below. |
| `mode` | no | `cross-stitch` or `knitting` | | Default `cross-stitch`. |
| `working` | no | `flat` or `round` | | Knitting only. Default `flat`. |
| `kicker` | no | text | 60 characters | A short label above the title. |
| `fabric` | no | text | 60 characters | Fabric or yarn note, such as `14-count Aida`. |
| `notes` | no | text | 600 characters | Short stitching notes under the key. A blank line starts a paragraph. |
| `overlap` | no | whole number 0 to 10 | | Rows and columns repeated on the next page of a large chart. Default 2. |
| `cell` | no | number 2.5 to 8 | | Cell size in millimetres. Left out: the largest size that fits one page, or 4.5 over several pages. |
| `footer` | no | text | 120 characters | One line at the foot of each page. |
| `theme` | no | see [themes.md](themes.md) | | Default `sampler`. |
| `paper` | no | `a4` or `letter` | | Default `a4`. Portrait. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. The chart grid stays left to right. The engine's own words (Key, Page 1 of 5, Total) follow `lang` for `en`, `fr`, `de`, `es`, `pt` and `ja`; other languages show English. |
| `labels` | no | object of text | | Override single engine words, for example `{"key": "Legend"}` or another language. Keys: `key`, `colour1`, `colourN`, `perColour`, `total`, `legendTitle`, `page`, `pageOnly`, `part`, `rows`, `stitches`, `range`, `crossStitch`, `knitting`, `keyShort`, `size`, `stitchesInAll`, `mapCaption`, `overlap1`, `overlapN`, `knitRound`, `knitFlat`. Templates use `{slots}` such as `{n}` and `{total}`; see `scripts/lib/labels.mjs`. |
| `$schema` | no | URL | | Lets editors check the file. |

Any other field is an error.

## The key

Each key is exactly one character, and every character in the grid must be a key. Each value is an object:

| Field | What it holds |
| --- | --- |
| `name` | A plain colour name, up to 40 characters. Required unless `blank`. |
| `color` | A hex colour such as `#3a6ea5`. Required unless `blank`. |
| `code` | Your own code for the floss or yarn, up to 12 characters. Left out: `C01`, `C02` and so on. Never use a thread brand's numbers. |
| `symbol` | A shape name or one character. Left out: chosen for you, the most used colour first. |
| `stitch` | Knitting only: `knit`, `purl`, `yo`, `k2tog` or `ssk`. Sets the symbol. |
| `blank` | `true` for cells with no stitch. They show the fabric and are not counted. |

Shape names: `disc`, `cross`, `ring`, `square`, `up`, `plus`, `diamond`, `down`, `frame`, `star`, `slash`, `backslash`, `dash`, `bar`, `chevron`, `half`, `hash`, `bowtie`, `dot`.

In cross-stitch, two colours cannot share a symbol. In knitting, two entries may share a symbol if their colours differ. A colour that fills most of the chart gets the small `dot` unless you set a symbol.

Stitch symbols: `knit` is an empty cell, `purl` is a dot, `yo` is a ring, `k2tog` is a slash, `ssk` is a backslash.

## Knitting

- Row 1 is at the bottom. Stitch 1 is at the right.
- `flat`: odd rows (number on the right) read right to left. Even rows (number on the left) read left to right, and each stitch is worked the opposite way.
- `round`: every row reads right to left.

## Example

```json
{
  "title": "Tiny heart",
  "grid": [".R.R.", "RRRRR", ".RRR.", "..R.."],
  "key": {
    ".": { "blank": true },
    "R": { "name": "Red", "color": "#cc2233" }
  }
}
```

## Large charts

A chart that does not fit one page at 3 mm cells becomes a cover page (map and key) and chart parts named A1, B1, A2 and so on. Each part repeats `overlap` rows and columns of its neighbour. The repeat is hatched.
