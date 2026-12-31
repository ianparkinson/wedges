import { useState } from "react"

import styles from "./AboutSheet.module.css"
import type { NewsEntry } from "./news"

/** How long an entry is marked New, in days. */
const NEW_FOR_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

// Dates are days, parsed as midnight UTC, so they're shown in UTC too.
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
})

/** Props for {@link WhatsNew}. */
export interface WhatsNewProps {
  /** The entries, newest first. */
  entries: readonly NewsEntry[]
}

/**
 * The entries of What's new, each under its date. Entries from the last 30
 * days are marked New.
 */
export function WhatsNew({ entries }: WhatsNewProps) {
  // Read once, so that a New mark doesn't come and go between renders.
  const [now] = useState(() => Date.now())
  return (
    <div className={styles.content}>
      {entries.map(({ date, content }) => {
        const released = Date.parse(date)
        return (
          <article key={date} className={styles.entry}>
            <h3 className={styles.heading}>
              {DATE_FORMAT.format(released)}
              {now - released < NEW_FOR_DAYS * DAY_MS && (
                <span className={styles.new}>New</span>
              )}
            </h3>
            <div className={styles.entryText}>{content}</div>
          </article>
        )
      })}
    </div>
  )
}
