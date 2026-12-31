import type { ReactNode } from "react"
import {
  Tab as AriaTab,
  Tabs as AriaTabs,
  TabList,
  TabPanel,
} from "react-aria-components"

import styles from "./Tabs.module.css"

/** One tab of {@link Tabs}. */
export interface TabItem {
  id: string
  /** The tab's label, which is also its panel's accessible name. */
  title: string
  content: ReactNode
}

/** Props for {@link Tabs}. */
export interface TabsProps {
  /** The tab list's accessible name. */
  "aria-label": string
  /** The tabs, in order. The first is shown first. */
  tabs: readonly TabItem[]
}

/**
 * A row of tabs over the panel of the chosen one. The row sticks to the top
 * of the scrolling area as the panel scrolls under it. The arrow keys move
 * between the tabs.
 */
export function Tabs({ "aria-label": ariaLabel, tabs }: TabsProps) {
  return (
    <AriaTabs className={styles.tabs}>
      <TabList className={styles.list} aria-label={ariaLabel}>
        {tabs.map(({ id, title }) => (
          <AriaTab key={id} id={id} className={styles.tab}>
            {title}
          </AriaTab>
        ))}
      </TabList>
      {tabs.map(({ id, content }) => (
        <TabPanel key={id} id={id} className={styles.panel}>
          {content}
        </TabPanel>
      ))}
    </AriaTabs>
  )
}
