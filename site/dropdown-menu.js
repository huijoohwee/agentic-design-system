import iconLibrary from './icons.json' with { type: 'json' };
export const DROPDOWN_OPEN_EVENT = 'agentic:dropdown-open';
export const MENU_CLASS_NAME = 'agentic-menu';
export const MENU_OPTION_CLASS_NAME = 'agentic-form-control agentic-menu-option';
export const SHARED_ICON_NODES = iconLibrary.icons;
export const SHARED_ICON_VIEW_BOX = iconLibrary.viewBox;
export const MENU_INDICATOR_PATHS = { chevron: SHARED_ICON_NODES.ChevronDown[0][1].d, check: SHARED_ICON_NODES.Check[0][1].d };
export function menuIndicatorStyle(kind) {
    const size = `var(--agentic-icon-size-${kind === 'chevron' ? 'compact' : 'default'})`;
    return { inlineSize: size, blockSize: size, display: 'block', flex: '0 0 auto' };
}
export function createMenuIndicator(kind, label) {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
        icon.setAttribute(key, value);
    icon.classList.add('agentic-icon', 'agentic-menu-mark');
    Object.assign(icon.style, menuIndicatorStyle(kind));
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', label);
    const path = document.createElementNS(icon.namespaceURI, 'path');
    path.setAttribute('d', MENU_INDICATOR_PATHS[kind]);
    icon.append(path);
    return icon;
}
export function menuOptionClassName(selected) {
    return `${MENU_OPTION_CLASS_NAME}${selected ? ' agentic-menu-selected' : ''}`;
}
export function readDropdownOpenEventDetail(event) {
    const detail = event?.detail;
    if (!detail || typeof detail !== 'object' || Array.isArray(detail))
        return null;
    const sourceId = String(detail.sourceId || '').trim();
    return sourceId ? { sourceId } : null;
}
export function emitDropdownOpen(sourceId) {
    if (typeof window === 'undefined' || !sourceId.trim())
        return;
    window.dispatchEvent(new window.CustomEvent(DROPDOWN_OPEN_EVENT, { detail: { sourceId } }));
}
export function subscribeDropdownOpen(listener) {
    if (typeof window === 'undefined')
        return () => { };
    const handle = (event) => { const detail = readDropdownOpenEventDetail(event); if (detail)
        listener(detail); };
    window.addEventListener(DROPDOWN_OPEN_EVENT, handle);
    return () => window.removeEventListener(DROPDOWN_OPEN_EVENT, handle);
}
export function menuEntries(menu) {
    return [...menu.querySelectorAll('.agentic-menu-option, [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]')]
        .filter(element => {
        if (element.matches(':disabled, [aria-disabled="true"], [hidden]') || element.closest('[hidden]'))
            return false;
        for (let parent = element; parent && parent !== menu; parent = parent.parentElement) {
            if (parent.tagName === 'DETAILS' && !parent.open && !parent.querySelector(':scope > summary')?.contains(element))
                return false;
            if (window.getComputedStyle(parent).display === 'none' || window.getComputedStyle(parent).visibility === 'hidden')
                return false;
        }
        return true;
    });
}
export function focusMenuEntry(element) {
    element?.focus({ preventScroll: true });
    element?.scrollIntoView?.({ block: 'nearest' });
}
/** Shared roving focus/typeahead for action, single-choice and nested menus. */
export function bindMenuKeyboard(menu, dismiss) {
    let search = '', searchedAt = 0;
    const keydown = (event) => {
        if (event.defaultPrevented || event.target.matches('input, textarea, [contenteditable="true"]'))
            return;
        if (event.key === 'Escape') {
            if (dismiss) {
                event.preventDefault();
                event.stopPropagation();
                dismiss(true);
            }
            ;
            return;
        }
        if (event.key === 'Tab') {
            dismiss?.(true);
            return;
        }
        const entries = menuEntries(menu), current = entries.indexOf(document.activeElement);
        if (!entries.length)
            return;
        let next;
        if (event.key === 'ArrowDown')
            next = (current + 1) % entries.length;
        if (event.key === 'ArrowUp')
            next = (current - 1 + entries.length) % entries.length;
        if (event.key === 'Home')
            next = 0;
        if (event.key === 'End')
            next = entries.length - 1;
        if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const now = Date.now();
            search = now - searchedAt > 700 ? event.key.toLowerCase() : search + event.key.toLowerCase();
            searchedAt = now;
            const query = [...search].every(char => char === search[0]) ? search[0] : search;
            const ordered = [...entries.slice(current + 1), ...entries.slice(0, current + 1)];
            const found = ordered.find(entry => (entry.getAttribute('aria-label') || entry.textContent || '').trim().toLowerCase().startsWith(query));
            if (found)
                next = entries.indexOf(found);
        }
        if (next !== undefined) {
            event.preventDefault();
            event.stopPropagation();
            focusMenuEntry(entries[next]);
        }
    };
    menu.addEventListener('keydown', keydown);
    return () => menu.removeEventListener('keydown', keydown);
}
/** Viewport placement is shared by framework and native-select adapters. */
export function positionDropdownMenu(anchor, menu) {
    const rect = anchor.getBoundingClientRect(), style = window.getComputedStyle(menu);
    const dimension = style.getPropertyValue('--agentic-menu-edge-gap').trim();
    const edge = parseFloat(dimension) * (dimension.endsWith('rem') ? parseFloat(window.getComputedStyle(document.documentElement).fontSize) : 1) || 8;
    menu.style.width = `max(var(--agentic-menu-min-width), ${rect.width}px)`;
    menu.style.maxWidth = `calc(100vw - ${edge * 2}px)`;
    menu.style.maxHeight = `calc(100dvh - ${edge * 2}px)`;
    const size = menu.getBoundingClientRect(), viewport = window.visualViewport;
    const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const below = rect.bottom + edge, above = rect.top - size.height - edge;
    menu.style.left = `${Math.max(left + edge, Math.min(rect.right - size.width, left + width - size.width - edge))}px`;
    menu.style.top = `${Math.max(top + edge, Math.min(below + size.height <= top + height - edge ? below : above, top + height - size.height - edge))}px`;
}
/** Toolbar-compatible mouse dismissal leaves intercepted pointer gestures inspectable. */
export function bindOutsideDismiss(contains, dismiss, openingGuardMs = 0) {
    const openedAt = Date.now(), pending = new Set();
    const outside = (event) => {
        if (Date.now() - openedAt < openingGuardMs || contains(event))
            return;
        // Wait for the whole gesture dispatch, including later inspection listeners.
        const timer = setTimeout(() => { pending.delete(timer); if (!event.defaultPrevented)
            dismiss(); }, 0);
        pending.add(timer);
    };
    window.addEventListener('mousedown', outside, true);
    return () => {
        window.removeEventListener('mousedown', outside, true);
        pending.forEach(timer => clearTimeout(timer));
        pending.clear();
    };
}
/** One-open coordination, positioning, outside dismissal and focus lifecycle. */
export function bindDropdownPopup(anchor, menu, dismiss) {
    emitDropdownOpen(menu.id);
    const unsubscribe = subscribeDropdownOpen(detail => { if (detail.sourceId !== menu.id)
        dismiss(false); });
    const keyboard = bindMenuKeyboard(menu, dismiss);
    const place = () => { if (!anchor.isConnected || anchor.matches(':disabled'))
        dismiss(false);
    else
        positionDropdownMenu(anchor, menu); };
    const outside = bindOutsideDismiss(event => {
        const route = event.composedPath();
        return route.includes(anchor) || route.includes(menu);
    }, () => dismiss(false));
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    window.visualViewport?.addEventListener('resize', place);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(anchor);
    place();
    focusMenuEntry(menuEntries(menu).find(entry => entry.getAttribute('aria-checked') === 'true') || menuEntries(menu)[0]);
    return () => {
        unsubscribe();
        keyboard();
        observer?.disconnect();
        outside();
        window.removeEventListener('resize', place);
        window.removeEventListener('scroll', place, true);
        window.visualViewport?.removeEventListener('resize', place);
    };
}
