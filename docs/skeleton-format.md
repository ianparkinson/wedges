# Skeleton format

A _skeleton_ describes the strokes of one sign as a particular font draws it: where each wedge starts, which way it points, and how long it is, and where each Winkelhaken's vertex is and which way it opens. The matcher compares a user's drawing with these skeletons. This document defines the skeleton files in `data/skeletons/` and the shapes they contain.

Skeleton files describe the glyphs themselves, not a sample of someone drawing them, so that you can check a skeleton against its font and review or edit a file by hand.

## Shapes in a font

The format assumes that a font draws cuneiform from two kinds of shape.

A _wedge_ has a triangular _head_ and a straight _tail_:

- The head's _aspect_, its depth divided by the width of its back edge, is roughly constant throughout most fonts.
- In some fonts, the head's back edge isn't square to the tail, but leans by a roughly constant angle.
- Some fonts have no distinct head: their wedges taper over their whole length. These fonts are called _tapered_; the others are _headed_.
- A wedge can be a bare head, with no tail.
- A _headless line_ is a straight line with no head, which some glyphs contain.

A _Winkelhaken_ is a chevron: two legs of equal length that meet at a vertex. The angle between the legs is roughly constant throughout a font, but differs from one font to another.

A Winkelhaken can look like a wedge head with no tail. In fonts built from separate wedges, the two have quite different angles, but in some fonts they look alike.

Fonts often draw a sign with different strokes, so each font needs its own skeletons. You can't derive them from another font's skeletons.

The format doesn't cover curved strokes, which a few signs have.

These assumptions come from measuring the glyphs of fonts that Wedges might use: Noto Sans Cuneiform; the Oracc fonts CuneiformOB, CuneiformComposite, and CuneiformNA; Sinacherib; and Sylvie Vanséveren's Assurbanipal, Esagil, Santakku, SantakkuM, and UllikummiA. A script fitted wedges and Winkelhaken to each font's rendered glyphs, and found the following:

- A wedge head's aspect is about 0.80 in Sinacherib, 0.86 in CuneiformOB, and 0.6–0.7 in the Vanséveren fonts. CuneiformNA's heads are all about as deep, whatever their width, so their aspect runs from about 0.6 to 1.4. Noto's wedges taper over their whole length.
- In the Vanséveren fonts, a head's back edge leans by about −3° to −8°. Elsewhere, it's square.
- Tails are straight, and often exactly horizontal or vertical.
- Winkelhaken have legs of equal length when measured along their center lines, even in the Vanséveren fonts, whose Winkelhaken look lopsided from the outside. The angle between the legs is from about 70° to 105°, depending on the font.
- In fonts built from separate wedges, a head's point is about 60–65°, unlike a Winkelhaken. In the Vanséveren fonts, the two look very alike.

## Coordinate frame

Coordinates are in the font's own frame, scaled so that 1 em is 100 units:

- The origin (0, 0) is on the baseline, at the glyph's origin: the left of its advance, as the font defines it.
- The x axis points right, and the y axis points up. Parts of a glyph below the baseline have negative y.
- Positions and lengths are normally whole numbers, a step of 1% of the em. Use decimals only where whole numbers aren't precise enough.
- Angles are in degrees, at least 0 and less than 360, measured counterclockwise from the positive x axis: 0 points right, and 90 points up. They're normally whole numbers, but can have decimals where necessary.
- A skeleton isn't limited to a box: it can extend outside 0–100 in either direction.

Because skeletons are in the font's frame, a glyph rendered at a font size of 1 em lines up with its skeleton drawn at 100 units to the em, with no measuring. The frame is based on the em because cuneiform fonts rarely give a usable cap height: the Oracc fonts and Sinacherib report −1 or 0.

## Shape strings

Each shape is a string: an op, then its numbers, separated by single spaces.

### Wedge

```
w x y dir length head
```

