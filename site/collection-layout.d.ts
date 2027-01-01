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

export interface CollectionPreviewState { playing: boolean; count: number }
export function bindCollectionPreviews(collection: HTMLElement, options?: {
  onChange?: (state: CollectionPreviewState) => void;
}): {
  readonly playing: boolean;
  readonly count: number;
  update(): CollectionPreviewState;
  setPlaying(playing: boolean): void;
  destroy(): void;
};
export function collectionStyleConflicts(css: string): string[];

export function bindStickyCollectionToolbar(header: HTMLElement): () => void;

export function createStickyTableHeader(
  table: HTMLTableElement,
  scrollContainers: readonly HTMLElement[],
): { update(): number; reset(): void };

export function createFrozenPanes(table: HTMLTableElement): {
  update(panes?: { rows?: number; columns?: number }): { rows: number; columns: number };
  destroy(): void;
};

export function createColumnResizeHandle(doc: Document, options: {
  label: string;
  width: number;
  min?: number;
  max?: number;
  step?: number;
  tabIndex?: number;
  onPreview: (width: number) => void;
  onCommit: (width: number) => void;
  onReset?: () => void;
}): { element: HTMLButtonElement; setWidth(width: number): number; destroy(): void };
export function createRowResizeHandle(doc: Document, options: {
  label: string;
  height: number;
  min?: number;
  max?: number;
  step?: number;
  tabIndex?: number;
  onPreview: (height: number) => void;
  onCommit: (height: number) => void;
  onReset?: () => void;
}): { element: HTMLButtonElement; setHeight(height: number): number; destroy(): void };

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
