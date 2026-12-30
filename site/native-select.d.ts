export type NativeSelectHandle = { refresh(): void; destroy(): void }

export function enhanceSelect(select: HTMLSelectElement): NativeSelectHandle
export function enhanceSelects(root?: Document | Element | ShadowRoot): NativeSelectHandle
