export type UsageNotesText = string | readonly (string | { readonly code: string })[]
export interface UsageNotesProps {
  readonly name: string
  readonly content: UsageNotesText
  /** Labeled guidance: [term, text]. */
  readonly points?: readonly (readonly [string, string])[]
  /** How to import or apply the thing. */
  readonly usage?: UsageNotesText
  /** API rows: [prop, type, notes]. */
  readonly properties?: readonly (readonly [string, string, string])[]
}
export declare function createUsageNotesIcon(doc?: Document): SVGSVGElement
export declare function createUsageNotes(options: UsageNotesProps, doc?: Document): HTMLButtonElement
