/**
 * The text as HTML in the fonts, with no size, so a paste into a word
 * processor keeps the font and takes its size from where it lands. A word
 * processor that reads only the first font draws any sign it lacks however it
 * draws a missing character.
 */
function signsAsHtml(text: string, fonts: readonly string[]): string {
  const escaped = text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
  const families = fonts.map((font) => `'${font}'`).join(", ")
  return `<span style="font-family: ${families}">${escaped}</span>`
}

/**
 * Puts the text on the clipboard of a copy event, as plain text and as HTML
 * in the fonts, the first one first.
 */
export function setClipboardData(
  clipboardData: DataTransfer,
  text: string,
  fonts: readonly string[],
) {
  clipboardData.setData("text/plain", text)
  clipboardData.setData("text/html", signsAsHtml(text, fonts))
}

/**
 * Copies the text to the clipboard as plain text and as HTML in the fonts,
 * the first one first, and says whether it worked. A browser without `ClipboardItem` gets the
 * plain text alone.
 */
export async function copySigns(
  text: string,
  fonts: readonly string[],
): Promise<boolean> {
  try {
    if (typeof ClipboardItem === "undefined") {
      await navigator.clipboard.writeText(text)
    } else {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([signsAsHtml(text, fonts)], {
            type: "text/html",
          }),
        }),
      ])
    }
    return true
  } catch (error) {
    console.warn("Copy failed", error)
    return false
  }
}
