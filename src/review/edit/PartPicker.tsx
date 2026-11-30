import { useId, useMemo, useState } from "react"

import { Button } from "@/ui/Button/Button"

import type { PartSource } from "./draftShapes"
import { namedSources } from "./nameParts"
import styles from "./PartPicker.module.css"

/** Props for {@link PartPicker}. */
export interface PartPickerProps {
  /** The OSL name of the sign being edited, if it has one. */
  name: string | undefined
  /** Every template and sign that can be inserted. */
  sources: readonly PartSource[]
  onInsert: (source: PartSource) => void
}

/**
 * Buttons to insert the parts that the sign's name says it's made of, with
 * the templates named after them, and Other… for a field to choose any
 * template or sign. A sign whose name names no parts gets the field at once.
 */
export function PartPicker({ name, sources, onInsert }: PartPickerProps) {
  const palette = useMemo(() => namedSources(name, sources), [name, sources])
  const [isOther, setOther] = useState(false)
  const [source, setSource] = useState("")
  const list = useId()
  const toInsert = sources.find((p) => p.label === source.trim())

  const insert = () => {
    if (!toInsert) return
    onInsert(toInsert)
    setSource("")
  }

  return (
    <div className={styles.picker} role="group" aria-label="Insert part">
      {palette.length > 0 && (
        <>
          <span>Insert</span>
          {palette.map((source) => (
            <Button key={source.label} onPress={() => onInsert(source)}>
              {source.label}
            </Button>
          ))}
          {!isOther && <Button onPress={() => setOther(true)}>Other…</Button>}
        </>
      )}
      {(isOther || palette.length === 0) && (
        <form
          className={styles.other}
          onSubmit={(event) => {
            event.preventDefault()
            insert()
          }}
        >
          <label>
            Part{" "}
            <input
              list={list}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="A template or sign"
              autoFocus={isOther}
            />
          </label>
          <datalist id={list}>
            {sources.map(({ label }) => (
              <option key={label} value={label} />
            ))}
          </datalist>
          <Button onPress={insert} isDisabled={!toInsert}>
            Insert part
          </Button>
        </form>
      )}
    </div>
  )
}
