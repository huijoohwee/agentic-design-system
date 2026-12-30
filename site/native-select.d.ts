export type NativeSelectHandle = { refresh(): void; destroy(): void }

export function enhanceSelect(select: HTMLSelectElement): NativeSelectHandle
export function enhanceSelects(root?: Document | Element | ShadowRoot): NativeSelectHandle
/**
 * One rule for controls that show their own refused state. `show` learns whether a person submitted the form, and
 * returns false to leave the refusal to the browser. Returns a function that releases the control.
 */
export function bindRefusal(control: HTMLElement, show: (refused: HTMLElement, submitted: boolean) => boolean | void): () => void
