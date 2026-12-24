import React from 'react'
import { DesignIcon } from './DesignIcon'
import { indexTreeRows, treeGuideSegments, sourceTreeFileIcon, type TreeRowIdentity } from '../../../site/source-explorer.js'
import { menuOptionClassName } from '../../../site/dropdown-menu.js'
import { DisclosureChevron } from './DisclosureChevron'

type TreeContextValue = {
  index: ReturnType<typeof indexTreeRows>
  activeKey: string | null
  selectedKey: string | null
  setHoveredKey: React.Dispatch<React.SetStateAction<string | null>>
  setFocusedKey: React.Dispatch<React.SetStateAction<string | null>>
}

const TreeContext = React.createContext<TreeContextValue>({
  index: indexTreeRows([]),
  activeKey: null,
  selectedKey: null,
  setHoveredKey: () => undefined,
  setFocusedKey: () => undefined,
})

export function TreeScope({ rows, selectedKey, children }: { rows: readonly TreeRowIdentity[]; selectedKey?: string | null; children: React.ReactNode }) {
  const index = React.useMemo(() => indexTreeRows(rows), [rows])
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null)
  const [focusedKey, setFocusedKey] = React.useState<string | null>(null)
  const activeKey = (hoveredKey && index.has(hoveredKey) ? hoveredKey : null)
    ?? (focusedKey && index.has(focusedKey) ? focusedKey : null)

  const value = React.useMemo(() => ({ index, activeKey, selectedKey: selectedKey ?? null, setHoveredKey, setFocusedKey }), [index, activeKey, selectedKey])
  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>
}

export function TreeRow({ rowKey, label, onSelectAncestor, children, ...events }: {
  rowKey: string; label: string; onSelectAncestor?: (key: string) => void; children: React.ReactNode
} & Pick<React.HTMLAttributes<HTMLElement>, 'onDragOver' | 'onDragLeave' | 'onDrop'>) {
  const { index, activeKey, selectedKey, setHoveredKey, setFocusedKey } = React.useContext(TreeContext)
  const row = index.get(rowKey)
  if (!row) return null
  return <section {...events} className="agentic-tree-row" aria-label={label} data-directory-tree-path={rowKey}
    onMouseEnter={() => setHoveredKey(rowKey)}
    onMouseLeave={() => setHoveredKey(current => current === rowKey ? null : current)}
    onFocusCapture={() => setFocusedKey(rowKey)}
    onBlurCapture={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null))
        setFocusedKey(current => current === rowKey ? null : current)
    }}
    style={{ '--agentic-tree-depth': row.depth } as React.CSSProperties}>
    {treeGuideSegments(index, rowKey, activeKey, selectedKey).map(ancestor => <button key={ancestor.key} type="button"
      className="agentic-tree-guide" data-shape={ancestor.shape} data-first={ancestor.first || undefined}
      tabIndex={-1} aria-label={`Select ancestor ${ancestor.key} from hierarchy guide`}
      style={{ '--agentic-tree-guide-depth': ancestor.depth } as React.CSSProperties} onClick={() => onSelectAncestor?.(ancestor.key)}>
      {(['hover', 'selected'] as const).map(state => {
        const shape = state === 'selected' ? ancestor.selectedShape : ancestor.hoverShape
        return <span key={state} className="agentic-tree-guide-line" data-state={state}
          data-shape={shape} hidden={!shape} aria-hidden="true" />
      })}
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
