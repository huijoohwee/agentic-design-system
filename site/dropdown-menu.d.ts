import type iconLibrary from './icons.json'

export const DROPDOWN_OPEN_EVENT: 'agentic:dropdown-open'
export const MENU_CLASS_NAME: 'agentic-menu'
export const MENU_OPTION_CLASS_NAME: 'agentic-form-control agentic-menu-option'
export type DropdownOpenDetail = { sourceId: string }
export type SharedIconName = keyof typeof iconLibrary.icons
export const SHARED_ICON_NODES: Record<SharedIconName, readonly (readonly [string, Record<string, string>])[]>
export const SHARED_ICON_VIEW_BOX: string
export const MENU_INDICATOR_PATHS: Readonly<Record<'chevron' | 'check', string>>
export type MenuIndicatorKind = keyof typeof MENU_INDICATOR_PATHS
export function menuIndicatorStyle(kind: MenuIndicatorKind): { inlineSize: string; blockSize: string; display: string; flex: string }
export function createMenuIndicator(kind: MenuIndicatorKind, label: string, doc?: Document): SVGSVGElement
export function menuOptionClassName(selected: boolean): string
export function createMenuOption(options: { label: string; icon?: SharedIconName; description?: string; shortcut?: string; role?: 'menuitem' | 'menuitemradio' | 'menuitemcheckbox'; selected?: boolean; disabled?: boolean; reserveIndicator?: boolean }, doc?: Document): { element: HTMLLIElement; button: HTMLButtonElement }
export function createMenuSection(options: { id: string; label: string; description?: string; expanded?: boolean; onExpandedChange?: (expanded: boolean) => void }, doc?: Document): {
  element: HTMLLIElement; button: HTMLButtonElement; group: HTMLUListElement; setExpanded: (expanded: boolean, notify?: boolean) => void
}
export function readDropdownOpenEventDetail(event?: Event | null): DropdownOpenDetail | null
export function emitDropdownOpen(sourceId: string): void
export function subscribeDropdownOpen(listener: (detail: DropdownOpenDetail) => void): () => void
export function menuEntries(menu: HTMLElement): HTMLElement[]
export function focusMenuEntry(element?: HTMLElement): void
export function bindMenuKeyboard(menu: HTMLElement, dismiss?: (restoreFocus: boolean) => void): () => void
export type DropdownAlign = 'start' | 'end'
export function positionDropdownMenu(anchor: HTMLElement, menu: HTMLElement, align?: DropdownAlign): void
export function bindOutsideDismiss(contains: (event: MouseEvent) => boolean, dismiss: () => void, openingGuardMs?: number): () => void
export function bindDropdownPopup(anchor: HTMLElement, menu: HTMLElement, dismiss: (restoreFocus: boolean) => void, options?: { align?: DropdownAlign }): () => void
/**
 * One rule for controls that show their own refused state. `show` learns whether a person submitted the form, and
 * returns false to leave the refusal to the browser. Returns a function that releases the control.
 */
export function bindRefusal(control: HTMLElement, show: (refused: HTMLElement, submitted: boolean) => boolean | void): () => void
