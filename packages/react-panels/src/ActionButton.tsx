import React from 'react'
import type { ActionTone } from '../../../site/action.js'
import { DesignIcon, type DesignIconName } from './DesignIcon'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/action.css'

export type { ActionTone }
export type ActionButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'className' | 'style' | 'children'> & {
  icon?: DesignIconName
  tone?: ActionTone
  type?: 'button' | 'submit'
  /** Work this button started. The label and focus stay, and more presses do nothing until it ends. */
  busy?: boolean
  children: React.ReactNode
}

/** One labelled button for dialogs, forms, notices and empty regions. */
export const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(function ActionButton({
  icon, tone = 'default', type = 'button', busy = false, onClick, children, ...props
}, ref) {
  return <button {...props} ref={ref} type={type} className="agentic-action" data-tone={tone}
    aria-busy={busy || undefined} aria-disabled={busy || props['aria-disabled']}
    onClick={event => {
      if (busy) { event.preventDefault(); event.stopPropagation(); return }
      onClick?.(event)
    }}>
    {icon && <DesignIcon name={icon} />}
    <span>{children}</span>
  </button>
})
