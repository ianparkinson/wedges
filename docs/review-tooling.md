# Review tooling

Skeletons are traced over a font's glyphs, so the way to check one is to draw it back and lay it over the glyph. This document describes the tools that do that: the redraw check, which scores a skeleton, and the review page, where you look through a file's skeletons.

## Redraw check

The redraw check draws a skeleton in its font's own style and compares it with the font's glyph, pixel by pixel. The code is in `src/review/redraw/`.

1. Read the glyph's outline from the font file in `data/fonts/`, at 1 em = 100, the skeleton's frame.
1. Draw each shape as the font draws its strokes. Skeleton files don't record stroke widths, so `src/review/redraw/fonts.ts` gives each font a _stroke style_: in a tapered font such as Noto, a wedge narrows from its head to a flat tail end, and each leg of a Winkelhaken narrows from the vertex to its tip.
1. Draw the glyph and the shapes on a canvas, two pixels to the unit, and count the pixels where they agree. A pixel counts as covered when it's at least half filled.

The check gives three scores for each sign, and one for each shape, all from 0 to 1:

| Score    | Meaning                                                                                      |
| -------- | -------------------------------------------------------------------------------------------- |
| Overlap  | The area both cover, divided by the area either covers. 1 is a perfect fit.                  |
| Missed   | The fraction of the glyph's ink that no shape covers: a stroke missing, or too short.        |
| Outside  | The fraction of the drawn shapes that lies outside the ink: a stroke too long, or misplaced. |
| By shape | The fraction of each shape that lies outside the ink, which picks out the stroke at fault.   |

For the score by shape, ink within half a unit of the shape counts as ink. Skeletons round to whole units, and a small stroke in a part of a compound may be only a unit or two wide, so rounding alone could put much of it off the ink.

A good skeleton doesn't reach an overlap of 1, because a font's strokes don't follow the stroke style exactly. A good Noto skeleton scores about 0.85–0.95.

### Flags

The scores weigh every pixel alike, so in a compound, where the outer part holds most of the ink, a small inner part can be missing or out of place and the sign still score well. Leaving out a stroke that is hard to place even improves the shape scores. So the check also looks for the following, which the review page flags for a closer look:

