# 0018: Compound skeletons record their parts

- **Date:** 29 November 2026
- **Status:** accepted

## Context

Until now each skeleton was a flat list of shapes, deliberately: a change to one sign's skeleton should never reach another sign's without review. More than 700 Noto glyphs left to describe are compounds, and measuring them against their parts' glyphs found the following:

- Of 1,602 uses of a part in a compound, 42% are exact copies of the part's glyph, moved and scaled; 19% have some strokes moved or left out; and 39% are redrawn, usually smaller with heavier strokes.
- 494 of the 589 × compounds share one of 50 outer drawings, such as URU with its middle strokes left out, each drawn identically in every sign of its family. Inner parts, once redrawn, are rarely drawn the same way twice.

So a reference to another sign's skeleton would be right for under half of part uses, and an edit to that sign would land on strokes that many compounds have moved or dropped. But a family's shared outer drawing is identical wherever it appears, and tools such as the editor work better when they know which shapes came from which part.

## Decision

- **A file can list templates**, named lists of shapes that several entries draw in the same place, unchanged.
- **An entry's `parts` either use a template or group the entry's own shapes.** A template use, `{ "use": "URU frame" }`, has no placement and no overrides: an entry that differs in any way holds its own copy in a group instead. A group can record which sign or template its shapes were copied from (`from`), but its shapes are what count. It doesn't record how they were moved or scaled, which would fall out of step with the shapes as soon as they were edited; a tool that needs it can fit the group's shapes to its source's.
- **Entries don't refer to other signs' skeletons**, only to templates, so a change to a sign never changes another sign.
- **Templates are resolved when a file is loaded.** The matcher and the review tools see each entry's shapes as before.
- **Nothing propagates on its own into groups.** A tool may offer to copy a part again after its source changes, for review like any other edit.

The format is described in [skeleton-format.md](../skeleton-format.md#parts-and-templates).

## Consequences

A change to a template changes every entry that uses it, which is the point: it's only for drawings that are the same in all of them. The review page should show which entries use a template, so that a change to one can be checked in all of them.

Saving an entry from the review page keeps a template use only while every one of the template's shapes is still there, unchanged, and keeps each group's remaining shapes. Shapes that belong to neither become the entry's own.

## Revisit when

Many template uses need a small change, such as one stroke moved: consider overrides, or placement of a template, after all.
