export type ReviewChangeKind = 'insert' | 'delete'
export interface ReviewChange {
  readonly kind: ReviewChangeKind
  readonly author?: string
  /** ISO 8601 time. */
  readonly date?: string
  readonly text: string
}
export function describeChange(change: Pick<ReviewChange, 'kind' | 'author' | 'date'>): string
export function showReviewChange(root: ParentNode, index: number): Element | null
export interface ReviewBarOptions {
  readonly label?: string
  /** Without an index the decision is for every change. */
  readonly onSettle: (decision: 'accept' | 'reject', index?: number) => void
  readonly onSelect?: (index: number) => void
  /** Adds the Track changes button. */
  readonly onTrack?: (tracking: boolean) => void
}
export interface ReviewBar {
  readonly element: HTMLElement
  readonly current: number
  update(next: { readonly changes?: readonly ReviewChange[]; readonly current?: number; readonly tracking?: boolean }): void
}
export function createReviewBar(doc: Document, options: ReviewBarOptions): ReviewBar
