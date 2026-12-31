import React from 'react'
import { PanelControlButton } from './PanelControlButton'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/floating-panel.css'
import '../../../site/dialog-shell.css'

export { DesignIcon } from './DesignIcon'
export type { DesignIconName } from './DesignIcon'

/** Graph imports the action by this name. It is the same button; do not add another alias. */
export { ActionButton as DialogActionButton } from './ActionButton'
export type { ActionButtonProps as DialogActionButtonProps, ActionTone as DialogActionTone } from './ActionButton'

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
