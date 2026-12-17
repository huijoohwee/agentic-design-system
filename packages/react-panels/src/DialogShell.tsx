import React from 'react'
import iconLibrary from '../../../site/icons.json' with { type: 'json' }
import { createDesignIcon } from '../../../site/toolbar-icons.js'
import { PanelControlButton } from './PanelControlButton'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/floating-panel.css'
import '../../../site/dialog-shell.css'

export type DesignIconName = keyof typeof iconLibrary.icons

export function DesignIcon({ name }: { name: DesignIconName }) {
  const host = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const element = host.current
    if (element) element.replaceChildren(createDesignIcon(name, element.ownerDocument))
  }, [name])
  return <span ref={host} aria-hidden="true" className="agentic-dialog-icon" />
}

export type DialogActionTone = 'default' | 'destructive'
export type DialogActionButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'className' | 'style' | 'children'
> & { icon: DesignIconName; tone?: DialogActionTone; children: React.ReactNode }

export function DialogActionButton({ icon, tone = 'default', children, ...props }: DialogActionButtonProps) {
  return <button {...props} type="button" className="agentic-dialog-action" data-tone={tone}>
    <DesignIcon name={icon} />
    <span>{children}</span>
  </button>
}

export type DialogShellProps = {
  open: boolean
  title: React.ReactNode
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
}

export function DialogShell({ open, title, onClose, children, footer }: DialogShellProps) {
  const dialog = React.useRef<HTMLDialogElement>(null)
  const titleId = React.useId()
  React.useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) {
      if (typeof element.showModal === 'function') element.showModal()
      else element.setAttribute('open', '')
    } else if (!open && element.open) element.close()
    return () => { if (element.open) element.close() }
  }, [open])
  return <dialog ref={dialog} className="agentic-dialog-shell" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}
    onPointerDown={event => event.stopPropagation()}>
    <header className="agentic-dialog-shell__header">
      <h2 id={titleId} className="agentic-dialog-shell__title">{title}</h2>
      <PanelControlButton control="close" onAction={onClose} />
    </header>
    <section className="agentic-dialog-shell__content">{children}</section>
    {footer != null && <footer className="agentic-dialog-shell__footer">{footer}</footer>}
  </dialog>
}
