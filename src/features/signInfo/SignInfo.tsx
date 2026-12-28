import { Fragment } from "react"

import { blockNames, cuneiformBlock } from "@/core/cuneiform"
import {
  charsOf,
  codePoint,
  modifierName,
  oslUrl,
  type Sign,
  type SignDatabase,
  type SignListEntry,
} from "@/core/signs"
import type { CompoundOperator, SignUsage, UsageLanguage } from "@/core/types"
import { describeWord } from "@/core/usage"
import { defaultTypeface, type Typeface } from "@/features/typeface/typefaces"
import { Button } from "@/ui/Button/Button"
import { Link } from "@/ui/Link/Link"

import styles from "./SignInfo.module.css"

/** Props for {@link SignInfo}. */
export interface SignInfoProps {
  /** The sign or sequence to show. */
  about: SignListEntry
  /** Names the signs a sequence is made of. */
  signDatabase: SignDatabase
  /** The typeface the signs are shown in. Defaults to the default typeface. */
  typeface?: Typeface
  /** Inserts the characters at the cursor; leave it out when they are already there. */
  onInsert?: () => void
}

/**
 * What the Oracc Sign List says about a sign or a sequence: its characters,
 * values and code points, its common values in Sumerian and Akkadian with
 * the words they write, the parts of a compound, how a sign and its
 * variants are related, and a link to its page there. Insert, when
 * offered, inserts its characters at the cursor, a sequence's as one sign each.
 * Signs the typeface lacks are drawn in the fallback font, greyed, and the
 * Unicode fact or the list of signs notes that the typeface lacks them.
 */
export function SignInfo({
  about,
  signDatabase,
  typeface = defaultTypeface,
  onInsert,
}: SignInfoProps) {
  const chars = charsOf(about)
  const usage = signDatabase.usage(chars)
  const { values, formOf } = about
  const signs = signsOf(about)

  return (
    <div className={styles.panel}>
      <p className={styles.glyphs} aria-hidden="true">
        {[...chars].map((char, i) =>
          signDatabase.isInFont(char) ? (
            <span key={i} className={styles.glyph}>
              {char}
            </span>
          ) : (
            <span key={i} className={styles.missingGlyph} data-fallback>
              {char}
            </span>
          ),
        )}
      </p>
      {onInsert && (
        <Button onPress={onInsert} isProminent>
          Insert
        </Button>
      )}
      <dl className={styles.facts}>
        {values.length > 0 && (
          <>
            <dt>Values</dt>
            <dd>{values.join(", ")}</dd>
          </>
        )}
        {formOf && (
          <>
            <dt>A form of</dt>
            <dd>{formOf}</dd>
          </>
        )}
        {signs && (
          <SignList
            chars={signs}
            signDatabase={signDatabase}
            typeface={typeface}
          />
        )}
        {about.kind === "sign" && (
          <SignFacts
            sign={about}
            signDatabase={signDatabase}
            typeface={typeface}
          />
        )}
        {usage && <UsageFacts usage={usage} />}
      </dl>
      <p className={styles.link}>
        <Link href={oslUrl(about)}>{about.name} in the Oracc Sign List</Link>
      </p>
    </div>
  )
}

/**
 * The signs that a sign list entry is written with, in a row: a sequence's,
 * or the parts of a compound written side by side, such as |SAL.TUG₂|. Other
 * signs have none.
 */
function signsOf(about: SignListEntry): readonly string[] | undefined {
  switch (about.kind) {
    case "sequence":
      return [...about.chars]
    case "sign":
      return about.compound && isSideBySide(about.compound.operator)
        ? about.compound.parts
        : undefined
  }
}

/**
 * Signs written in a row, one per line, by name and code point, noting
 * those the typeface lacks.
 */