| Value    | Meaning                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------- |
| `x y`    | The start: the midpoint of the head's back edge, the edge furthest from the tail.               |
| `dir`    | The direction from the start toward the end of the tail.                                        |
| `length` | The distance from the start to the end of the tail, including the head.                         |
| `head`   | The head size: the width of its back edge. Leave out any flare at the extreme tips of the edge. |

The file's per-font values describe the rest of the wedge:

- In a headed font, the head's depth is `headAspect × head`, if the file gives a `headAspect`. Then, a wedge whose `length` equals its head depth is a bare head. A `length` less than the head depth isn't valid.
- In a tapered font, the wedge narrows from `head` at the start to a point at the end of the tail.
- The head's back edge runs at `dir + 90 + headLean` degrees.

### Headless line

A headless line is a wedge with a `head` of 0:

```
w x y dir length 0
```

Either end could be the start, so the format fixes which one to use, following the direction that wedges most often run:

- For a vertical line, the start is the top end, the one with the larger y. So `dir` is 270.
- For any other line, the start is the left end, the one with the smaller x.

### Winkelhaken

```
k x y dir leg [angle]
```

| Value   | Meaning                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------- |
| `x y`   | The vertex: where the center lines of the two legs meet, inside the elbow.                               |
| `dir`   | The opening direction, from the vertex toward the open side, halfway between the legs. A `<` opens at 0. |
| `leg`   | The length of each leg, along its center line from the vertex to its tip.                                |
| `angle` | Optional. The angle between the legs, for a Winkelhaken that differs from the file's `winkelhakenAngle`. |

The legs' tips are at `dir ± angle / 2`. Without `angle`, they're at `dir ± winkelhakenAngle / 2`, where `winkelhakenAngle` is the file's per-font value.

Measuring a Winkelhaken along its center lines, rather than from its outer point, means that equal legs fit even where a font's Winkelhaken look lopsided from the outside.

Give `angle` rarely: only where a glyph's Winkelhaken opens noticeably wider or narrower than the font's usual angle, by more than about 8°. Small differences are within the variation between one Winkelhaken and the next, and recording them makes the file harder to review.

### Examples

AN: a horizontal wedge, two diagonal wedges, and a vertical wedge, all the same length and crossing at the center:

```json
["w 13 33 0 78 15", "w 24 5 45 78 15", "w 24 61 315 78 15", "w 52 72 270 78 15"]
```

IGI: a Winkelhaken opening to the right, then a vertical wedge, and a short horizontal wedge to its right:

```json
["k 18 31 0 31", "w 50 70 270 77 15", "w 60 32 0 37 15"]
```

## Skeleton files

There's one file for each font, named after it, such as `data/skeletons/noto.json`. The file name is the font's id in the app. Each file is formatted by Prettier, like the rest of the repo.

To replace a font's skeletons a batch at a time, build the new ones up in a second file, such as `data/skeletons/noto-next.json`, which the app doesn't load, and then replace the font's file with it. See [Review tooling](review-tooling.md).

```json
{
  "version": 2,
  "font": {
    "family": "Example Cuneiform",
    "version": "1.000",
    "unitsPerEm": 1000,
    "sha256": "4c5e1f0a9b2d3e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f"
  },
  "credit": "Based on Example Cuneiform by A. N. Author, licensed under the SIL Open Font License 1.1.",
  "comments": "Traced over Example Cuneiform 1.000.",
  "wedges": "headed",
  "headAspect": 0.84,
  "headLean": 0,
  "winkelhakenAngle": 100,
  "skeletons": [
    { "text": "𒀸", "shapes": ["w 3 34 0 70 30"] },
    { "text": "𒌋", "shapes": ["k 10 35 0 29"] },
    { "text": "𒋰", "shapes": ["w 3 26 0 70 28", "w 4 45 0 69 30"] },
    {
      "text": "𒊹",
      "comments": "Curved in this font, which the format can't describe."
    }
  ]
}
```

