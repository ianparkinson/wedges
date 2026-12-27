import styles from "./ChevronIcon.module.css"

/** A small arrow pointing down, the size of the text around it: this opens a choice. */
export function ChevronIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8l4 4 4-4" />
    </svg>
  )
}
