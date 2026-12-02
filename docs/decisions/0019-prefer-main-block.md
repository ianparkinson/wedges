# 0019: Prefer main-block signs over filtering groups

- **Date:** 2 December 2026
- **Status:** accepted

## Context

The new Noto skeletons add 196 Early Dynastic signs to the 111 numbers and 5 punctuation marks, alongside 921 main-block signs. We considered a setting that leaves these groups out of stroke matching.

Drawing each main-block sign 40 times with the accuracy benchmark's noise, and ranking each drawing against every skeleton and then against main-block skeletons only, found the following:

- The other groups pushed the right sign out of the top three in 5 of 36,840 drawings.
- They took first place from it in 112 drawings, 0.3% of them. Most of these were near-identical pairs, such as 7(DIŠ) and IMIN, 1(BAN₂) and MAŠ, P₃ and GAM, and the two encodings of |AŠ&AŠ&AŠ|.
- A sign from another group appeared among the three candidates in 22% of drawings, up from 10% with numbers and punctuation alone.

## Decision

- **No setting to filter sign groups for now.** Leaving a group out would barely change whether the right main-block sign can be picked, and it would hide numbers, which people type.
- **Main-block signs win near ties.** Ranking for the candidate list adds an offset of 0.03 to the score of any sign outside the main block, as described in [matching.md](../matching.md#preferring-the-main-cuneiform-block).

## Consequences

A number or Early Dynastic sign that looks like a main-block sign now usually comes second to it, though still among the candidates. A filter in a Settings sheet is still possible later if people ask for one.
