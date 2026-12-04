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

function usesScrollport(view, element, container) {
  for (let parent = element.parentElement; parent && parent !== container; parent = parent.parentElement) {
    if (/^(auto|scroll|overlay|hidden)$/.test(view.getComputedStyle(parent).overflowY)) return false;
  }
  return true;
}

function readStickyContentEdge(view, container, table, tableBounds, scrollport) {
  const edge = scrollport.top + container.clientTop;
  if (tableBounds.bottom <= edge || tableBounds.top >= scrollport.bottom) return edge;

  let visibleEdge = edge;
  const headings = container.querySelectorAll('h1,h2,h3,h4,h5,h6,[data-agentic-sticky="true"]');
  for (const heading of headings) {
    if (!(table.compareDocumentPosition(heading) & view.Node.DOCUMENT_POSITION_PRECEDING)) continue;
    const headingStyle = view.getComputedStyle(heading);
    const chrome = headingStyle.position === 'sticky' ? heading : heading.parentElement;
    if (!chrome || chrome.contains(table)) continue;
    const style = chrome === heading ? headingStyle : view.getComputedStyle(chrome);
    const inset = Number.parseFloat(style.top);
    if (style.position !== 'sticky' || !Number.isFinite(inset)) continue;

    const bounds = chrome.getBoundingClientRect();
    if (bounds.right <= tableBounds.left || bounds.left >= tableBounds.right) continue;
    // Use the rendered bottom only once the heading reaches its native sticky inset.
    if (bounds.top <= edge + inset + 1 && bounds.bottom > visibleEdge && usesScrollport(view, chrome, container)) {
      visibleEdge = bounds.bottom;
    }
  }
  return visibleEdge;
}

/** Keep a collection's controls below any pinned headings in its own scrollport. */
export function bindStickyCollectionToolbar(header) {
  const view = header.ownerDocument.defaultView;
  const collection = header.parentElement;
  if (!view || !collection) return () => {};
  let port = collection;
  while (port && !/^(auto|scroll|overlay|hidden)$/.test(view.getComputedStyle(port).overflowY)) {
    port = port.parentElement;
  }
  if (!port) return () => {};
  const property = '--agentic-collection-toolbar-clearance';
  const update = () => {
    const scrollport = port.getBoundingClientRect();
    const top = scrollport.top + port.clientTop;
    const edge = readStickyContentEdge(view, port, header, collection.getBoundingClientRect(), scrollport);
    const tableHead = collection.querySelector('thead.agentic-table-head');
    const table = tableHead?.closest('table');
    const limit = table
      ? table.getBoundingClientRect().bottom - tableHead.getBoundingClientRect().height - header.getBoundingClientRect().height
      : Infinity;
    header.style.setProperty(property, `${Math.min(edge, limit) - top}px`);
  };
  port.addEventListener('scroll', update, { passive: true });
  view.addEventListener('resize', update);
  update();
  return () => {
    port.removeEventListener('scroll', update);
    view.removeEventListener('resize', update);
    header.style.removeProperty(property);
  };
}

/** Align the original table header with the visible edge of its vertical scrollports. */
export function createStickyTableHeader(table, scrollContainers) {
  const header = table.tHead;
  const view = table.ownerDocument.defaultView;
  if (!header || !view) throw new TypeError('Sticky tables require a rendered header');
  const nativeScrollport = scrollContainers.some(container => container.classList?.contains('agentic-collection-scrollport'));
  if (nativeScrollport) {
    return { update: () => header.getBoundingClientRect().bottom, reset() {} };
  }

  const originalTransform = header.style.transform;
  let shift = 0;

  const update = () => {
    let clipTop = 0;
    const tableBounds = table.getBoundingClientRect();
    for (const container of scrollContainers) {
      if (container.scrollHeight <= container.clientHeight + 1) continue;
      const { overflowY } = view.getComputedStyle(container);
      if (overflowY !== 'auto' && overflowY !== 'scroll' && overflowY !== 'overlay') continue;
      // Scroll padding changes navigation targets. The scrollport itself starts at its inner border.
      clipTop = Math.max(clipTop, readStickyContentEdge(view, container, table, tableBounds, container.getBoundingClientRect()));
    }
    const inset = Number.parseFloat(view.getComputedStyle(header).insetBlockStart) || 0;
    const bounds = header.getBoundingClientRect();
    const naturalTop = bounds.top - shift;
    const limit = tableBounds.bottom - bounds.height;
    const nextShift = Math.max(0, Math.min(clipTop + inset, limit) - naturalTop);
    if (nextShift !== shift) {
      shift = nextShift;
      header.style.transform = shift ? `translateY(${shift}px) ${originalTransform}`.trim() : originalTransform;
    }
    return naturalTop + shift + bounds.height;
  };
  // Keep the header aligned in the scroll event even when consumers defer row layout.
  for (const container of scrollContainers) container.addEventListener('scroll', update, { passive: true });
  return {
    update,
    reset() {
      for (const container of scrollContainers) container.removeEventListener('scroll', update);
      shift = 0;
      header.style.transform = originalTransform;
    },
  };
}
