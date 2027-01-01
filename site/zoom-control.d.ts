export function createZoomControl(options: {
  label?: string; value?: number; min?: number; max?: number; step?: number; onChange: (percent: number) => void
}, doc?: Document): { readonly element: HTMLElement; readonly value: number; update(percent: number): number }
