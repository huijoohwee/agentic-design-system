export function createMapPanel(doc: Document, options: {
  title: string
  fitLabel: string
  onFit: () => void
  credit: Node | string
}): {
  element: HTMLElement
  viewport: HTMLDivElement
  selection: HTMLElement
  status: HTMLParagraphElement
  fit: HTMLButtonElement
}
export function createMapMarker(doc: Document, options: {
  label: string
  glyph: string
  onSelect: () => void
}): HTMLButtonElement
