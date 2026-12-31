export type ActionTone = 'default' | 'primary' | 'destructive'
export const ACTION_TONES: readonly ActionTone[]
export interface ActionOptions {
  readonly label: string
  /** A name from the shared icon library. */
  readonly icon?: string
  readonly tone?: ActionTone
  readonly type?: 'button' | 'submit'
  readonly onAction?: (event: MouseEvent) => void
}
export function createActionButton(options: ActionOptions, doc?: Document): HTMLButtonElement
export function setActionBusy(button: HTMLButtonElement, busy: boolean): HTMLButtonElement