| Field                  | Meaning                                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`              | Always 2.                                                                                                                                                      |
| `font`                 | The font the skeletons were traced over: its family name, version, units per em, and the font file's SHA-256 hash. See [Font](#font).                          |
| `credit`               | Optional. Where the skeletons come from: the font they were traced over, its makers and its license, so that the file still says so when it's used on its own. |
| `comments`             | Optional. Notes on the file, such as who or what made it, and when.                                                                                            |
| `wedges`               | `"headed"` or `"tapered"`.                                                                                                                                     |
| `headAspect`           | A wedge head's depth divided by its size. Leave it out if the font's heads have no constant aspect, as in CuneiformNA. Not allowed in a tapered font.          |
| `headLean`             | The angle of a wedge head's back edge from square to its tail, in degrees, counterclockwise. Usually 0.                                                        |
| `winkelhakenAngle`     | The angle between a Winkelhaken's legs, in degrees.                                                                                                            |
| `templates`            | Optional. Groups of shapes that several entries use. See [Parts and templates](#parts-and-templates).                                                          |
| `skeletons[].text`     | The characters that the font draws as this glyph. See [Text](#text).                                                                                           |
| `skeletons[].shapes`   | Optional. The shapes, one string each, that belong to none of the entry's parts.                                                                               |
| `skeletons[].parts`    | Optional. Templates the entry uses, and groups of its own shapes. See [Parts and templates](#parts-and-templates).                                             |
| `skeletons[].comments` | Optional. Notes on this entry. Required when there are no `shapes` or `parts`.                                                                                 |
| `skeletons[].partial`  | Optional. `true` when the shapes leave out strokes that the format can't draw, such as a half-oval. Needs `shapes` or `parts`, and `comments` saying what.     |

The matcher uses only `winkelhakenAngle` of the per-font values. The others are for drawing skeletons and checking them against the font. The matcher uses `winkelhakenAngle`, and any Winkelhaken's own `angle`, only to place the tips of the legs when it measures a skeleton's size: it doesn't compare the angle between a drawn Winkelhaken's legs with a skeleton's. The file doesn't record stroke thicknesses: a tool that draws skeletons over a font can keep its own.

An entry with neither `shapes` nor `parts` records a sign that the file deliberately doesn't describe, with `comments` saying why.

### Parts and templates

A compound sign's glyph is mostly copies of its parts' glyphs, moved and scaled, and a family of compounds often shares one drawing of the outer part. Parts and templates record that structure, so that tools can select a whole part, and so that a family's shared drawing is described once.

Entries don't refer to other signs' skeletons, only to templates, so that a change to one sign never changes another sign without review. Measuring Noto's compounds against their parts' glyphs showed why:

- Of 1,602 uses of a part in a compound, 42% are exact copies of the part's glyph, moved and scaled. 19% have some strokes moved or left out, and 39% are redrawn, usually smaller with heavier strokes.
- 494 of the 589 × compounds share one of 50 outer drawings, such as URU with its middle strokes left out, each drawn identically in every sign of its family. Inner parts, once redrawn, are rarely drawn the same way twice.

So a reference to another sign's skeleton would be right for under half of part uses, but a family's shared outer drawing is identical wherever it appears.

The shapes an entry draws are its own `shapes`, together with the shapes of each of its `parts`. The order doesn't matter. A part is one of the following:

- **A template it uses**, `{ "use": "URU frame" }`, drawn exactly as the template's shapes give it. A template use has nothing else: no placement, and no shapes added, moved, or left out. If an entry needs any of those, it holds its own copy of the shapes in a group instead.
- **A group of its own shapes**, `{ "from": "𒄀", "shapes": [...] }`. `shapes` is required. `from` optionally gives the characters, or the name of a template, that the shapes were copied from, which tools use to label the group and to compare it with its source. The shapes may since have been moved, scaled, turned, or changed: they're what count. `comments` optionally holds notes on the group, such as how it differs from its source. A group doesn't record how its shapes were moved or scaled, which would fall out of step as soon as they were edited. A tool that needs that can fit the group's shapes to its source's.

A template is in the file's `templates` list:

```json
{
  "name": "URU frame",
  "shapes": ["w 3 46 270 55 12", "w 7 27 0 37 12"],
  "comments": "URU with its middle strokes left out, around an inner part."
}
```

| Field      | Meaning                                                                   |
| ---------- | ------------------------------------------------------------------------- |
| `name`     | The name entries use it by. Names are unique within a file.               |
| `shapes`   | The shapes, in the font's frame, where the entries that use it draw them. |
| `comments` | Optional. Notes on the template.                                          |

A template is only for shapes that its entries draw in the same place, unchanged, so a change to a template is right for every entry that uses it. If many template uses come to need a small change, such as one stroke moved, placement or overrides for templates could be added. Its shapes aren't a sign of their own, and the matcher doesn't use them except through the entries that use the template. Every template in a file must be used by at least one entry.

### Font

The `font` block identifies the font file that the skeletons describe. The font itself is in `data/fonts/`, unmodified, with its license. Before you use a font as a tracing reference, check that its license allows it; see [Prior art](prior-art.md#data-sources). The skeleton file doesn't name it: `src/review/redraw/fonts.ts` lists which font file each skeleton file describes. Several skeleton files can describe the same font.

A font update can move glyphs, so `sha256`, the file's SHA-256 hash in lowercase hex, pins the skeletons to one copy of the font. A data test checks that the font file has this hash. When the font changes, the test fails until you check the skeletons against the new font and update `sha256` and `version`. A weekly workflow opens an issue when a font changes upstream; see [Automated updates](automated-updates.md#fonts).

`version` is the font's version as its name table gives it, such as `2.001`, for people to read. Tests don't check it.

### Text

An entry's `text` is the code point or code points that identify the glyph: one or more code points, each either in the cuneiform blocks, U+12000–U+1254F, or private-use. More than one code point is a ligature: a sequence that the font draws as a single glyph.

A font can use private-use code points, U+E000–U+F8FF or in planes 15 and 16, for variant forms or groups of signs. A private-use code point means something only in its own font. In other text, it shows as a blank box or as another font's glyph.

Where a font draws the same glyph in more than one way, such as for a ligature and for a private-use code point, the file has an entry for each. The app decides which to offer.

Each `text` has at most one entry in a file.

The file doesn't record glyph names. Fonts don't have to include them, and many name each glyph only after its code point.

### Order

The order of templates, entries, parts, and shapes doesn't affect matching, but it's fixed, so that a tool rewriting a file changes only what it must:

- Entries are in order of `text`, compared one code point at a time, so a sign comes before the ligatures that start with it. Entries with the same `text` keep their order in the file. Compare code points, not UTF-16 code units: JavaScript's default string sort puts U+12000 before U+E000.
- Templates are in order of `name`, compared the same way.
- Within an entry, a group, or a template, shapes are in order of `x`, then `y`, smallest first, then the rest of the string, one token at a time: the op as text, and the numbers as numbers.
- Within an entry, the templates it uses come first, in order of name, then its groups, in order of their first shape.

In JSON, write `text` as literal characters, except private-use code points: write those as `\u` escapes, as UTF-16 surrogate pairs above U+FFFF, because editors and diff tools show them as blank boxes.

After editing a file by hand, run `npm run sort-skeletons` to put every file in `data/skeletons/` back in this order, with private-use code points escaped.

### Validation

The schema is `data/schemas/skeletons.schema.json`. The tests in `test/data/skeletons.test.ts` check each file in `data/skeletons/` against it, and also check the following:

- Templates, entries, parts, and shapes are in order.
- Each `text` has at most one entry.
- Each template's name is unique, every template is used, and every template use names a template in the file.
- Every direction is at least 0 and less than 360.
- Every `length` and `leg` is greater than 0, every `head` is at least 0, and, if the file gives a `headAspect`, every wedge is at least as long as its head is deep.
- Every Winkelhaken's own `angle` is greater than 0 and less than 180.
- Every headless line starts at the end that this document specifies.
