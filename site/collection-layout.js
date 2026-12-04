import { createDesignIcon } from './toolbar-icons.js';

export const collectionLayouts = Object.freeze([
  Object.freeze({ layout: 'list', label: 'List layout', icon: 'List' }),
  Object.freeze({ layout: 'card', label: 'Card layout', icon: 'Rows3' }),
  Object.freeze({ layout: 'grid', label: 'Grid layout', icon: 'LayoutGrid' }),
]);

/** Keep the host's layout state and callbacks independent of the shared controls. */
export function mountCollectionLayoutPicker(host, { layout, label, labelPrefix = '', onChange }) {
  const doc = host.ownerDocument;
  const controls = doc.createElement('div');
  controls.className = 'agentic-toggle-group';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', label);
  const choices = new Map();
  for (const choice of collectionLayouts) {
    const button = doc.createElement('button');
    const name = labelPrefix ? `${labelPrefix} ${choice.label.toLowerCase()}` : choice.label;
    button.type = 'button';
    button.title = name;
    button.setAttribute('aria-label', name);
    button.dataset.agenticLayoutChoice = choice.layout;
    button.append(createDesignIcon(choice.icon, doc));
    button.addEventListener('click', () => onChange(choice.layout));
    controls.append(button);
    choices.set(choice.layout, button);
  }

  function setLayout(value) {
    if (!choices.has(value)) throw new RangeError('Unknown collection layout: ' + value);
    for (const [key, button] of choices) button.setAttribute('aria-pressed', String(key === value));
  }
  setLayout(layout);
  host.replaceChildren(controls);
  return { setLayout, destroy: () => controls.remove() };
}

/** Align the original table header with the intersection of its vertical scrollports. */
export function createStickyTableHeader(table, scrollContainers) {
  const header = table.tHead;
  const view = table.ownerDocument.defaultView;
  if (!header || !view) throw new TypeError('Sticky tables require a rendered header');

  const originalTransform = header.style.transform;
  let shift = 0;

  return {
    update() {
      let clipTop = 0;
      for (const container of scrollContainers) {
        if (container.scrollHeight <= container.clientHeight + 1) continue;
        const { overflowY } = view.getComputedStyle(container);
        if (overflowY !== 'auto' && overflowY !== 'scroll' && overflowY !== 'overlay') continue;
        // Scroll padding changes navigation targets. The scrollport itself starts at its inner border.
        clipTop = Math.max(clipTop, container.getBoundingClientRect().top + container.clientTop);
      }
      // Match the native sticky inset defined by the collection stylesheet.
      const inset = Number.parseFloat(view.getComputedStyle(header).insetBlockStart) || 0;
      const bounds = header.getBoundingClientRect();
      const naturalTop = bounds.top - shift;
      const limit = table.getBoundingClientRect().bottom - bounds.height;
      const nextShift = Math.max(0, Math.min(clipTop + inset, limit) - naturalTop);
      if (nextShift !== shift) {
        shift = nextShift;
        header.style.transform = shift ? `translateY(${shift}px) ${originalTransform}`.trim() : originalTransform;
      }
      return naturalTop + shift + bounds.height;
    },
    reset() {
      shift = 0;
      header.style.transform = originalTransform;
    },
  };
}
