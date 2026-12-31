/** Put `root`, `body` and `slot` on elements the host owns, because they carry its refs, position and events. */
export const WIDGET_CARD_CLASSES: Readonly<{
  root: 'agentic-widget-card'
  header: 'agentic-widget-card-header'
  title: 'agentic-widget-card-title'
  actions: 'agentic-widget-card-actions'
  body: 'agentic-widget-card-body'
  slot: 'agentic-widget-card-slot'
  placeholder: 'agentic-widget-card-placeholder'
  choices: 'agentic-widget-card-choices'
}>
export type WidgetCardLayout = 'card' | 'probe' | 'choices' | 'media' | 'video' | 'flow'
export const WIDGET_CARD_LAYOUTS: readonly WidgetCardLayout[]

type HostAttributes = { [attribute: `data-${string}`]: string | undefined }
type HostEvents = { [event: `on${string}`]: ((event: never) => void) | undefined }

export type WidgetCardHeaderProps<T> = HostAttributes & HostEvents & {
  /** Text becomes a heading. Pass a node for a title the person can edit. */
  title: T
  level?: 1 | 2 | 3 | 4 | 5 | 6
  /** The host's own buttons, such as Pin to canvas. */
  actions?: T
  actionsLabel?: string
  dragHandle?: boolean
}
export type WidgetCardChoicesProps<T> = HostAttributes & {
  /** Names the group for assistive technology. */
  legend?: T
  options: readonly { id: string; label: T }[]
  selected: Iterable<string>
  onToggle?: (id: string) => void
  /**
   * Omit it when a person may only pick from the list. `onCommit` runs on Enter and whenever the field is left, so a host
   * saves only a changed draft. Otherwise passing through an untouched field with Tab would record an answer.
   */
  other?: { selected: boolean; text: string; onToggle?: () => void; onInput?: (text: string) => void; onCommit?: () => void }
  disabled?: boolean
}
export type WidgetCardRenderer<T, R> = {
  WidgetCardHeader(props: WidgetCardHeaderProps<T>): R
  WidgetCardChoices(props: WidgetCardChoicesProps<T>): R
  WidgetCardDrawing(props: { layout: WidgetCardLayout }): R
}
export function createWidgetCardRenderer<T, R extends T>(
  element: (tag: string, attributes: Record<string, unknown>, ...children: T[]) => R,
): WidgetCardRenderer<T, R>
export function createNativeWidgetCard(document: Document): WidgetCardRenderer<Node | string | number | boolean | null | undefined, HTMLElement>
export function widgetCardStyleConflicts(css: string): string[]