function SignList({
  chars,
  signDatabase,
  typeface,
}: {
  chars: readonly string[]
  signDatabase: SignDatabase
  typeface: Typeface
}) {
  return (
    <>
      <dt>Signs</dt>
      <dd>
        <ul className={styles.signs}>
          {chars.map((char, i) => (
            <li key={i}>
              <SmallGlyph char={char} signDatabase={signDatabase} />{" "}
              {signDatabase.sign(char)?.name} {codePoint(char)}
              {!signDatabase.isInFont(char) && (
                <span className={styles.note}>
                  Not available in {typeface.name}
                </span>
              )}
            </li>
          ))}
        </ul>
      </dd>
    </>
  )
}

/**
 * The facts about a sign alone: the parts of a compound whose parts aren't
 * written side by side, the sign a variant is a variant of, the sign's own
 * variants, its code point and Unicode block, and whether the typeface
 * lacks it.
 */
function SignFacts({
  sign,
  signDatabase,
  typeface,
}: {
  sign: Sign
  signDatabase: SignDatabase
  typeface: Typeface
}) {
  const { compound, variant } = sign
  const variants = signDatabase.variants(sign.char)
  const block = cuneiformBlock(sign.char)
  const nameOf = (char: string) => (
    <>
      <SmallGlyph char={char} signDatabase={signDatabase} />{" "}
      {signDatabase.sign(char)?.name}
    </>
  )

  return (
    <>
      {compound && !isSideBySide(compound.operator) && (
        <>
          <dt>Parts</dt>
          <dd>
            {compound.parts.map((part, i) => (
              <Fragment key={i}>
                {i > 0 && ` ${compound.operator} `}
                {nameOf(part)}
              </Fragment>
            ))}
          </dd>
        </>
      )}
      {variant && (
        <>
          <dt>Variant of</dt>
          <dd>
            {nameOf(variant.of)}, {modifierName(variant.modifier)}
          </dd>
        </>
      )}
      {variants.length > 0 && (
        <>
          <dt>Variants</dt>
          <dd>
            <ul className={styles.signs}>
              {variants.map((v) => (
                <li key={v.char}>
                  {nameOf(v.char)}
                  {v.variant && `, ${modifierName(v.variant.modifier)}`}
                </li>
              ))}
            </ul>
          </dd>
        </>
      )}
      <dt>Unicode</dt>
      <dd>
        {`${codePoint(sign.char)} ${sign.unicodeName ?? ""}`}
        {block && (
          <span className={styles.note}>{`${blockNames[block]} block`}</span>
        )}
        {!signDatabase.isInFont(sign.char) && (
          <span className={styles.note}>Not available in {typeface.name}</span>
        )}
      </dd>
    </>
  )
}

/** A sign in a list of facts, greyed if the typeface lacks it. */
function SmallGlyph({
  char,
  signDatabase,
}: {
  char: string
  signDatabase: SignDatabase
}) {
  return (
    <span
      className={signDatabase.isInFont(char) ? styles.sign : styles.missingSign}
      aria-hidden="true"
    >
      {char}
    </span>
  )
}

/** Whether a compound's parts are written side by side, as in a diri compound. */
function isSideBySide(operator: CompoundOperator): boolean {
  return operator === "." || operator === "+"
}

/** The languages with usage data, in the order the panel shows them. */
const LANGUAGES: readonly { code: UsageLanguage; name: string }[] = [
  { code: "sux", name: "Sumerian" },
  { code: "akk", name: "Akkadian" },
]

/**
 * A sign's common values in each language, most used first, each with the
 * main words it writes. See docs/usage-data.md.
 */
function UsageFacts({ usage }: { usage: SignUsage }) {
  return LANGUAGES.map(({ code, name }) => {
    const common = usage[code]
    if (!common) return null
    return (
      <Fragment key={code}>
        <dt>{name}</dt>
        <dd>
          <ul className={styles.usage}>
            {common.map(({ value, words }) => (
              <li key={value}>
                {value}
                {words.length > 0 && (
                  <span className={styles.words}>
                    {" "}
                    {words.map((w) => describeWord(w, value)).join(", ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </dd>
      </Fragment>
    )
  })
}
