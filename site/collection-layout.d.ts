export type CollectionLayout = 'list' | 'card' | 'grid';

export const collectionLayouts: readonly Readonly<{
  layout: CollectionLayout;
  label: string;
  icon: string;
}>[];

export function mountCollectionLayoutPicker(host: HTMLElement, options: {
  layout: CollectionLayout;
  label: string;
  labelPrefix?: string;
  onChange: (layout: CollectionLayout) => void;
}): { setLayout(layout: CollectionLayout): void; destroy(): void };

export function bindStickyCollectionToolbar(header: HTMLElement): () => void;

export function createStickyTableHeader(
  table: HTMLTableElement,
  scrollContainers: readonly HTMLElement[],
): { update(): number; reset(): void };

export function createComparisonTray(doc: Document, options?: {
  label?: string;
  compareLabel?: string;
  clearLabel?: string;
  onCompare?: (expanded: boolean) => void;
  onClear?: () => void;
}): {
  element: HTMLElement;
  items: HTMLDivElement;
  status: HTMLParagraphElement;
  compareButton: HTMLButtonElement;
  clearButton: HTMLButtonElement;
  setExpanded: (expanded: boolean) => boolean;
};
