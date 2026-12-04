export function createMapPanel(doc: Document, options: {
  title: string
  fitLabel: string
  onFit: () => void
  credit: Node | string
  /** Called on Escape while `selection` is shown. The host clears the selection and returns focus. */
  onDismiss?: () => void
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
export function createMapGroupMarker(doc: Document, options: {
  /** Accessible name of the group toggle; the host supplies the wording. */
  label: string
  /** Visible text inside the toggle, for example a count; the host supplies the wording. */
  countLabel: string
  members: readonly { id: string; label: string }[]
  onSelect: (id: string) => void
}): HTMLDivElement

export function readMapPalette(element: HTMLElement): Record<'water' | 'land' | 'area' | 'area-muted' | 'boundary' | 'label' | 'halo', string>
