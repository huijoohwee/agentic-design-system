import React from 'react'
import { DIALOG } from '../../../site/dialog-shell.js'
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
  return <dialog ref={dialog} className={DIALOG.shell} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}
    onPointerDown={event => event.stopPropagation()}>
    <header className={DIALOG.header}>
      <h2 id={titleId} className={DIALOG.title}>{title}</h2>
      <PanelControlButton control="close" onAction={onClose} />
    </header>
    <section className={DIALOG.content}>{children}</section>
    {footer != null && <footer className={DIALOG.footer}>{footer}</footer>}
  </dialog>
}
