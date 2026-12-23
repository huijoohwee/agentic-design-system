import React from 'react'
import { DesignIcon } from './DesignIcon'
import { indexTreeRows, treeGuideSegments, sourceTreeFileIcon, type TreeRowIdentity } from '../../../site/source-explorer.js'
import { menuOptionClassName } from '../../../site/dropdown-menu.js'
import { DisclosureChevron } from './DisclosureChevron'

const TreeContext = React.createContext({ index: indexTreeRows([]), targets: [] as string[], hover: (_key: string | null) => {}, setFocusKey: (_key: string | null) => {} })

export function TreeScope({ rows, selectedKey, children }: { rows: readonly TreeRowIdentity[]; selectedKey?: string | null; children: React.ReactNode }) {
  const [hoverKey, hover] = React.useState<string | null>(null)
  const [focusKey, setFocusKey] = React.useState<string | null>(null)
  const index = React.useMemo(() => indexTreeRows(rows), [rows])
  const targets = React.useMemo(() => [selectedKey, hoverKey, focusKey].filter((key): key is string => !!key), [selectedKey, hoverKey, focusKey])
  const value = React.useMemo(() => ({ index, targets, hover, setFocusKey }), [index, targets])
  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>
}

export function TreeRow({ rowKey, label, onSelectAncestor, children, ...events }: {
  rowKey: string; label: string; onSelectAncestor?: (key: string) => void; children: React.ReactNode
} & Pick<React.HTMLAttributes<HTMLElement>, 'onDragOver' | 'onDragLeave' | 'onDrop'>) {
  const { index, targets, hover, setFocusKey } = React.useContext(TreeContext)
  const row = index.get(rowKey)
  if (!row) return null
  return <section {...events} className="agentic-tree-row" aria-label={label} data-directory-tree-path={rowKey}
    style={{ '--agentic-tree-depth': row.depth } as React.CSSProperties}
    onPointerEnter={() => hover(rowKey)} onPointerLeave={() => hover(null)}
    onFocusCapture={() => setFocusKey(rowKey)} onBlurCapture={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocusKey(null)
    }}>
    {treeGuideSegments(index, rowKey, targets).map(ancestor => <button key={ancestor.key} type="button"
      className="agentic-tree-guide" tabIndex={-1} aria-label={`Select ancestor ${ancestor.key} from hierarchy guide`}
      style={{ '--agentic-tree-guide-depth': ancestor.depth } as React.CSSProperties} onClick={() => onSelectAncestor?.(ancestor.key)}>
      <span role="img" aria-label={`Hierarchy guide for ${ancestor.key}`} />
    </button>)}
    {children}
  </section>
}

export function TreeChevron({ expanded }: { expanded: boolean }) {
  return <DisclosureChevron expanded={expanded} direction="start" />
}

export function TreeSlot({ children }: { children: React.ReactNode }) {
  return <span className="agentic-tree-slot" aria-hidden="true">{children}</span>
}

export function TreeSectionHeader({ title, expanded, onToggle, actions, sticky = true }: {
  title: string; expanded: boolean; onToggle: () => void; actions?: React.ReactNode; sticky?: boolean
}) {
  return <header className={`agentic-tree-section-header${sticky ? ' agentic-sticky-header' : ''}`}
    aria-label={`${title} header`} data-agentic-sticky={sticky}>
    <button type="button" className="agentic-tree-section-toggle" aria-expanded={expanded} onClick={onToggle}>
      <TreeSlot><TreeChevron expanded={expanded} /></TreeSlot>
      <span className="agentic-tree-section-label">{title}</span>
    </button>
    {actions && <nav className="agentic-tree-section-actions" aria-label={`${title} actions`}>{actions}</nav>}
  </header>
}

export function TreeAction({ children, ...props }: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style' | 'type'>) {
  return <button {...props} type="button" className="agentic-tree-action">{children}</button>
}

export function TreeDisclosure({ name, expanded, onToggle, kind = 'folder' }: {
  name: string; expanded: boolean; onToggle: () => void; kind?: 'folder' | 'heading'
}) {
  return <button type="button" className="agentic-tree-slot agentic-tree-disclosure" aria-expanded={expanded}
    aria-label={`${expanded ? 'Collapse' : 'Expand'} ${kind} ${name}`} onClick={onToggle}>
    <TreeChevron expanded={expanded} />
  </button>
}

export function TreeFileButton({ name, selected, onSelect, onContextMenu, icon, title }: {
  name: string; selected: boolean; onSelect: () => void; onContextMenu?: React.MouseEventHandler<HTMLButtonElement>
  icon?: React.ReactNode; title?: string
}) {
  return <button type="button" className="agentic-tree-slot agentic-tree-disclosure" aria-label={`Select file ${name}`}
    aria-pressed={selected} title={title} onClick={onSelect} onContextMenu={onContextMenu}>
    {icon ?? <DesignIcon name={sourceTreeFileIcon(name)} />}
  </button>
}

export const TreeLabel = React.forwardRef<HTMLButtonElement, Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'style' | 'type'>>(
  function TreeLabel(props, ref) {
    return <button {...props} ref={ref} type="button" className={`agentic-tree-label ${menuOptionClassName(false)}`}
      data-selected={props['aria-current'] === 'page' || props['aria-selected'] === true || props['aria-selected'] === 'true' || undefined} />
  },
)

export { DesignIcon } from './DesignIcon'