- **Unclaimed ink.** Except in a partial skeleton, a patch of ink more than 1.5 units from every shape, of at least 8 square units once half a unit is trimmed off its edges, so that thin slivers along a stroke drawn a little narrow don't count. Removing any one stroke from the Noto skeletons left such a patch 99% of the time, and 93% of the time for a stroke in the inner part of a compound.
- **A part out of place.** For an entry with [parts](skeleton-format.md#parts-and-templates), the overlap within the box around each part's shapes, of the ink there and everything drawn there. Below the file's part limit, 0.65 for Noto, the part is flagged. Moving the inner part of generated compounds by 15% of its width brought this below 0.65 in 95% of them, but the sign's own overlap below 0.75 in only 39%.
- **Shapes left out of a copy.** A group copied from a template, or from a sign in the same file, with fewer shapes than its source.

None of these fails the data test. Noto does sometimes leave strokes out of a part, and a test that a generating script must pass rewards the script for meeting the test rather than for fitting the glyph.

### Data test

`test/data/redraw.test.ts` runs the check on every sign in the skeleton files that have limits in `src/review/redraw/limits.ts`, and fails with the sign's characters and code points when one falls outside them: an overlap too low, or a shape too far outside the ink. The limits catch a stroke that is missing or in the wrong place, not one slightly off.

## Review page

The review page shows every glyph in a skeleton file's font, with its skeleton drawn over it. It's for development only: the production build leaves it out, and only the development server can read files from git history for it (`scripts/review/vitePlugin.ts`).

To open it, run `npm run dev` and go to http://localhost:5173/wedges/review.html.

- **File.** Choose a skeleton file from `data/skeletons/`. The page opens `noto.json` by default.
- **Tiles.** Each tile shows the glyph in grey with the skeleton's shapes over it, the sign's OSL name, and its overlap score. A shape outside the data test's limit is red, a dashed red box surrounds any unclaimed ink, and ⚑ marks a sign with [flags](#flags). Glyphs with no skeleton have tiles too, so you can see what's left to trace. The page scores the signs a few at a time after it opens, so the scores, and any sort or filter by them, fill in over the first few seconds.
- **Filters.** Show one group of signs by OSL entry (simple, modified, compound, deprecated in OSL, or not in OSL), one Unicode block, or one status: traced, untraced, reviewed, unreviewed, failing the data test, or flagged.
- **Sort.** In file order, by overlap with the worst first, or by each sign's worst shape.
- **Detail.** Select a tile to see it larger, with each shape numbered at its start and listed with how much of it lies outside the ink, under its part's heading as in the editor's text, then each part's overlap, why the sign fails the data test if it does, and the sign's flags. A sign can fail on its overlap with no shape marked red: then the detail says how much of the skeleton lies outside the ink and how much ink it misses, which tells strokes drawn too wide or a little off thin ink from strokes left out. While editing, the list and the parts' overlaps follow the text's parts. Clear **Glyph** or **Skeleton**, or press G or S, to hide either. Select **Full window**, or press F, to spread the detail over the whole window, with the picture as large as fits beside the rest, for complicated signs. Editing works there too, and the detail stays full window as you move through the signs. Under the sign's name are its code points and Unicode name, and a note if OSL deprecates it. Below that, the detail says which of the signs shown it is, and how many of the batch are reviewed, with a bar. The batch is every sign shown since the filters, sort or comparison last changed, so a sign marked reviewed while only unreviewed signs are shown still counts.
- **Reviewed marks.** Select **Reviewed**, or press R, to mark a sign and move on to the next. The mark records the sign's shapes, so editing the skeleton clears it. Marks are kept in your browser's local storage, not in the repo.
- **Mark shown.** Select **Mark shown reviewed** or **Mark shown unreviewed** to mark or unmark every traced sign the filters show, including tiles not yet drawn. Each asks you to confirm with a second button, which says how many signs it will change.
- **Edit.** In the detail, select **Edit shapes**, or **Add shapes** for a glyph with no skeleton, or press E. The picture takes the focus, so its keys work at once. The picture and scores follow every change.
  - **Drag.** Select a shape in the picture or the list, and drag it to move it. A wedge's handles set where it points and how long it is, from the end of its tail, and how wide its head is. A Winkelhaken's round handle, at the tip of its upper leg when it opens right, turns it and sets its legs' length, and the diamond on the other leg sets how far it opens. A wedge's head handle is a diamond too. Directions snap to multiples of 45° within 7°, unless you hold Alt, and a Winkelhaken's angle snaps to the file's within 3°, dropping its own.
  - **Draw.** Choose **Wedge** or **Winkelhaken**, or press W or K with the picture focused, and drag on the picture: from a wedge's head to the end of its tail, or from a Winkelhaken's vertex along one of its legs. A traced leg is taken as the upper leg of a Winkelhaken opening right, or the leg on the clockwise side of any other; hold Shift to trace the other leg. Clicking without dragging places a small Winkelhaken opening right. A new wedge takes the middle head width of the sign's other wedges. A new shape joins the part chosen under **Editing**, or else is the sign's own. After drawing, the editor goes back to **Select** with the new shape selected, ready to adjust. Press V or Esc to go back without drawing.
  - **Select several.** Drag across the picture's background to select the shapes whose middles lie in the box, holding Shift to add them to the selection. Shift-click or Ctrl-click a shape, in the picture or the list, to add it or take it out, and press Ctrl+A to select every shape. Select **Select part** or press P to widen the selection to the whole of each part it touches.
  - **Move and stretch several.** Drag any of the selected shapes to move them all. Drag a corner of the box around them to stretch them about the opposite corner, holding Shift to keep their proportions. Stretching moves each shape's start, and a wedge's tail end, with the stretch; a wedge's head widens with the stretch across it, and a Winkelhaken keeps its angle. Drag a corner past the opposite one to mirror the shapes.
  - **Turn several.** Select **Turn left 90°** or **Turn right 90°** to turn the selected shapes together about the middle of the box around them, as when a compound such as |4×(AN.NAGA)| repeats a part on its side: select the part, duplicate it, then turn the copy. With several selected, [ and ] turn them by 45°, or 90° with Shift. Quarter turns keep the shapes on whole units, so four of them bring the shapes back where they were.
  - **Fit to ink.** Select **Fit to ink** or press I to move the selected shapes, one whole unit at a time, to where the sign's overlap is best, scaling them together in steps of 5% too when there are several. It looks near where they are, up to 8 units away and 30% larger or smaller, so put them roughly in place first.
  - **Edit one part.** For a sign with parts, choose a part, or **Own shapes**, under **Editing**. The other parts' shapes fade, and dragging a box or Ctrl+A selects only the chosen part's. New shapes, drawn or duplicated, join it, after its other shapes, so you can add a stroke a part is missing. Choose **Whole sign** to go back.
  - **Insert a part.** Select one of the parts the sign's OSL name gives, offered as buttons: for |GA₂×(A.DA.HA)|, GA₂, A, DA and HA, each after the templates named after it, such as `template GA₂ frame`. A modified part, such as KA@t, is offered with the plain sign, KA. For any other part, select **Other…**, or for a sign whose name gives none, type or choose a template, as `template URU frame`, or a sign, by its characters and name, under **Part**, and select **Insert part**. Its shapes are added in place as a new part, under the template's heading or as copied from the sign, selected, and chosen under **Editing**, ready to move, stretch and fit. A template's part stays a use of it only while its shapes are untouched.
  - **Duplicate and delete.** Select **Duplicate** or press D to copy the selected shapes, a little right and down, into the part chosen under **Editing**, or else as the sign's own, and **Delete** or press Delete or Backspace to remove them.
  - **Keys.** With a shape selected and the picture focused, the arrow keys move it, [ and ] turn it, and - and = shorten and lengthen it, by more with Shift. With several selected, the arrow keys move them all, and [ and ] turn them together. Esc clears the selection. Ctrl+Z undoes, and Ctrl+Shift+Z or Ctrl+Y redoes.
  - **Text.** The shapes are also shown as text, one to a line, to edit directly. Lines that aren't shapes are listed, and stop the dragging until they're corrected. For a sign with [parts](skeleton-format.md#parts-and-templates), each part's shapes are under a heading: `# template URU frame` for a template it uses, `# from 𒄀` for a group copied from a sign or template, or `# group`. The sign's own shapes are under `# own`, last, and new shapes go there. Move a line under another heading to move the shape into that part, or add a heading to start a part.
  - **Save.** Select **Save** or press Ctrl+Enter, wherever the focus is, to write the shapes into the skeleton file, or press Esc in the text to cancel. Press R to save and then mark the sign reviewed and move on, as R does outside an edit; while there are lines that aren't shapes, R does nothing. The development server reads the file again just before it writes, changes only that sign's entry, puts the file back in order, and refuses an edit that doesn't match the schema in `data/schemas/`. A part saved with a template's name stays a use of the template while its shapes are exactly the template's, and otherwise becomes a group copied from the template.
- **Keys.** With a sign open, press the Left and Right arrow keys to move through the signs shown, G or S to hide or show the glyph or the skeleton, E to edit the shapes, F to fill the window or shrink back, and Esc to shrink it back or, if it's not full window, close it.
- **Compare.** Choose a skeleton file under **Compare with**, and optionally a git ref, such as `main` or `HEAD~1`, under **At ref**. With no ref, the page compares with the file as it is now, for example a file of new skeletons against `noto.json`. At a ref, it reads the font from that ref too. A sign has changed when its shapes differ or its font draws its glyph differently, and the **changed** status shows only those. Their tiles draw the earlier shapes, and any earlier glyph outline, dashed, and the detail shows the earlier version below the current one, with new and removed shapes marked.

The page keeps its choices in its URL, and updates as soon as a skeleton file changes, whether the page saved it or you edited the JSON beside it. After editing the JSON by hand, run `npm run sort-skeletons` to put the files' entries and shapes back in order.

## Trying skeletons in the app

The accuracy benchmark draws its test signs from the skeletons it tests, so it can't show whether new skeletons match what people draw. To try them by hand, open the app in development with the skeleton file named in the URL, such as http://localhost:5173/wedges/?skeletons=noto-next for `noto-next.json`, or follow **Draw with these skeletons** on the review page. The app then matches against that file instead of `noto.json`. The production build ignores the parameter.
