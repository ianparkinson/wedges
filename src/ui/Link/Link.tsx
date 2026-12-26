import type { ReactNode } from "react"
import { Link as AriaLink } from "react-aria-components"

import styles from "./Link.module.css"

/** Props for {@link Link}. */
export interface LinkProps {
  href: string
  /** Downloads the linked file, under this name, instead of opening it. */
  download?: string
  children: ReactNode
}

/**
 * A text link. External links (any absolute http(s) URL) open in a new tab
 * with rel="noopener noreferrer".
 */
export function Link({ href, download, children }: LinkProps) {
  const external = /^https?:\/\//.test(href)
  return (
    <AriaLink
      className={styles.link}
      href={href}
      download={download}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </AriaLink>
  )
}
