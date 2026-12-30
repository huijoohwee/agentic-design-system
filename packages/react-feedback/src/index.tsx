import React from 'react'
import { NOTICE_ICONS, noticeRole, type NoticeIntent, type RegionState } from '../../../site/feedback.js'
import { DesignIcon, type DesignIconName } from '../../react-panels/src/DesignIcon'
import { PanelControlButton } from '../../react-panels/src/PanelControlButton'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/feedback.css'

export type { NoticeIntent, RegionState }
export type NoticeProps = {
  children: React.ReactNode
  title?: React.ReactNode
  intent?: NoticeIntent
  /** `ActionButton` elements. */
  actions?: React.ReactNode
  busy?: boolean
  onDismiss?: () => void
}

/** A lasting message beside the content it is about. For news from elsewhere on the page, call `notify`. */
export function Notice({ children, title, intent = 'neutral', actions, busy = false, onDismiss }: NoticeProps) {
  return <section className="agentic-notice" data-intent={intent} role={noticeRole(intent)}>
    {busy ? <span className="agentic-busy" /> : <DesignIcon name={NOTICE_ICONS[intent] as DesignIconName} />}
    <div className="agentic-notice-body">
      {title != null && <p className="agentic-notice-title">{title}</p>}
      <p>{children}</p>
      {actions != null && <div className="agentic-notice-actions">{actions}</div>}
    </div>
    {onDismiss && <PanelControlButton control="close" onAction={onDismiss} />}
  </section>
}

export type RegionMessageProps = {
  state: RegionState
  title: React.ReactNode
  detail?: React.ReactNode
  /** Shown for an empty region. Loading and errors have their own marks. */
  icon?: DesignIconName
  /** One `ActionButton` element. */
  action?: React.ReactNode
  /** Placeholder lines to show while loading. */
  lines?: number
}

/** Stands in for content that is loading, missing or failed. */
export function RegionMessage({ state, title, detail, icon, action, lines = 0 }: RegionMessageProps) {
  const glyph = state === 'error' ? NOTICE_ICONS.danger as DesignIconName : state === 'empty' ? icon : undefined
  return <div className="agentic-region-message" data-state={state} role={state === 'error' ? 'alert' : 'status'}>
    {glyph && <DesignIcon name={glyph} />}
    <p className={`agentic-region-message-title${state === 'loading' ? ' agentic-busy' : ''}`}>{title}</p>
    {detail != null && <p>{detail}</p>}
    {action}
    {state === 'loading' && lines > 0 && <Placeholder lines={lines} />}
  </div>
}

/** Shapes that hold the place of text. They say nothing, so put words about the wait beside them. */
export function Placeholder({ lines = 3 }: { lines?: number }) {
  return <div className="agentic-placeholder" aria-hidden="true">{Array.from({ length: lines }, (_, line) => <span key={line} />)}</div>
}
