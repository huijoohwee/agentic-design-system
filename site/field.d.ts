export const FIELD: Readonly<Record<'field' | 'label' | 'note' | 'value' | 'hint' | 'error' | 'switch', string>>
export interface FieldOptions<T extends HTMLElement = HTMLElement> {
  readonly label: string
  /** One control, or one group such as a fieldset or a toggle group. */
  readonly control: T
  readonly hint?: string
  /** A short word after the label, such as “Optional”. */
  readonly note?: string
  /** Words for the value of a slider, meter or progress bar. */
  readonly format?: (value: number) => string
}
export interface FieldHandle<T extends HTMLElement = HTMLElement> {
  readonly element: HTMLDivElement
  readonly control: T
  /** Show a message and mark the value as refused. Pass null to clear both. */
  setError(message: string | null): void
  /** Show a value the host set without an input event. */
  refresh(): void
}
/**
 * Shows the browser's own message when someone submits a refused value with a submit button or Enter. A check the host
 * makes itself keeps its native behavior: `checkValidity` stays silent, and `reportValidity` shows the browser's bubble.
 */
export function createField<T extends HTMLElement>(options: FieldOptions<T>, doc?: Document): FieldHandle<T>
export function createSwitch(options?: {
  checked?: boolean; disabled?: boolean; onChange?: (checked: boolean) => void
}, doc?: Document): HTMLInputElement
