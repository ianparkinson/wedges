/**
 * The sign database: the skeletons joined with the Oracc Sign List data, by
 * character. It is the one place features ask about signs.
 */
import { groupBy } from "@/lib/collections"
import { maxOf } from "@/lib/numbers"

import type { PreparedSample } from "./matcher/match"
import { parseShape, prepareSkeleton } from "./skeleton"
import { entryShapes } from "./skeletonParts"
import {
  COMPOUND_OPERATORS,
  VARIANT_MODIFIERS,
  type CompoundOperator,
  type OslData,
  type OslSequence,
  type OslSign,
  type SignUsage,
  type SkeletonFile,
  type VariantModifier,
} from "./types"

/** A sign, with the sample to match drawings against, if it has a skeleton. */
export interface Sign extends OslSign {
  readonly kind: "sign"
  readonly unicodeName?: string
  readonly valuesByUse: readonly string[]
  /**
   * The ways to write it, each one or more characters: its own characters
   * first, then any {@link OslSign.alternatives}.
   */
  readonly encodings: readonly string[]
  readonly sample?: PreparedSample
}

/** A sign with a skeleton, which drawings can be matched against. */
export type DrawableSign = Sign & { readonly sample: PreparedSample }

/** A sequence of signs with readings of its own, such as |PA.TE.SI|, read ensi₂. */
export interface Sequence extends OslSequence {
  readonly kind: "sequence"
  readonly valuesByUse: readonly string[]
  /**
   * The ways to write it, each one or more characters: its own characters
   * first, then any {@link OslSign.alternatives}.
   */
  readonly encodings: readonly string[]
}

/**
 * Something with an entry of its own in the Oracc Sign List: one sign, or a
 * sequence of signs with readings of its own. Both have a name, values and
 * an OSL page.
 */
export type SignListEntry = Sign | Sequence

/** Whether a compound's parts are written side by side, as in a diri compound such as |SAL.TUG₂|. */
export function isSideBySide(operator: CompoundOperator): boolean {
  return operator === "." || operator === "+"
}

/** The characters of a sign or sequence: one for a sign, several for a sequence. */
export function charsOf(listed: SignListEntry): string {
  switch (listed.kind) {
    case "sign":
      return listed.char
    case "sequence":
      return listed.chars
  }
}

const OSL_PAGE = "https://oracc.museum.upenn.edu/osl/"

/** The page of a sign or sequence in the Oracc Sign List. */
export function oslUrl(listed: SignListEntry): string {
  return OSL_PAGE + listed.oslId
}

/** A variant modifier's name: g is gunû, the sign with extra strokes. */
export function modifierName(modifier: VariantModifier): string {
  return VARIANT_MODIFIERS[modifier]
}

/** What a {@link SignDatabase} joins with the Oracc data. All are optional. */
export interface SignDatabaseSources {
  /** The skeletons that drawings are matched against. */
  readonly skeletons?: SkeletonFile
  /**
   * Each sign's and sequence's common values by language, by its characters.
   */
  readonly usage?: Readonly<Record<string, SignUsage>>
  /** Each character's Unicode name. */
  readonly unicodeNames?: Readonly<Record<string, string>>
  /**
   * The font that signs are shown in: its name, and the characters it draws.
   * Without it, every character counts as drawn.
   */
  readonly font?: { readonly name: string; readonly chars: Iterable<string> }
}

/** Every sign and sequence, found by character, with the samples drawings are ranked against. */
export class SignDatabase {
  /** Every sign, in code point order. */
  readonly signs: readonly Sign[]
  /** The signs that have skeletons, in skeleton file order. */
  readonly drawable: readonly DrawableSign[]
  /** Every sequence the Oracc data lists. */
  readonly sequences: readonly Sequence[]
  /** How many characters the longest encoding of a sign or sequence has. */
  readonly longestEncoding: number
  /** How many parts the compound with the most parts has. */
  readonly mostCompoundParts: number
  readonly fontName: string | undefined
  private readonly byChar: ReadonlyMap<string, Sign>
  private readonly sequenceByChars: ReadonlyMap<string, Sequence>
  private readonly byEncoding: ReadonlyMap<string, readonly SignListEntry[]>
  private readonly variantsByBase: ReadonlyMap<string, readonly Sign[]>
  private readonly compoundsByParts: ReadonlyMap<string, readonly Sign[]>
  private readonly fontChars: ReadonlySet<string> | undefined
  private readonly valueUses: Readonly<Record<string, number>>
  private readonly usageByChars: Readonly<Record<string, SignUsage>>

