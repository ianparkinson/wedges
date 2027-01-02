# Review tooling

Skeletons are traced over a font's glyphs, so the way to check one is to draw it back and lay it over the glyph. This document describes the tools that do that: the redraw check, which scores a skeleton, and the review page, where you look through a file's skeletons.

## Redraw check

The redraw check draws a skeleton in its font's own style and compares it with the font's glyph, pixel by pixel. The code is in `src/review/redraw/`.

1. Read the glyph's outline from the font file in `data/fonts/`, at 1 em = 100, the skeleton's frame.
1. Draw each shape as the font draws its strokes. Skeleton files don't record stroke widths, so `src/review/redraw/fonts.ts` gives each font a _stroke style_:
   - In a tapered font such as Noto, a wedge narrows from its head to a flat tail end, and each leg of a Winkelhaken narrows from the vertex to its tip.
   - In an outlined font such as CuneiformComposite, a head and a Winkelhaken are each the outline of a triangle with its sides bowed in, and a tail is a plain line. Lines are wider on bigger heads and Winkelhaken. In a _sharp_ outlined font such as CuneiformNA, the lines are straight, with sharp corners and square ends, and skeletons measure a head's width between the middles of its lines.
   - Where necessary, `fonts.ts` overrides the style for specific signs.
1. Draw the glyph and the shapes on a canvas, two pixels to the unit, and count the pixels where they agree. A pixel counts as covered when it's at least half filled.

