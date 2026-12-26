/**
 * The cuneiform font's family name, as fonts.css and word processors name it.
 */
const CUNEIFORM_FONT = "Noto Sans Cuneiform"

/**
 * The text as HTML in the cuneiform font, with no size, so a paste into a
 * word processor keeps the font and takes its size from where it lands.
 */
function signsAsHtml(text: string): string {
  const escaped = text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
  return `<span style="font-family: '${CUNEIFORM_FONT}'">${escaped}</span>`
}

/**
 * Puts the text on the clipboard of a copy event, as plain text and as HTML
 * in the cuneiform font.
 */
export function setClipboardData(clipboardData: DataTransfer, text: string) {
  clipboardData.setData("text/plain", text)
  clipboardData.setData("text/html", signsAsHtml(text))
}

/**
 * Copies the text to the clipboard as plain text and as HTML in the cuneiform
 * font, and says whether it worked. A browser without `ClipboardItem` gets the
 * plain text alone.
 */
export async function copySigns(text: string): Promise<boolean> {
  try {
    if (typeof ClipboardItem === "undefined") {
      await navigator.clipboard.writeText(text)
    } else {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([text], { type: "text/plain" }),
          "text/html": new Blob([signsAsHtml(text)], { type: "text/html" }),
        }),
      ])
    }
    return true
  } catch (error) {
    console.warn("Copy failed", error)
    return false
  }
}
