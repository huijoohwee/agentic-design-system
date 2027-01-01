import type { SharedIconName } from './dropdown-menu.js'

export type CommandMenuItem =
  | { separator: true }
  | { label: string; items: readonly CommandMenuItem[] }
  | { id: string; value?: unknown; label: string; icon?: SharedIconName; hint?: string; shortcut?: string; checked?: boolean; disabled?: boolean }
export type CommandMenu = { label: string; items: readonly CommandMenuItem[]; onSelect: (id: string, value?: unknown) => void }
export function openCommandMenu(options: CommandMenu & { onClose?: () => void } & (
  | { anchor: HTMLElement } | { anchor?: undefined; target: Element; point: { x: number; y: number } }
)): (restoreFocus?: boolean) => void
export function bindMenuButton(button: HTMLButtonElement, options: Omit<CommandMenu, 'items'> & { items: CommandMenu['items'] | (() => CommandMenu['items']) }): void
export function bindContextMenu(root: HTMLElement, menuFor: (event: MouseEvent) => CommandMenu | null | undefined): () => void
