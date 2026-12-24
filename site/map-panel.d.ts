export function createMapPanel(doc: Document, options: {
  title: string
  fitLabel: string
  onFit: () => void
  credit: Node | string
  /** Called on Escape while `selection` is shown. The host clears the selection and returns focus. */
  onDismiss?: () => void
  /** Optional header toggle label (e.g. for collapsing a companion list into a full-width map). */
  toggleLabel?: string
  /** Optional alternate label shown while `expanded` is true. */
  expandedLabel?: string
  /** Called with the new boolean `expanded` state when the user activates the header toggle. */
  onToggle?: (expanded: boolean) => void
  /** Initial expanded state. Defaults to false. */
  expanded?: boolean
  /** Optional unique annotation target for the selected map detail region. */
  selectionTarget?: string
}): {
  element: HTMLElement
  viewport: HTMLDivElement
  selection: HTMLElement
  status: HTMLParagraphElement
  fit: HTMLButtonElement
  toggle: HTMLButtonElement | null
  setExpanded: (expanded: boolean) => boolean
  readonly expanded: boolean
}
export function createMapMarker(doc: Document, options: {
  label: string
  glyph: string
  badge?: string | null
  /** Optional unique annotation target for the point button. */
  selectionTarget?: string
  onSelect: () => void
}): HTMLButtonElement
export function setMapMarkerBadge(marker: Element | null | undefined, badge: string | null | undefined): void
export function createMapRouteCallout(doc: Document, options?: {
  label?: string
  /** Optional unique annotation target for a visible route summary region. */
  selectionTarget?: string
}): {
  element: HTMLElement
  status: HTMLSpanElement
  setText: (text: string | null | undefined) => string
  clear: () => void
}
/** Journeys from one selected place. The host supplies computed values and wording and draws the selected line. */
export function createMapRouteList(doc: Document, options: {
  label: string
  /** Shown while there are no journeys, for example when no street network covers the place. */
  emptyText: string
  /** Receives the selected route id, or null when the selected row is pressed again. */
  onSelect: (id: string | null) => void
}): {
  element: HTMLElement
  /** Keeps the selection when its id is still present. Does not call onSelect. */
  setRoutes: (routes: readonly {
    id: string
    label: string
    detail: string
    /** Visible basis, for example "Street route" or "Straight-line estimate". */
    basisLabel: string
    estimated: boolean
    selectionTarget?: string
  }[]) => void
  setSelected: (id: string | null) => void
  readonly selected: string | null
}
export function setMapMarkerPreview(target: Element | null | undefined, preview: boolean): void
export function createMapGroupMarker(doc: Document, options: {
  /** Accessible name of the group toggle; the host supplies the wording. */
  label: string
  /** Visible text inside the toggle, for example a count; the host supplies the wording. */
  countLabel: string
  members: readonly { id: string; label: string }[]
  onSelect: (id: string) => void
  /** Optional host hook on closed-group activation; return `true` when the host handled separation (e.g. camera zoom). */
  onActivate?: () => boolean | void
  /** Optional unique annotation target for the group toggle button. */
  selectionTarget?: string
}): HTMLDivElement & { setOpen: (open: boolean, focusToggle?: boolean) => void }

export function readMapPalette(element: HTMLElement): Record<'water' | 'land' | 'area' | 'area-muted' | 'boundary' | 'label' | 'halo', string>
