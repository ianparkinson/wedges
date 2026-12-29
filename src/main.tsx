import "modern-normalize/modern-normalize.css"
import "./app/fonts.css"
import "./app/tokens.css"
import "./app/global.css"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { countVisit } from "@/app/analytics"
import { App } from "@/app/App"
import {
  chosenTypeface,
  fallbackTypeface,
  loadFont,
  showTypeface,
} from "@/features/typeface/typefaces"

// The font loads now, so it arrives before the first sign is drawn. The
// fallback font, which draws the signs the chosen font lacks, follows it.
const typeface = chosenTypeface()
void loadFont(typeface).then(() => loadFont(fallbackTypeface))
showTypeface(typeface, document.documentElement)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

countVisit(location.hostname)
