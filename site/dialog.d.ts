import type { ActionOptions } from './action.js'
import type { DialogSize } from './dialog-shell.js'

export type DialogAction = Omit<ActionOptions, 'onAction'> & { /** Return false to keep the dialog open. */ onAction?: (event: MouseEvent) => boolean | void }
export function openDialog(options: {
  title: string; content: Node | readonly Node[]; actions?: readonly DialogAction[]; size?: DialogSize; onClose?: () => void
}, doc?: Document): { element: HTMLDialogElement; body: HTMLElement; buttons: HTMLButtonElement[]; close(): void }

export type FormDialogValue = string | number | boolean | null
export type FormDialogValues = Record<string, FormDialogValue>
export type FormDialogOption = string | { value: string; label: string }
export type FormDialogField = {
  key: string; label: string; kind?: 'text' | 'number' | 'select' | 'textarea' | 'check' | 'switch' | 'color'
  value?: FormDialogValue; options?: readonly FormDialogOption[]; hint?: string; required?: boolean; placeholder?: string
  min?: number; max?: number; step?: number; rows?: number; visible?: (values: FormDialogValues) => boolean
}
export type FormDialog = {
  element: HTMLDialogElement; close(): void; values(): FormDialogValues; fail(error: unknown): void
  set(key: string, change: { value?: FormDialogValue; options?: readonly FormDialogOption[]; error?: string | null }): void
}
export function openFormDialog(options: {
  title: string; description?: string; fields?: readonly FormDialogField[]; content?: Node | readonly Node[]
  submitLabel: string; tone?: 'default' | 'primary' | 'destructive'
  onSubmit: (values: FormDialogValues) => void | Promise<void>; onChange?: (values: FormDialogValues, dialog: FormDialog) => void; onClose?: () => void
}, doc?: Document): FormDialog
