import React from 'react'
import 'agentic-design-system/collection-layout.css'

export type PanelMenuItemProps = {
  children: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  draggable?: boolean
  onDragStart?: React.DragEventHandler<HTMLDivElement>
  onDragEnd?: React.DragEventHandler<HTMLDivElement>
  onPointerDownCapture?: React.PointerEventHandler<HTMLDivElement>
  title?: string
  'aria-label'?: string
}

/** Interactive panel collection item using the shared collection presentation. */
export function PanelMenuItem({ children, onClick, disabled = false, draggable = false,
  onDragStart, onDragEnd, onPointerDownCapture, title, 'aria-label': label }: PanelMenuItemProps) {
  return <div role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled}
    aria-label={label} title={title} className="agentic-collection-item" data-layout="list"
    draggable={!disabled && draggable} onPointerDownCapture={onPointerDownCapture}
    onClick={() => { if (!disabled) onClick?.() }}
    onKeyDown={event => {
      if (!disabled && onClick && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        onClick()
      }
    }}
    onDragStart={event => {
      if (disabled || !draggable) { event.preventDefault(); return }
      onDragStart?.(event)
    }} onDragEnd={onDragEnd}>{children}</div>
}
