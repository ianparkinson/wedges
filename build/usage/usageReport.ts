/**
 * Writes a report in Markdown of what changed in the usage counts, for the
 * pull request that updates them. See docs/usage-data.md.
 */
import type { OslData } from "../../src/core/types.ts"
import {
  compareFirstValues,
  compareLanguage,
  comparePanel,
  wordKey,
  type LanguageChanges,
  type PanelChange,
  type UsageFile,
} from "./compareUsage.ts"
import type { UsageCounts } from "./orderValues.ts"
import { LANGUAGES, type Language } from "./usageCount.ts"

/** The most rows in one table; the rest are counted below it. */
const MAX_ROWS = 30

const LANGUAGE_NAMES: Record<Language, string> = {
  sux: "Sumerian",
  akk: "Akkadian",
}

/** Each language's usage file, where there is one. */
export type UsageFiles = Partial<Record<Language, UsageFile>>

/**
 * Reports what changed between two sets of usage files: the totals, what the
 * app shows differently, and the values and words that appeared, went or
 * changed a lot.
 */
export function usageReport(
  osl: OslData,
  before: UsageFiles,
  after: UsageFiles,
): string {
  const empty: UsageFile = { projects: [], values: {} }
  const changes = LANGUAGES.map((language) =>
    compareLanguage(
      language,
      before[language] ?? empty,
      after[language] ?? empty,
    ),
  )
  const names = new Names(osl)
  const panel = comparePanel(osl, countsOf(before), countsOf(after))
  return [
    "## What changed",
    totals(changes),
    panelValues(panel, names),
    panelWords(panel, names),
    firstValues(osl, names, countsOf(before), countsOf(after)),
    largeChanges(changes, names),
    newValues(changes, names),
    lostValues(changes, names),
    newWords(changes),
    lostWords(changes),
  ].join("\n\n")
}

function countsOf(files: UsageFiles): UsageCounts {
  return Object.fromEntries(
    Object.entries(files).map(([language, file]) => [language, file.values]),
  )
}

/** Names signs, by their characters and by their values. */
class Names {
  private readonly byChars = new Map<string, string>()
  private readonly byValue = new Map<string, string>()

  constructor(osl: OslData) {
    const items = [
      ...osl.signs.map((s) => ({ ...s, chars: s.char })),
      ...osl.sequences,
    ]
    for (const item of items) {
      const label = `${item.chars} ${item.name}`
      this.byChars.set(item.chars, label)

      // A form shares values with its sign, which names them better.
      for (const value of item.values) {
        if (!item.formOf || !this.byValue.has(value)) {
          this.byValue.set(value, label)
        }
      }
    }
  }

  /** The sign or sequence, such as 𒆕 KAK. */
  ofChars(chars: string): string {
    return this.byChars.get(chars) ?? chars
  }

  /** The sign that OSL gives the value to. */
  ofValue(value: string): string {
    return this.byValue.get(value) ?? "not in OSL"
  }
}

function totals(changes: LanguageChanges[]): string {
  const rows = changes.map((c) => [
    LANGUAGE_NAMES[c.language],
    `${number(c.usesBefore)} → ${number(c.usesAfter)} (${change(c.usesBefore, c.usesAfter)})`,
    [
      ...c.projectsAdded.map((p) => `+${p}`),
      ...c.projectsRemoved.map((p) => `−${p}`),
    ].join(" ") || "none",
  ])
  return table(["Language", "Uses", "Projects added or removed"], rows)
}

function panelValues(changes: PanelChange[], names: Names): string {
  const rows = changes
    .filter((c) => c.valuesShown.length + c.valuesHidden.length > 0)
    .map((c) => [
      names.ofChars(c.chars),
      LANGUAGE_NAMES[c.language],
      c.valuesShown.join(", "),
      c.valuesHidden.join(", "),
    ])
  return section(
    "Values in the sign info panel",
    "Values that now cross, or no longer cross, the threshold for showing in a sign's panel: 1% of the sign's uses in the language, and 10 uses.",
    ["Sign", "Language", "Now shown", "No longer shown"],
    rows,
  )
}

function panelWords(changes: PanelChange[], names: Names): string {
  const rows = changes.flatMap((c) =>
    c.words.map(({ value, shown, hidden }) => [
      names.ofChars(c.chars),
      LANGUAGE_NAMES[c.language],
      value,
      shown.map(wordKey).join(", "),
      hidden.map(wordKey).join(", "),
    ]),
  )
  return section(
    "Words in the sign info panel",
    "Words that now show, or no longer show, under a value that shows both before and after. A word shows when it is among the value's three most written and makes up 5% of its uses.",
    ["Sign", "Language", "Value", "Now shown", "No longer shown"],
    rows,
  )
}

