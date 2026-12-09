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
import type { SignUsage, UsageLanguage } from "@/core/types"
import { describeWord } from "@/core/usage"
import { Button } from "@/ui/Button/Button"
import { Link } from "@/ui/Link/Link"

import styles from "./SignInfo.module.css"

/** Props for {@link SignInfo}. */
export interface SignInfoProps {
  /** The sign or sequence to show. */
  about: SignListEntry
  /** Names the signs a sequence is made of. */
  signDatabase: SignDatabase
  /** Adds the characters to the text; leave it out when they are already there. */
  onAppend?: () => void
}

/**
 * What the Oracc Sign List says about a sign or a sequence: its characters,
 * values and code points, its common values in Sumerian and Akkadian with
 * the words they write, the parts of a compound, how a sign and its
 * variants are related, and a link to its page there. Append, when
 * offered, adds its characters to the text, a sequence's as one sign each.
 */
export function SignInfo({ about, signDatabase, onAppend }: SignInfoProps) {
  const chars = charsOf(about)
  const usage = signDatabase.usage(chars)
  const { values, formOf } = about

  return (
    <div className={styles.panel}>
      <p className={styles.glyphs} aria-hidden="true">
        {chars}
      </p>
      {onAppend && (
        <Button onPress={onAppend} isProminent>
          {about.kind === "sign" ? "Append" : "Append all"}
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
        {about.kind === "sign" ? (
          <SignFacts sign={about} signDatabase={signDatabase} />
        ) : (
          <>
            <dt>Signs</dt>
            <dd>
              <ul className={styles.signs}>
                {[...chars].map((char, i) => (
                  <li key={i}>
                    <span className={styles.sign} aria-hidden="true">
                      {char}
                    </span>{" "}
                    {signDatabase.sign(char)?.name} {codePoint(char)}
                  </li>
                ))}
              </ul>
            </dd>
          </>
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
 * The facts about a sign alone: the parts of a compound, the sign a variant
 * is a variant of, the sign's own variants, its code point and Unicode
 * block.
 */
function SignFacts({
  sign,
  signDatabase,
}: {
  sign: Sign
  signDatabase: SignDatabase
}) {
  const { compound, variant } = sign
  const variants = signDatabase.variants(sign.char)
  const block = cuneiformBlock(sign.char)
  const nameOf = (char: string) => (
    <>
      <span className={styles.sign}>{char}</span>{" "}
      {signDatabase.sign(char)?.name}
    </>
  )

  return (
    <>
      {compound && (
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
          <span className={styles.block}>{`${blockNames[block]} block`}</span>
        )}
      </dd>
    </>
  )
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
