export interface UsageNotesProps {
  readonly name: string
  readonly content: string | readonly (string | { readonly code: string })[]
}
export declare function createUsageNotesIcon(doc?: Document): SVGSVGElement
export declare function createUsageNotes(options: UsageNotesProps, doc?: Document): HTMLButtonElement
