import React from 'react'
import type { FloatingPanelShellProps as CanonicalFloatingPanelShellProps } from '../../../site/floating-panel-contract'
import { PanelControlGroup } from './PanelControlGroup'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/toolbar.css'
import '../../../site/floating-panel.css'

const RESERVED_DATA_ATTRIBUTES = new Set([
  'data-agentic-floating-panel-placement',
  'data-agentic-base-panel-layer',
  'data-agentic-base-floating-panel',
  'data-agentic-base-panel-minimized',
  'data-agentic-base-panel-kind',
  'data-agentic-base-row-height',
  'data-agentic-base-field-line',
  'data-selection-target',
])

function assertProductDataAttributes(attributes: Readonly<Record<string, string>> | undefined): void {
  for (const [name, value] of Object.entries(attributes ?? {})) {
    if (!/^data-[a-z][a-z0-9-]*$/u.test(name) || RESERVED_DATA_ATTRIBUTES.has(name) || typeof value !== 'string') {
      throw new TypeError(`Invalid or reserved panel data attribute: ${name}`)
    }
  }
}

type RootGeometry = NonNullable<CanonicalFloatingPanelShellProps['rootStyle']>
type PanelGeometry = NonNullable<CanonicalFloatingPanelShellProps['panelStyle']>

/** Consumers may position the shared shell but cannot replace its canonical size or visuals. */
export type FloatingPanelShellProps = Omit<CanonicalFloatingPanelShellProps, 'rootStyle' | 'panelStyle'> & {
  rootStyle?: RootGeometry
  panelStyle?: PanelGeometry
  theme?: 'system' | 'light' | 'dark'
  onMinimizedChange?: (minimized: boolean) => void
  onClose?: () => void
  onHeaderClick?: React.MouseEventHandler<HTMLElement>
  onHeaderDoubleClick?: React.MouseEventHandler<HTMLElement>
}

/** One Design System shell for MainPanel, FloatingPanel, and BottomPanel content. */
export const FloatingPanelShell = React.forwardRef<HTMLElement, FloatingPanelShellProps>(function FloatingPanelShell({
  panelKind = 'floating', rootPlacement = 'flow', rootStyle, panelStyle, theme = 'inherit', ariaLabel = 'Floating panel', minimized = false,
  pinned = true, rowHeight, fieldLine, onHeaderPointerDown, onPointerDownCapture, onFocusCapture,
  onMinimizedChange, onClose, onHeaderClick, onHeaderDoubleClick, panelLayer, selectionTarget, selected = false, dataAttributes, header, children,
}, ref) {
  assertProductDataAttributes(dataAttributes)
  const kindClasses = panelKind === 'main'
    ? ['agentic-panel-main', minimized ? 'agentic-panel-main--collapsed' : 'agentic-panel-main--open']
    : panelKind === 'bottom'
      ? ['agentic-panel-bottom', minimized ? 'agentic-panel-bottom--collapsed' : '']
      : []
  const panelClasses = [
    'agentic-base-floating-panel', 'agentic-form-controls', ...kindClasses,
    selected ? 'agentic-selection-outline' : '',
  ].filter(Boolean).join(' ')
  return <section className="agentic-base-floating-panel-root" style={{ ...rootStyle, colorScheme: theme === 'system' ? 'light dark' : theme }}
    data-agentic-floating-panel-placement={rootPlacement === 'flow' ? undefined : rootPlacement}
    data-agentic-base-panel-layer={panelLayer} onPointerDownCapture={onPointerDownCapture} onFocusCapture={onFocusCapture}>
    <aside {...dataAttributes} ref={ref} className={panelClasses} style={panelStyle} aria-label={ariaLabel}
      data-agentic-base-floating-panel="true" data-agentic-base-panel-minimized={minimized ? 'true' : undefined}
      data-agentic-base-panel-kind={panelKind}
      data-selection-target={selectionTarget}
      data-agentic-base-row-height={rowHeight} data-agentic-base-field-line={fieldLine}>
      <section className={['agentic-base-floating-panel-inner', minimized ? '' : 'agentic-base-floating-panel-expanded'].filter(Boolean).join(' ')}>
        <header className={['agentic-panel-header', 'agentic-base-floating-panel-header', !pinned ? 'agentic-base-floating-panel-draggable' : ''].filter(Boolean).join(' ')}
          onClick={onHeaderClick} onDoubleClick={onHeaderDoubleClick} onPointerDown={onHeaderPointerDown}>
          {header}
          {(onClose || onMinimizedChange) && <PanelControlGroup actions={{
            ...(onClose ? { close: onClose } : {}),
            ...(onMinimizedChange ? {
              minimize: () => onMinimizedChange(true),
              restore: () => onMinimizedChange(false),
            } : {}),
          }} minimized={minimized} />}
        </header>
        {minimized ? null : <div className="agentic-panel-body">{children}</div>}
      </section>
    </aside>
  </section>
})
