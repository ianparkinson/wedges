/**
 * Compares two sets of usage counts, before and after an update, and picks
 * out the changes worth a reviewer's attention. See docs/usage-data.md.
 */
import type { OslData } from "../../src/core/types.ts"
import { commonValues } from "./commonValues.ts"
import { orderValues, type UsageCounts } from "./orderValues.ts"
import {
  LANGUAGES,
  type Language,
  type LanguageUsage,
  type Word,
} from "./usageCount.ts"

/**
 * A value's use counts as a large change when it at least doubles or halves,
 * and the value is used at least LARGE_CHANGE_MIN_USES times before or after.
 */
const LARGE_CHANGE_FACTOR = 2

/** Below this many uses, a value's count is too small for its change to matter. */
const LARGE_CHANGE_MIN_USES = 50

/** A word must be written this many times by a value to be reported new or lost. */
const WORD_MIN_USES = 10

/** One language's usage file: the projects counted, and the counts. */
export interface UsageFile {
  projects: readonly string[]
  values: LanguageUsage
}

/** A value and how often it is used. */
export interface ValueCount {
  value: string
  n: number
}

/** A value whose use changed a lot. */
export interface LargeChange {
  value: string
  before: number
  after: number
}

/** A word that a value writes, and how often. */
export interface WordCount {
  value: string
  word: Word
  n: number
}

/** What changed in one language's counts. */
export interface LanguageChanges {
  language: Language
  usesBefore: number
  usesAfter: number
  projectsAdded: string[]
  projectsRemoved: string[]
  /** Values counted only after, most used first. */
  newValues: ValueCount[]
  /** Values counted only before, most used first. */
  lostValues: ValueCount[]
  /** Most changed first, by the factor between before and after. */
  largeChanges: LargeChange[]
  /** Words a value writes at least WORD_MIN_USES times, and didn't write before. */
  newWords: WordCount[]
  /** Words a value wrote at least WORD_MIN_USES times, and no longer writes. */
  lostWords: WordCount[]
}

/**
 * Compares one language's counts before and after: projects, values and
 * words that appeared or went, and values whose use changed a lot.
 */
export function compareLanguage(
  language: Language,
  before: UsageFile,
  after: UsageFile,
): LanguageChanges {
  const old = before.values
  const now = after.values
  return {
    language,
    usesBefore: totalUses(old),
    usesAfter: totalUses(now),
    projectsAdded: missingFrom(before.projects, after.projects),
    projectsRemoved: missingFrom(after.projects, before.projects),
    newValues: valuesMissingFrom(old, now),
    lostValues: valuesMissingFrom(now, old),
    largeChanges: largeChanges(old, now),
    newWords: wordsMissingFrom(old, now),
    lostWords: wordsMissingFrom(now, old),
  }
}

function totalUses(usage: LanguageUsage): number {
  return Object.values(usage).reduce((sum, v) => sum + v.n, 0)
}

/** The items of `to` that aren't in `from`, sorted. */
function missingFrom(from: readonly string[], to: readonly string[]): string[] {
  const known = new Set(from)
  return to.filter((item) => !known.has(item)).sort()
}

/** The values counted in `to` and not in `from`, most used first. */
function valuesMissingFrom(
  from: LanguageUsage,
  to: LanguageUsage,
): ValueCount[] {
  return Object.entries(to)
    .filter(([value]) => !(value in from))
    .map(([value, { n }]) => ({ value, n }))
    .sort((a, b) => b.n - a.n)
}

function largeChanges(before: LanguageUsage, after: LanguageUsage) {
  const factor = (c: LargeChange) =>
    Math.max(c.after, 1) / Math.max(c.before, 1)
  const size = (c: LargeChange) => Math.max(factor(c), 1 / factor(c))

  return Object.entries(after)
    .flatMap(([value, { n }]) => {
      const old = before[value]
      return old ? [{ value, before: old.n, after: n }] : []
    })
    .filter(
      (c) =>
        Math.max(c.before, c.after) >= LARGE_CHANGE_MIN_USES &&
        size(c) >= LARGE_CHANGE_FACTOR,
    )
    .sort((a, b) => size(b) - size(a))
}

