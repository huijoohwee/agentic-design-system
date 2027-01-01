import { createColumnResizeHandle } from '../../../site/collection-layout.js'
import React from 'react'
import { SemanticSelect } from '../../react-dropdown/src/index'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/viewer-surface.css'
import '../../../site/collection-layout.css'

export type CodeBlockHeaderProps = {
  language: string
  selector?: {
    value: string
    options: readonly { value: string; label: string }[]
    onChange: (language: string) => void
  }
  actions?: React.ReactNode
  actionsLabel?: string
}

export function CodeBlockHeader({ language, selector, actions, actionsLabel = 'Code block actions' }: CodeBlockHeaderProps) {
  return <header className="agentic-code-header">
    {selector ? <SemanticSelect className="agentic-code-language" aria-label="Code fence language" value={selector.value}
      onClick={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}
      onMouseDown={event => event.stopPropagation()} onValueChange={selector.onChange}>
      {selector.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </SemanticSelect> : <span className="agentic-code-language">{language || 'text'}</span>}
    {actions && <menu className="agentic-code-actions" aria-label={actionsLabel}>{actions}</menu>}
  </header>
}

/** Children can contain syntax-highlighted tokens. Text and tokenization stay with the host. */
export function CodeBlockText({ children, wrap = false }: { children: React.ReactNode; wrap?: boolean }) {
  return <pre className="agentic-code-text" data-wrap={wrap || undefined}>{children}</pre>
}

export function CodeBlock({ children, wrap, ...header }: CodeBlockHeaderProps & { children: React.ReactNode; wrap?: boolean }) {
  return <figure className="agentic-code-frame">
    <CodeBlockHeader {...header} />
    <CodeBlockText wrap={wrap}><code>{children}</code></CodeBlockText>
  </figure>
}

export function TableToolbar({ children, label }: { children: React.ReactNode; label: string }) {
  return <section role="toolbar" aria-label={label} className="agentic-table-toolbar">{children}</section>
}

export function TableColumnHeader({ children, ...props }: Omit<React.ThHTMLAttributes<HTMLTableCellElement>, 'className'>) {
  return <th scope="col" {...props} className="agentic-table-column-header">{children}</th>
}

export type ColumnResizeHandleProps = {
  label: string; width: number; min?: number; max?: number; tabIndex?: number
  /** Reads the real width when a resize starts, for a column that sizes itself. */
  measure?: () => number
  onPreview: (width: number) => void; onCommit: (width: number) => void; onReset?: () => void
}
/** The shared column edge inside a React heading. The heading has to be positioned. */
export function ColumnResizeHandle({ label, width, min, max, tabIndex, ...callbacks }: ColumnResizeHandleProps) {
  const host = React.useRef<HTMLSpanElement>(null), latest = React.useRef(callbacks), first = React.useRef(width)
  const handle = React.useRef<ReturnType<typeof createColumnResizeHandle> | null>(null)
  latest.current = callbacks
  React.useEffect(() => {
    if (!host.current) return
    const made = createColumnResizeHandle(host.current.ownerDocument, { label, width: first.current, min, max, tabIndex,
      onPreview: next => latest.current.onPreview(next), onCommit: next => latest.current.onCommit(next), onReset: () => latest.current.onReset?.() })
    handle.current = made
    host.current.append(made.element)
    return () => { handle.current = null; made.destroy() }
  }, [label, min, max, tabIndex])
  React.useEffect(() => { first.current = width; handle.current?.setWidth(width) }, [width])
  const measure = () => { const now = latest.current.measure?.(); if (now) handle.current?.setWidth(now) }
  return <span ref={host} style={{ display: 'contents' }} onPointerDownCapture={measure} onFocusCapture={measure} />
}
