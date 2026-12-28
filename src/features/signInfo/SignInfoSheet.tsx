import type { SignDatabase, SignListEntry } from "@/core/signs"
import type { Typeface } from "@/features/typeface/typefaces"
import { Sheet } from "@/ui/Sheet/Sheet"

import { SignInfo } from "./SignInfo"

/** Props for {@link SignInfoSheet}. */
export interface SignInfoSheetProps {
  /** The sign or sequence to show, or undefined to show none. */
  about: SignListEntry | undefined
  signDatabase: SignDatabase
  /** The typeface the signs are shown in. Defaults to the default typeface. */
  typeface?: Typeface
  onClose: () => void
  /** Inserts the characters at the cursor; leave it out when they are already there. The sheet closes after. */
  onInsert?: () => void
}

/** A sign or sequence's {@link SignInfo} in a sheet of its own, headed by its name. */
export function SignInfoSheet({
  about,
  signDatabase,
  typeface,
  onClose,
  onInsert,
}: SignInfoSheetProps) {
  return (
    <Sheet
      isOpen={about !== undefined}
      onClose={onClose}
      title={about?.name ?? ""}
    >
      {about && (
        <SignInfo
          about={about}
          signDatabase={signDatabase}
          typeface={typeface}
          {...(onInsert && {
            onInsert: () => {
              onInsert()
              onClose()
            },
          })}
        />
      )}
    </Sheet>
  )
}
