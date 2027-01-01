import type { CommandMenuItem } from './command-menu.js'
import type { SharedIconName } from './dropdown-menu.js'

type RibbonButton = { id: string; label: string; icon?: SharedIconName; size?: 'large' | 'small' | 'icon'; caption?: string; shortcut?: string }
type RibbonItems = { items: readonly CommandMenuItem[] | (() => readonly CommandMenuItem[]) }
export type RibbonControl =
  | RibbonButton & { kind?: 'button' | 'toggle' }
  | RibbonButton & RibbonItems & { kind: 'menu' | 'split' }
  | RibbonButton & { kind: 'color'; swatches?: readonly string[]; /** Names the choice that removes the color. */ clearLabel?: string }
  | { kind: 'select'; id: string; label: string; width?: 'narrow' | 'medium'; options: readonly { value: string; label: string; hidden?: boolean }[] }
  | { kind: 'check'; id: string; label: string }
/** A large control, or a stack of small rows. A row is one control or several side by side. */
export type RibbonColumn = RibbonControl | readonly (RibbonControl | readonly RibbonControl[])[]
export type RibbonGroup = { label: string; columns: readonly RibbonColumn[] }
export type RibbonTab = { key: string; label: string } & ({ groups: readonly RibbonGroup[] } | { content: HTMLElement })
export type RibbonState = { disabled?: boolean; pressed?: boolean; checked?: boolean; value?: string; color?: string }

export function mountCommandRibbon(host: HTMLElement, options: {
  label: string; tabs: readonly RibbonTab[]; activeKey?: string; collapsed?: boolean
  /** A color control reports a hex value, or null when its clear choice was pressed. */
  onCommand: (id: string, value: unknown, control: HTMLElement) => void
  onTabChange?: (key: string) => void; onCollapsedChange?: (collapsed: boolean) => void
}): {
  readonly element: HTMLElement; readonly activeKey: string; readonly collapsed: boolean
  select(key: string, focus?: boolean): void; setCollapsed(collapsed: boolean, notify?: boolean): void
  update(state: Readonly<Record<string, RibbonState>>): void
}
