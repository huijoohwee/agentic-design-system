import { isDismissEscape } from './floating-panel.js';

const POSITIONS = ['collapsed', 'half', 'full'];

/**
 * Three-position phone bottom sheet. The host owns the content; this controller owns the handle,
 * keyboard steps, Escape, focus return and the data-agentic-sheet-position attribute that
 * site/floating-panel.css turns into geometry. Not a mountFloatingPanel variant: that shell is a
 * tabbed dialog with a boolean minimized state, while a sheet has three ordered positions and no tabs.
 */
export function mountBottomSheet(dock, { label, opener, position = 'collapsed', onChange, returnFocus } = {}) {
  const doc = dock.ownerDocument;
  if (!label || !POSITIONS.includes(position) || onChange !== undefined && typeof onChange !== 'function' ||
      returnFocus !== undefined && typeof returnFocus !== 'function') throw new TypeError('Invalid BottomSheet binding');
  let current = position, origin = opener;
  const handle = doc.createElement('button');
  handle.type = 'button';
  handle.className = 'agentic-sheet-handle';
  handle.setAttribute('aria-label', label);
  handle.dataset.agenticSheetHandle = 'true';
  dock.prepend(handle);
  dock.classList.add('agentic-panel-bottom-dock');

  function render() {
    dock.dataset.agenticSheetPosition = current;
    const expanded = String(current !== 'collapsed');
    handle.setAttribute('aria-expanded', expanded);
    opener?.setAttribute('aria-expanded', expanded);
  }
  function setPosition(next) {
    if (!POSITIONS.includes(next)) throw new RangeError('Unknown BottomSheet position');
    if (next === current) return current;
    // Without an explicit opener, the control focused when the sheet leaves collapsed gets focus back.
    if (!opener && current === 'collapsed' && doc.activeElement && !dock.contains(doc.activeElement)) origin = doc.activeElement;
    current = next;
    render();
    onChange?.(current);
    return current;
  }
  const step = delta => setPosition(POSITIONS[Math.min(POSITIONS.length - 1, Math.max(0, POSITIONS.indexOf(current) + delta))]);
  function escape(event) {
    if (!isDismissEscape(event, dock) || current === 'collapsed') return;
    event.preventDefault();
    event.stopPropagation();
    step(-1);
    (returnFocus ? returnFocus() : origin?.focus?.());
  }

  handle.addEventListener('click', () => setPosition(current === 'full' ? 'collapsed' : POSITIONS[POSITIONS.indexOf(current) + 1]));
  handle.addEventListener('keydown', event => {
    if (event.isComposing || event.defaultPrevented) return;
    const next = { ArrowUp: () => step(1), ArrowDown: () => step(-1), Home: () => setPosition('collapsed'), End: () => setPosition('full') }[event.key];
    if (!next) return;
    event.preventDefault();
    next();
  });
  dock.addEventListener('keydown', escape);
  if (opener) {
    opener.setAttribute('aria-expanded', 'false');
    opener.addEventListener('click', () => setPosition(current === 'collapsed' ? 'half' : 'collapsed'));
    opener.addEventListener('keydown', escape);
  }
  render();
  return { setPosition, step, handle, get position() { return current; } };
}
