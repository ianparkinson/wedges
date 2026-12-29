import { useMemo, useRef, useState } from "react"

import { buildIndex, search } from "@/core/lookup"
import type { SignDatabase, SignListEntry } from "@/core/signs"
import { SignInfo } from "@/features/signInfo/SignInfo"
import type { Typeface } from "@/features/typeface/typefaces"
import { Button } from "@/ui/Button/Button"
import { SearchField } from "@/ui/SearchField/SearchField"
import { Sheet } from "@/ui/Sheet/Sheet"

import styles from "./LookupSheet.module.css"
import { ResultList } from "./ResultList"

/** Props for {@link LookupSheet}. */
export interface LookupSheetProps {
  /** The sign signDatabase, or undefined until it has loaded. */
  signDatabase: SignDatabase | undefined
  /** The typeface the signs are shown in. Defaults to the default typeface. */
  typeface?: Typeface
  isOpen: boolean
  onClose: () => void
  /** Inserts characters at the cursor. The sheet closes after. */
  onInsert: (chars: string) => void
}

/**
 * Look up: search signs and sequences by name, value, code point or the
 * characters themselves. Tapping a result inserts it, and its ⓘ opens its
 * Sign List entry, which can insert it too. The arrow keys move between the
 * search field and the results. Inserting clears the query. Closing
 * without inserting keeps it, so the sheet opens again on the same results.
 */
export function LookupSheet({
  signDatabase,
  typeface,
  isOpen,
  onClose,
  onInsert,
}: LookupSheetProps) {
  const [query, setQuery] = useState("")
  const [opened, setOpened] = useState<SignListEntry>()
  const resultsRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const index = useMemo(
    () => signDatabase && buildIndex(signDatabase),
    [signDatabase],
  )
  const results = useMemo(
    () => (index ? search(index, query) : []),
    [index, query],
  )

  const close = () => {
    setOpened(undefined)
    onClose()
  }

  const insert = (chars: string) => {
    onInsert(chars)
    setQuery("")
    close()
  }

  return (
    <Sheet isOpen={isOpen} onClose={close} title={opened?.name ?? "Look up"}>
      {opened && signDatabase ? (
        <div className={styles.view}>
          <div>
            <Button onPress={() => setOpened(undefined)}>
              Back to results
            </Button>
          </div>
          <SignInfo
            about={opened}
            signDatabase={signDatabase}
            typeface={typeface}
            onInsert={() => insert(signDatabase.charsToWrite(opened))}
          />
        </div>
      ) : (
        <div className={styles.view}>
          <SearchField
            label="Name, value, code point or sign"
            value={query}
            onChange={setQuery}
            autoFocus
            onArrowDown={() => resultsRef.current?.focus()}
            ref={searchRef}
          />
          {!signDatabase ? (
            <p className={styles.hint}>Loading signs…</p>
          ) : results.length > 0 ? (
            <ResultList
              ref={resultsRef}
              onArrowUpFromFirst={() => searchRef.current?.focus()}
              results={results}
              signDatabase={signDatabase}
              onInsert={({ found }) => insert(signDatabase.charsToWrite(found))}
              onInfo={({ found }) => setOpened(found)}
            />
          ) : (
            <p className={styles.hint}>
              {query.trim()
                ? "Nothing found."
                : "Type a name or value, such as ša or sza for ŠA, or paste signs."}
            </p>
          )}
        </div>
      )}
    </Sheet>
  )
}
