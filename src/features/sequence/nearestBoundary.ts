import type { Box, Point } from "@/lib/geometry"

/**
 * The boundary between boxes nearest to a point, as the number of boxes
 * before it. The boxes are in reading order, left to right, and may wrap onto
 * several rows. Boxes on one row needn't share a top, as signs drawn in
 * another font don't. The point belongs to the row nearest it vertically, and
 * within that row the boundaries are each box's left edge and the last box's
 * right edge, so a point past the end of a row is just after its last box.
 */
export function nearestBoundary(boxes: readonly Box[], point: Point): number {
  const row = nearestRow(boxes, point.y)
  if (row === undefined) return 0

  const last = row.at(-1)!
  const edges = [
    ...row.map((i) => ({ boundary: i, x: boxes[i]!.left })),
    { boundary: last + 1, x: boxes[last]!.right },
  ]
  const distance = (edge: { x: number }) => Math.abs(edge.x - point.x)
  return edges.reduce((best, edge) =>
    distance(edge) < distance(best) ? edge : best,
  ).boundary
}

/** The indices of the boxes in the row nearest to `y`, or undefined if there are none. */
function nearestRow(boxes: readonly Box[], y: number): number[] | undefined {
  const distance = (box: Box) => Math.max(box.top - y, y - box.bottom, 0)
  return rowsOf(boxes).reduce<number[] | undefined>(
    (best, row) =>
      best && distance(boxes[best[0]!]!) <= distance(boxes[row[0]!]!)
        ? best
        : row,
    undefined,
  )
}

/**
 * The boxes' indices, row by row from the top. A box starts a new row unless
 * its middle is within the height of the first box of the row before it.
 */
function rowsOf(boxes: readonly Box[]): number[][] {
  const rows: number[][] = []
  boxes.forEach((box, i) => {
    const first = rows.at(-1)?.[0]
    const middle = (box.top + box.bottom) / 2
    const sameRow =
      first !== undefined &&
      middle >= boxes[first]!.top &&
      middle <= boxes[first]!.bottom
    if (sameRow) rows.at(-1)!.push(i)
    else rows.push([i])
  })
  return rows
}

/**
 * The boundary on the row above or below the one at `boundary`, nearest to it
 * across, as when moving a text cursor up or down a line. A boundary is drawn
 * after the box before it, so one at the end of a row belongs to that row,
 * not the next. Above the first row is the start, and below the last is the
 * end.
 */
export function boundaryOnNextRow(
  boxes: readonly Box[],
  boundary: number,
  direction: "up" | "down",
): number {
  const before = boxes[boundary - 1]
  const at = before ?? boxes[0]
  if (!at) return 0

  const atIndex = before ? boundary - 1 : 0
  const rows = rowsOf(boxes)
  const row = rows.findIndex((indices) => indices.includes(atIndex))
  const target = rows[row + (direction === "up" ? -1 : 1)]?.[0]
  if (target === undefined) return direction === "up" ? 0 : boxes.length

  const x = before ? before.right : at.left
  const { top, bottom } = boxes[target]!
  return nearestBoundary(boxes, { x, y: (top + bottom) / 2 })
}
