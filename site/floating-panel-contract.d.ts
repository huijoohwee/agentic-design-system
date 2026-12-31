import type * as React from 'react'

export type FloatingPanelRootPlacement = 'flow' | 'dock' | 'viewport-overlay'
export type FloatingPanelKind = 'main' | 'floating' | 'bottom'
/** Phone bottom sheet position below 768px, set as data-agentic-sheet-position on .agentic-panel-bottom-dock. */
export type FloatingPanelSheetPosition = 'collapsed' | 'half' | 'full'

/** Geometry only; visual properties stay owned by the central FloatingPanel stylesheet. */
export type FloatingPanelPanelStyle = Pick<React.CSSProperties,
  | 'position' | 'inset' | 'insetBlock' | 'insetInline' | 'insetBlockStart' | 'insetInlineEnd'
  | 'top' | 'right' | 'bottom' | 'left' | 'width' | 'height' | 'minWidth' | 'minHeight'
  | 'maxWidth' | 'maxHeight' | 'zIndex'
>

/** The shell accepts geometry and placement only; visuals come from the shared UI profile. */
export type FloatingPanelRootStyle = FloatingPanelPanelStyle

export interface FloatingPanelShellProps {
  panelKind?: FloatingPanelKind
  rootPlacement?: FloatingPanelRootPlacement
  /** Total viewport inset consumed by host chrome; shared placement and height use the same value. */
  viewportBlockStartOffset?: React.CSSProperties['insetBlockStart']
  rootStyle?: FloatingPanelRootStyle
  panelStyle?: FloatingPanelPanelStyle
  ariaLabel?: string
  /** Product-owned unique name for this instance when it should be annotation-selectable. */
  selectionTarget?: string
  /** Product state rendered with the shared selection outline. */
  selected?: boolean
  /** Product metadata only. Design System state and layout attributes are reserved. */
  dataAttributes?: Readonly<Record<`data-${string}`, string>>
  minimized?: boolean
  pinned?: boolean
  rowHeight?: string
  fieldLine?: string
  onPointerDownCapture?: React.PointerEventHandler<HTMLElement>
  onFocusCapture?: React.FocusEventHandler<HTMLElement>
  panelLayer?: string
  onHeaderPointerDown?: React.PointerEventHandler<HTMLElement>
  header: React.ReactNode
  children: React.ReactNode
}

export interface FloatingPanelCloseButtonProps {
  onClose: () => void
  disabled?: boolean
}

export type PanelControlName = 'search' | 'pin' | 'apply' | 'reset' | 'minimize' | 'restore' | 'close'

export interface FloatingPanelTabsProps extends Omit<React.HTMLAttributes<HTMLElement>,
  'aria-label' | 'aria-orientation' | 'className' | 'children' | 'onKeyDown' | 'onSelect' | 'role' | 'style'> {
  label: string
  activeKey: string
  onSelect: (tabKey: string) => void
  children: React.ReactNode
}

export interface FloatingPanelTabProps {
  tabKey: string
  label: string
  id?: string
  ariaControls?: string
  disabled?: boolean
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>
  dataAttributes?: Readonly<Record<`data-${string}`, string>>
}