  /**
   * Joins the Oracc data with the sources given. Skeletons for characters the
   * Oracc data doesn't list, and entries with no shapes, are left out; the
   * data tests check that every skeleton's characters are listed.
   */
  constructor(
    osl: OslData,
    {
      skeletons,
      usage = {},
      unicodeNames = {},
      font,
    }: SignDatabaseSources = {},
  ) {
    const samples = new Map<string, PreparedSample>()
    if (skeletons) {
      const shapesOf = entryShapes(skeletons)
      for (const entry of skeletons.skeletons) {
        const shapes = shapesOf(entry)
        if (shapes) {
          const sample = prepareSkeleton(
            shapes.map(parseShape),
            skeletons.winkelhakenAngle,
          )
          samples.set(entry.text, sample)
        }
      }
    }

    this.signs = osl.signs.map((sign) => ({
      ...sign,
      kind: "sign",
      ...(unicodeNames[sign.char] && { unicodeName: unicodeNames[sign.char] }),
      valuesByUse: sign.valuesByUse ?? sign.values,
      encodings: [sign.char, ...(sign.alternatives ?? [])],
      ...(samples.has(sign.char) && { sample: samples.get(sign.char) }),
    }))
    this.fontName = font?.name
    this.fontChars = font && new Set(font.chars)
    this.byChar = new Map(this.signs.map((s) => [s.char, s]))
    this.drawable = [...samples.keys()]
      .map((char) => this.byChar.get(char))
      .filter((sign): sign is DrawableSign => sign?.sample !== undefined)
    this.variantsByBase = groupBy(this.signs, (s) => s.variant?.of)
    const compounds = groupBy(this.signs, (s) => s.compound?.parts.join(""))
    for (const group of compounds.values()) group.sort(byOperator)
    this.compoundsByParts = compounds
    this.mostCompoundParts = Math.max(
      0,
      maxOf(this.signs.map((s) => s.compound?.parts.length ?? 0)),
    )

    this.sequences = osl.sequences.map((sequence) => ({
      ...sequence,
      kind: "sequence",
      valuesByUse: sequence.valuesByUse ?? sequence.values,
      encodings: [sequence.chars, ...(sequence.alternatives ?? [])],
    }))
    this.sequenceByChars = new Map(this.sequences.map((s) => [s.chars, s]))
    this.valueUses = osl.valueUses ?? {}
    this.usageByChars = usage
    const listed = [...this.sequences, ...this.signs]
    const encodings = listed.flatMap((entry) =>
      entry.encodings.map((chars) => ({ entry, chars })),
    )
    this.byEncoding = new Map(
      [...groupBy(encodings, (e) => e.chars)].map(([chars, group]) => [
        chars,
        group.map((e) => e.entry),
      ]),
    )
    // Spreading splits a string into whole characters, each two UTF-16 units.
    this.longestEncoding = Math.max(
      0,
      maxOf(encodings.map((e) => [...e.chars].length)),
    )
  }

  /**
   * How many times a value is used in Sumerian and Akkadian together, as
   * counted from Oracc's glossaries; 0 when they don't count it.
   */
  uses(value: string): number {
    return this.valueUses[value] ?? 0
  }

  /**
   * A sign's or sequence's common values in Sumerian and Akkadian, by its
   * characters, if the glossaries count any. See docs/usage-data.md.
   */
  usage(chars: string): SignUsage | undefined {
    return this.usageByChars[chars]
  }

  /** The sign for a character, if it is in the Oracc data. */
  sign(char: string): Sign | undefined {
    return this.byChar.get(char)
  }

  /** The variants of a sign, such as LAGAR@g for LAGAR, in code point order. */
  variants(char: string): readonly Sign[] {
    return this.variantsByBase.get(char) ?? []
  }

  /**
   * The compounds made of these parts, in this order, such as |GA₂×AN| for
   * GA₂ then AN. Parts can combine in more than one way, as MUŠ and MUŠ do
   * in |MUŠ&MUŠ| and |MUŠ%MUŠ|; × comes first, then &, %, . and +.
   */
  compounds(parts: string): readonly Sign[] {
    return this.compoundsByParts.get(parts) ?? []
  }

  /** Whether the font draws this character. */
  isInFont(char: string): boolean {
    return this.fontChars?.has(char) ?? true
  }

  /**
   * The characters to write a sign or sequence with: its first encoding that
   * the font draws in full, or its own characters if there is none. So NIN,
   * |SAL.TUG₂|, is written SAL TUG₂ in a font without NIN, and so is NIN
   * within a sequence.
   */
  charsToWrite(listed: SignListEntry): string {
    const drawn = listed.encodings.find((chars) =>
      [...chars].every((char) => this.isInFont(char)),
    )
    return drawn ?? charsOf(listed)
  }

  /**
   * The signs and sequences that these characters write, by any of their
   * encodings, sequences first: SAL TUG₂ writes NIN, and PA TE SI writes the
   * sequence PA.TE.SI.
   */
  written(chars: string): readonly SignListEntry[] {
    return this.byEncoding.get(chars) ?? []
  }

  /** The sequence with these characters, if the Oracc data lists one. */
  sequence(chars: string): Sequence | undefined {
    return this.sequenceByChars.get(chars)
  }
}

/** How the database orders the compounds made of the same parts. */
function byOperator(a: Sign, b: Sign): number {
  const rank = (sign: Sign) =>
    COMPOUND_OPERATORS.indexOf(sign.compound?.operator ?? "×")
  return rank(a) - rank(b)
}