The check runs in the review page and in a data test, from the same code, so the two always agree. It reads fonts with [opentype.js](https://github.com/opentypejs/opentype.js), which runs in Node and in the browser alike, and draws on an `OffscreenCanvas`. Node has no canvas, so the tests provide one from [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas), which has the same API and draws with Skia, as Chrome does. Scores in the two agree to about 0.01. A rasterizer of our own would give identical scores everywhere, but it would be more code to maintain than a development dependency.

Stroke styles live beside the check, not in the skeleton files, which describe where strokes are, not how thick a font draws them. A font that draws strokes in a way no stroke style can describe needs a new style.

The check gives three scores for each sign, and one for each shape, all from 0 to 1:

| Score    | Meaning                                                                                      |
| -------- | -------------------------------------------------------------------------------------------- |
| Overlap  | The area both cover, divided by the area either covers. 1 is a perfect fit.                  |
| Missed   | The fraction of the glyph's ink that no shape covers: a stroke missing, or too short.        |
| Outside  | The fraction of the drawn shapes that lies outside the ink: a stroke too long, or misplaced. |
| By shape | The fraction of each shape that lies outside the ink, which picks out the stroke at fault.   |

For the score by shape, ink within half a unit of the shape counts as ink. Skeletons round to whole units, and a small stroke in a part of a compound may be only a unit or two wide, so rounding alone could put much of it off the ink.

A good skeleton doesn't reach an overlap of 1, because a font's strokes don't follow the stroke style exactly. For example, a good Noto skeleton scores about 0.85–0.95.

### Flags

The scores weigh every pixel alike, so in a compound, where the outer part holds most of the ink, a small inner part can be missing or out of place and the sign still score well. Leaving out a stroke that is hard to place even improves the shape scores. So the check also looks for the following, which the review page flags for a closer look:

- **Unclaimed ink.** Except in a partial skeleton, a patch of ink more than 1.5 units from every shape, of at least 8 square units once half a unit is trimmed off its edges, so that thin slivers along a stroke drawn a little narrow don't count. Removing any one stroke from the Noto skeletons left such a patch 99% of the time, and 93% of the time for a stroke in the inner part of a compound.
- **A part out of place.** For an entry with [parts](skeleton-format.md#parts-and-templates), the overlap within the box around each part's shapes, of the ink there and everything drawn there. Below the file's part limit, 0.65 for Noto, the part is flagged. Moving the inner part of generated compounds by 15% of its width brought this below 0.65 in 95% of them, but the sign's own overlap below 0.75 in only 39%.
- **Shapes left out of a copy.** A group copied from a template, or from a sign in the same file, with fewer shapes than its source.

None of these fails the data test. Noto does sometimes leave strokes out of a part, and a test that a generating script must pass rewards the script for meeting the test rather than for fitting the glyph.

### Data test

`test/data/redraw.test.ts` runs the check on every sign in the skeleton files that have limits in `src/review/redraw/limits.ts`, and fails with the sign's characters and code points when one falls outside them: an overlap too low, or a shape too far outside the ink. The limits catch a stroke that is missing or in the wrong place, not one slightly off. The test adds about three seconds to `npm run check` for each thousand signs.

## Review page

The review page shows every glyph in a skeleton file's font, with its skeleton drawn over it, so that you can check the skeletons, fix them, and mark them reviewed. It's for development only: the production build leaves it out. To open it, run `npm run dev` and go to http://localhost:5173/wedges/review.html. The page keeps its choices in its URL.

### Browse

- **Tiles** show each glyph in gray with the skeleton's shapes over it, the sign's OSL name, and its overlap score. A shape outside the data test's limit is red, a dashed red box surrounds unclaimed ink, and ⚑ marks a sign with [flags](#flags). Glyphs with no skeleton have tiles too, so you can see what's left to trace. Scores fill in over the first few seconds after the page opens.
- **Filters** show one group of signs by OSL entry, one Unicode block, or one status, such as untraced, unreviewed, failing the data test, or flagged. **Sort** orders the tiles by file order, by overlap with the worst first, or by each sign's worst shape.
- **Detail.** Select a tile to see it larger, with each shape numbered and scored, each part's overlap, why the sign fails the data test if it does, and its flags.
- **Lines.** In the detail, choose **Lines** to draw the skeleton in the tiles and the detail as the file describes it rather than as the font draws it. The scores are still those of the stroke style. You can edit in either view.
- **Reviewed marks.** Select **Reviewed** to mark a sign and move on to the next. A mark records the sign's shapes, so editing the skeleton clears it. Marks are kept in your browser's local storage, not in the repository. **Mark shown reviewed** and **Mark shown unreviewed** change every traced sign that the filters show.
- **Compare.** Choose a skeleton file under **Compare with**, and optionally a git ref, such as `main`, under **At ref**, to see which signs have changed: their shapes differ, or their font draws the glyph differently. Only the development server can read files from git history, through `src/review/server/vitePlugin.ts`.

### Edit

In the detail, select **Edit shapes**, or **Add shapes** for a glyph with no skeleton. The picture and scores follow every change.

- **Select** a shape by clicking it, or several by dragging a box across the background. Drag selected shapes to move them, or drag a corner of the box around them to stretch them. Drag a shape's handles to change its direction, length, head size, or a Winkelhaken's opening. Directions snap to multiples of 45°, unless you hold Alt.
- **Draw** a wedge from its head to the end of its tail, or a Winkelhaken from its vertex along one leg.
- **Fit to ink** moves the selected shapes, and scales several together, to where the sign's overlap is best. Put them roughly in place first.
- **Parts.** For a compound, choose a part under **Editing** to work on its shapes only, and **Insert part** to copy in the shapes of a template or of a part that the sign's name gives, ready to move and fit. See [Parts and templates](skeleton-format.md#parts-and-templates).
- **Text.** The shapes are also shown as text, one to a line, with each part's shapes under a heading. Edit the text directly, or move a line under another heading to move the shape into that part.
- **Save** writes the shapes into the skeleton file. The development server reads the file again just before it writes, changes only that sign's entry, puts the file back in order, and refuses an edit that doesn't match the schema. A part saved with a template's name stays a use of the template while its shapes are exactly the template's, and otherwise becomes a group copied from it.

The page updates as soon as a skeleton file changes, whether the page saved it or you edited the JSON. After editing the JSON by hand, run `npm run sort-skeletons`.

### Keys

| Key                            | Action                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| Left arrow, Right arrow        | Move to the previous or next sign shown.                                               |
| G, S                           | Hide or show the glyph, or the skeleton.                                               |
| L                              | Draw the skeleton as lines, or in the font's stroke style.                             |
| F                              | Fill the window with the detail, or shrink it back.                                    |
| Esc                            | Clear the selection, cancel drawing, shrink, or close.                                 |
| R                              | Mark the sign reviewed and move on. While editing, save first.                         |
| E                              | Edit the shapes.                                                                       |
| Ctrl+Enter                     | Save the edit.                                                                         |
| W, K, V                        | Draw a wedge, draw a Winkelhaken, or go back to selecting.                             |
| Arrow keys                     | Move the selected shapes. Hold Shift to move further.                                  |
| [, ]                           | Turn one selected shape by 1°, or several together by 45°. Hold Shift to turn further. |
| -, =                           | Shorten or lengthen the selected shape. Hold Shift for more.                           |
| I                              | Fit the selected shapes to the ink.                                                    |
| P                              | Select the whole of each part that the selection touches.                              |
| D                              | Duplicate the selected shapes.                                                         |
| Delete, Backspace              | Delete the selected shapes.                                                            |
| Ctrl+A                         | Select every shape, or every shape in the part being edited.                           |
| Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y | Undo, redo.                                                                            |

## Try skeletons in the app

The accuracy benchmark draws its test signs from the skeletons it tests, so it can't show whether new skeletons match what people draw. To try them by hand, open the app in development with the skeleton file named in the URL, such as http://localhost:5173/wedges/?skeletons=noto-next for `noto-next.json`, or follow **Draw with these skeletons** on the review page. The app then matches against that file instead of the default typeface's, `noto.json`, and when the file is a typeface's, such as `cuneiformComposite`, shows signs in that typeface's font. The production build ignores the parameter.
