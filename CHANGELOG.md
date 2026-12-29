# Changelog

Major changes to Wedges, newest first.

## December 29, 2026

Added support for the CuneiformComposite font by Steve Tinney and Michael Everson, covering all the cuneiform of Unicode 5.0. Switch between Noto Sans Cuneiform and CuneiformComposite using a button in the header. When CuneiformComposite is selected, drawings are matched only against the signs present in that font.

As with Noto Sans Cuneiform, U+122B9 CUNEIFORM SIGN SHAR2 is rendered as a circle and so can't be drawn. Signs with curves can be drawn by leaving out the curved part.

## December 2, 2026

Full support for the Noto Sans Cuneiform font. That covers all of Unicode's Cuneiform, Cuneiform Numbers and Punctuation, and Early Dynastic Cuneiform blocks.

The only sign that can't be drawn is U+122B9 CUNEIFORM SIGN SHAR2, which Noto draws as a circle. To draw another sign with curves, leave out the curved part.

## November 18, 2026

A sign's info shows its common values in Sumerian and Akkadian, counted from Oracc's glossaries.

## November 11, 2026

First release. Draw signs and pick from the top three candidates, build up a sequence and copy it, and look up signs by name or value, with their entry in the Oracc Sign List. Combine signs into compounds, split them, and swap signs for their variants.