function firstValues(
  osl: OslData,
  names: Names,
  before: UsageCounts,
  after: UsageCounts,
): string {
  const rows = compareFirstValues(osl, before, after).map((c) => [
    names.ofChars(c.chars),
    c.before,
    c.after,
  ])
  return section(
    "Most used value",
    "Signs whose suggestion chip now lists a different value first.",
    ["Sign", "Before", "After"],
    rows,
  )
}

function largeChanges(changes: LanguageChanges[], names: Names): string {
  const rows = changes.flatMap((c) =>
    c.largeChanges.map((v) => [
      v.value,
      names.ofValue(v.value),
      LANGUAGE_NAMES[c.language],
      number(v.before),
      number(v.after),
    ]),
  )
  return section(
    "Large changes in use",
    "Values whose use at least doubled or halved, among those used at least 50 times before or after. Most changed first.",
    ["Value", "Sign", "Language", "Before", "After"],
    rows,
  )
}

function newValues(changes: LanguageChanges[], names: Names): string {
  return section(
    "New values",
    "Values counted now that weren't before. Most used first.",
    ["Value", "Sign", "Language", "Uses"],
    valueRows(changes, "newValues", names),
  )
}

function lostValues(changes: LanguageChanges[], names: Names): string {
  return section(
    "Values no longer counted",
    "Values counted before that aren't now. Most used first.",
    ["Value", "Sign", "Language", "Uses"],
    valueRows(changes, "lostValues", names),
  )
}

function valueRows(
  changes: LanguageChanges[],
  key: "newValues" | "lostValues",
  names: Names,
): string[][] {
  return changes
    .flatMap((c) => c[key].map((v) => ({ ...v, language: c.language })))
    .sort((a, b) => b.n - a.n)
    .map((v) => [
      v.value,
      names.ofValue(v.value),
      LANGUAGE_NAMES[v.language],
      number(v.n),
    ])
}

function newWords(changes: LanguageChanges[]): string {
  return section(
    "New words",
    "Words that a value writes at least 10 times now, and didn't write before. Most written first.",
    ["Value", "Word", "Language", "Uses"],
    wordRows(changes, "newWords"),
  )
}

function lostWords(changes: LanguageChanges[]): string {
  return section(
    "Words no longer written",
    "Words that a value wrote at least 10 times before, and doesn't write now. Most written first.",
    ["Value", "Word", "Language", "Uses"],
    wordRows(changes, "lostWords"),
  )
}

function wordRows(
  changes: LanguageChanges[],
  key: "newWords" | "lostWords",
): string[][] {
  return changes
    .flatMap((c) => c[key].map((w) => ({ ...w, language: c.language })))
    .sort((a, b) => b.n - a.n)
    .map((w) => [
      w.value,
      wordKey(w.word),
      LANGUAGE_NAMES[w.language],
      number(w.n),
    ])
}

/** A heading, a sentence saying what it lists, and a table, or "None.". */
function section(
  heading: string,
  description: string,
  header: string[],
  rows: string[][],
): string {
  const body = rows.length > 0 ? table(header, rows) : "None."
  return `### ${heading}\n\n${description}\n\n${body}`
}

/** Columns of numbers, which are aligned right. */
const NUMBER_COLUMNS = new Set(["Uses", "Before", "After"])

/** A Markdown table of the first MAX_ROWS rows, noting how many are left out. */
function table(header: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`
  const lines = [
    line(header),
    line(header.map((h) => (NUMBER_COLUMNS.has(h) ? "--:" : "---"))),
    ...rows.slice(0, MAX_ROWS).map((cells) => line(cells.map(escape))),
  ]
  if (rows.length > MAX_ROWS) {
    lines.push("", `And ${number(rows.length - MAX_ROWS)} more.`)
  }
  return lines.join("\n")
}

/** Escapes what Markdown would read as table syntax or formatting. */
function escape(cell: string): string {
  return cell.replace(/[|*_`\\]/g, (c) => `\\${c}`)
}

function number(n: number): string {
  return n.toLocaleString("en-US")
}

/** The change from `before` to `after`, such as +209, +0.0%. */
function change(before: number, after: number): string {
  const sign = after > before ? "+" : after < before ? "−" : "±"
  const difference = `${sign}${number(Math.abs(after - before))}`
  if (before === 0) return difference
  const percent = (Math.abs(after - before) / before) * 100
  return `${difference}, ${sign}${percent.toFixed(1)}%`
}
