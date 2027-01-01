type Point = { x: number; y: number }
export function createFillHandle(doc: Document, options: {
  label: string; onStart?: () => void; onMove: (at: Point) => void; onCommit: (at: Point) => void; onCancel?: () => void; onDouble?: () => void
}): HTMLSpanElement
export function createFilterButton(doc: Document, options: { label: string; active?: boolean }): HTMLButtonElement
