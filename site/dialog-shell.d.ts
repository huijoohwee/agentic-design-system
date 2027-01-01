/** Shared class names. The native and React dialogs render the same parts. */
export const DIALOG: Readonly<Record<'shell' | 'header' | 'title' | 'content' | 'footer', string>>
export type DialogSize = 'medium' | 'wide'
export type BoundDialog = {
  readonly element: HTMLDialogElement; close(): void; destroy(): void
  open(options?: { opener?: HTMLElement | null; focus?: HTMLElement | null }): void
}
/** Take over a dialog that the page contains. Its close buttons carry `data-agentic-dialog-close`. */
export function bindDialog(element: HTMLDialogElement, options?: {
  framed?: boolean; closeOnBackdrop?: boolean; wrapTab?: boolean; size?: DialogSize; onClose?: () => void
}): BoundDialog