/**
 * The words that values write at least WORD_MIN_USES times in `to` and not
 * at all in `from`, most written first.
 */
function wordsMissingFrom(from: LanguageUsage, to: LanguageUsage) {
  return Object.entries(to)
    .flatMap(([value, { words }]) => {
      const known = new Set((from[value]?.words ?? []).map(wordKey))
      return (words ?? [])
        .filter((w) => w.n >= WORD_MIN_USES && !known.has(wordKey(w)))
        .map(({ cf, gw, pos, n }) => ({ value, word: { cf, gw, pos }, n }))
    })
    .sort((a, b) => b.n - a.n)
}

/** A word as Oracc writes it, citation form, guide word and part of speech: du[build]V/t. */
export function wordKey({ cf, gw, pos }: Word): string {
  return `${cf}[${gw}]${pos}`
}

/** What changed in one language's section of a sign's info panel. */
export interface PanelChange {
  chars: string
  language: Language
  /** Values the panel now shows. */
  valuesShown: string[]
  /** Values the panel no longer shows. */
  valuesHidden: string[]
  /** Words the panel now shows, or no longer shows, under a value it shows before and after. */
  words: { value: string; shown: Word[]; hidden: Word[] }[]
}

/**
 * Compares what the sign info panel shows of each sign's usage before and
 * after: the values that cross the panel's threshold, either way, and the
 * words shown under each value.
 */
export function comparePanel(
  osl: OslData,
  before: UsageCounts,
  after: UsageCounts,
): PanelChange[] {
  const old = commonValues(osl, before)
  const now = commonValues(osl, after)
  const chars = [...new Set([...Object.keys(old), ...Object.keys(now)])]

  return chars.flatMap((c) =>
    LANGUAGES.flatMap((language) => {
      const change = panelChange(
        old[c]?.[language] ?? [],
        now[c]?.[language] ?? [],
      )
      return change ? [{ chars: c, language, ...change }] : []
    }),
  )
}

type Shown = readonly { value: string; words: readonly Word[] }[]

function panelChange(before: Shown, after: Shown) {
  const valuesShown = missingFrom(
    before.map((v) => v.value),
    after.map((v) => v.value),
  )
  const valuesHidden = missingFrom(
    after.map((v) => v.value),
    before.map((v) => v.value),
  )
  const words = after.flatMap(({ value, words: now }) => {
    const old = before.find((v) => v.value === value)?.words
    if (!old) return []
    const shown = wordsNotIn(old, now)
    const hidden = wordsNotIn(now, old)
    return shown.length + hidden.length > 0 ? [{ value, shown, hidden }] : []
  })

  const changed = valuesShown.length + valuesHidden.length + words.length > 0
  return changed ? { valuesShown, valuesHidden, words } : undefined
}

function wordsNotIn(from: readonly Word[], to: readonly Word[]): Word[] {
  const known = new Set(from.map(wordKey))
  return to.filter((w) => !known.has(wordKey(w)))
}

/** A sign whose most used value changed, which its suggestion chip shows first. */
export interface FirstValueChange {
  chars: string
  before: string
  after: string
}

/** Lists the signs and sequences whose most used value changed. */
export function compareFirstValues(
  osl: OslData,
  before: UsageCounts,
  after: UsageCounts,
): FirstValueChange[] {
  const old = firstValues(orderValues(osl, before))
  const now = firstValues(orderValues(osl, after))
  return [...now].flatMap(([chars, first]) => {
    const was = old.get(chars)
    return was !== undefined && was !== first
      ? [{ chars, before: was, after: first }]
      : []
  })
}

function firstValues(osl: OslData): Map<string, string> {
  const items = [
    ...osl.signs.map((s) => ({ chars: s.char, values: s.valuesByUse })),
    ...osl.sequences.map((s) => ({ chars: s.chars, values: s.valuesByUse })),
  ]
  return new Map(
    items.flatMap(({ chars, values }) =>
      values?.[0] !== undefined ? [[chars, values[0]]] : [],
    ),
  )
}
