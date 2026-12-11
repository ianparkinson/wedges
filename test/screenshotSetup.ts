// The app's global styles, as src/main.tsx loads them, so components look as
// they do in the app.
import "modern-normalize/modern-normalize.css"
import "@/app/fonts.css"
import "@/app/tokens.css"
import "@/app/global.css"

import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(() => {
  cleanup()
})
