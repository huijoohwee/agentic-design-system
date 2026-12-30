import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { PANEL_SECTION, recoverSectionFocus, isSectionGroupCollapsed, updateSectionGroup } from '../../../site/panel-section.js'
import { createDesignIcon } from '../../../site/toolbar-icons.js'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/panel-section.css'
import '../../../site/skills-commands.css'
import { DisclosureChevron } from './DisclosureChevron'

const classes = (...values: Array<string | false | undefined>) => values.filter(Boolean).join(' ')
type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

type GroupEntry = { collapsed: boolean; setCollapsed: (value: boolean) => void }
function createPanelDisclosureController() {
  const entries = new Map<string, GroupEntry>(), listeners = new Set<() => void>()
  let version = 0, requested: boolean | undefined
  const notify = () => { version++; listeners.forEach(listener => listener()) }
  return {
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    snapshot: () => version,
    register: (key: string, collapsed: boolean, setCollapsed: (value: boolean) => void) => {
      const entry = { collapsed, setCollapsed }
      entries.set(key, entry); notify()
      if (requested !== undefined && requested !== collapsed) setCollapsed(requested)
      return () => { if (entries.get(key) === entry) { entries.delete(key); notify() } }
    },
    update: (key: string, collapsed: boolean) => {
      const entry = entries.get(key)
      if (entry && entry.collapsed !== collapsed) { entry.collapsed = collapsed; notify() }
    },
    hasSections: () => entries.size > 0,
    allCollapsed: () => entries.size > 0 && [...entries.values()].every(entry => entry.collapsed),
    setAll: (collapsed: boolean) => {
      requested = collapsed
      for (const entry of entries.values()) if (entry.collapsed !== collapsed) entry.setCollapsed(collapsed)
    },
  }
}
type PanelDisclosureController = ReturnType<typeof createPanelDisclosureController>
const PanelDisclosureContext = React.createContext<PanelDisclosureController | null>(null)

/** Track nested sections, including sections mounted after a bulk action. */
export function usePanelDisclosureGroup() {
  const controller = useRef<PanelDisclosureController | null>(null)
  if (!controller.current) controller.current = createPanelDisclosureController()
  const group = controller.current
  useSyncExternalStore(group.subscribe, group.snapshot, group.snapshot)
  const expandAll = useCallback(() => group.setAll(false), [group])
  const collapseAll = useCallback(() => group.setAll(true), [group])
  return { group, allCollapsed: group.allCollapsed(), hasSections: group.hasSections(), expandAll, collapseAll }
}
export function PanelDisclosureGroup({ group, children }: { group: PanelDisclosureController; children: React.ReactNode }) {
  return <PanelDisclosureContext.Provider value={group}>{children}</PanelDisclosureContext.Provider>
}
function useGroupSection(key: string, collapsed: boolean, setCollapsed: (value: boolean) => void) {
  const group = React.useContext(PanelDisclosureContext)
  const latest = useRef({ collapsed, setCollapsed }); latest.current = { collapsed, setCollapsed }
  const apply = useCallback((value: boolean) => latest.current.setCollapsed(value), [])
  useLayoutEffect(() => group?.register(key, latest.current.collapsed, apply), [group, key, apply])
  useLayoutEffect(() => { group?.update(key, collapsed) }, [group, key, collapsed])
}
type PanelTabHeaderProps = Omit<React.HTMLAttributes<HTMLElement>, 'title' | 'children' | 'className'> & {
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  actionsLabel?: string
  headingRef?: React.Ref<HTMLHeadingElement>
}
export function PanelTabHeader({ title, subtitle, actions, actionsLabel, headingRef, ...props }: PanelTabHeaderProps) {
  return <><header {...props} className="agentic-panel-tab-header">
    <h2 className={PANEL_SECTION.title} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>{title}</h2>
    {actions && <div className={PANEL_SECTION.actions} role={actionsLabel ? 'group' : undefined} aria-label={actionsLabel}>{actions}</div>}
  </header>{subtitle && <p className="agentic-panel-tab-subtitle agentic-panel-section-description">{subtitle}</p>}</>
}
export type SettingsSectionHeaderProps = Omit<React.HTMLAttributes<HTMLElement>, 'title' | 'children'> & {
  title: React.ReactNode; actions?: React.ReactNode; ariaLabel?: string; fontClassName?: string
  titleClassName?: string; actionsClassName?: string; stickyHeader?: boolean; headingAs?: HeadingTag
}
export function SettingsSectionHeader({ title, actions, ariaLabel, fontClassName, className,
  titleClassName, actionsClassName, stickyHeader = false, headingAs, ...props }: SettingsSectionHeaderProps) {
  const Title = headingAs ?? 'section'
  return <header {...props} aria-label={ariaLabel ?? props['aria-label']} data-agentic-sticky={stickyHeader}
    className={classes(PANEL_SECTION.header, fontClassName, className)}>
    <Title className={classes(PANEL_SECTION.title, titleClassName)}>{title}</Title>
    {actions != null && <section className={classes(PANEL_SECTION.actions, actionsClassName)}>{actions}</section>}
  </header>
}
function SectionIcon({ name }: { name: 'Link2' }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const host = ref.current
    if (!host) return
    const icon = createDesignIcon(name, host.ownerDocument)
    host.append(icon)
    return () => icon.remove()
  }, [name])
  return <span ref={ref} className="agentic-panel-icon" aria-hidden="true" />
}
type SectionToggleProps = {
  expanded: boolean; onToggle: () => void; controls?: string; children?: React.ReactNode
}
const SectionToggle = React.forwardRef<HTMLButtonElement, SectionToggleProps>(function SectionToggle(
  { expanded, controls, onToggle, children }, trigger,
) {
  const label = children == null ? (expanded ? PANEL_SECTION.collapse : PANEL_SECTION.expand) : undefined
  return <button ref={trigger} type="button" role="button" aria-expanded={expanded} aria-controls={controls}
    aria-label={label} title={label} className={children == null ? 'agentic-heading-action' : 'agentic-panel-section-toggle'}
    onClick={onToggle}>
    {children != null && <span>{children}</span>}<DisclosureChevron expanded={expanded} />
  </button>
})

/** Keep document editing, fragment navigation and folding on separate native targets. */
export function HeadingActions({ headingId, expanded = true, onToggle }: {
  headingId: string; expanded?: boolean; onToggle?: () => void
}) {
  return <span className="agentic-heading-actions" contentEditable={false}
    onClick={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}>
    <a className="agentic-heading-action" href={`#${encodeURIComponent(headingId)}`} aria-label="Permalink" title="Permalink">
      <SectionIcon name="Link2" />
    </a>
    {onToggle && <SectionToggle expanded={expanded} onToggle={onToggle} />}
  </span>
}
export type CollapsibleSectionProps = {
  title: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode
  defaultCollapsed?: boolean; collapsed?: boolean; onToggle?: (collapsed: boolean) => void
  id?: string; className?: string; headerClassName?: string; stickyHeader?: boolean
  stickyOffset?: string; flushTop?: boolean; toolbarAligned?: boolean; headingAs?: HeadingTag
}
/** Mount on first expansion, then retain children and scroll positions until owner unmount. */
export function CollapsibleSection({ title, children, actions, defaultCollapsed = PANEL_SECTION.defaultCollapsed,
  collapsed, onToggle, id, className, headerClassName, stickyHeader = true, stickyOffset, flushTop = false, headingAs,
}: CollapsibleSectionProps) {
  const generatedId = useId(), contentId = id || `section-${generatedId}`
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed)
  const isCollapsed = collapsed ?? innerCollapsed
  useGroupSection(generatedId, isCollapsed, next => {
    if (collapsed === undefined) setInnerCollapsed(next)
    onToggle?.(next)
  })
  const [hasExpanded, setHasExpanded] = useState(!isCollapsed)
  const body = useRef<HTMLElement>(null), trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!isCollapsed) setHasExpanded(true)
    else recoverSectionFocus(body.current, trigger.current)
  }, [isCollapsed])
  const toggle = () => {
    if (isCollapsed === false) recoverSectionFocus(body.current, trigger.current)
    if (collapsed === undefined) setInnerCollapsed(!isCollapsed)
    onToggle?.(!isCollapsed)
  }
  return <section className={classes(PANEL_SECTION.section, className)} data-agentic-flush-top={flushTop}
    style={stickyOffset === undefined ? undefined : { '--agentic-section-offset': stickyOffset } as React.CSSProperties}>
    <SettingsSectionHeader stickyHeader={stickyHeader} className={headerClassName} actions={actions} headingAs={headingAs}
      title={<SectionToggle ref={trigger} expanded={!isCollapsed} controls={contentId} onToggle={toggle}>
        {title}
      </SectionToggle>} />
    <section ref={body} id={contentId} hidden={isCollapsed} className={classes(PANEL_SECTION.body, isCollapsed && 'hidden')}>
      {hasExpanded || !isCollapsed ? children : null}
    </section>
  </section>
}
export type PanelDisclosureProps = Omit<React.DetailsHTMLAttributes<HTMLDetailsElement>, 'title' | 'onToggle' | 'open'> & {
  id: string; title: React.ReactNode; expanded: boolean; onExpandedChange: (expanded: boolean) => void
  summaryClassName?: string; stickyHeader?: boolean
}
/** Native disclosure for content that must be mounted before its first expansion. */
export function PanelDisclosure({ id, title, children, expanded, onExpandedChange, className,
  summaryClassName, stickyHeader = true, ...props }: PanelDisclosureProps) {
  const groupId = useId()
  useGroupSection(groupId, !expanded, next => onExpandedChange(!next))
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (!expanded && ref.current) recoverSectionFocus(ref.current.querySelector(':scope > section'), ref.current.querySelector(':scope > summary'))
  }, [expanded])
  return <details {...props} ref={ref} id={id} data-agentic-section="" data-agentic-sticky={stickyHeader}
    className={classes(PANEL_SECTION.section, className)} open={expanded}
    onToggle={event => { if (event.currentTarget.open !== expanded) onExpandedChange(event.currentTarget.open) }}>
    <summary data-agentic-sticky={stickyHeader} className={classes(PANEL_SECTION.header, 'agentic-panel-disclosure-summary', summaryClassName)}>
      <div className={classes(PANEL_SECTION.title, 'agentic-panel-section-toggle')}>
        {typeof title === 'string' || typeof title === 'number' ? <span>{title}</span> : title}
        <DisclosureChevron expanded={expanded} />
      </div>
    </summary>
    <section className={PANEL_SECTION.body}>{children}</section>
  </details>
}
export const PanelScrollRegion = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(function PanelScrollRegion({ className, ...props }, ref) {
  return <section tabIndex={0} {...props} ref={ref} className={classes(PANEL_SECTION.scroll, className)} />
})
export function useCollapsibleSectionGroup(visibleKeys: readonly string[]) {
  const [collapsedKeys, setCollapsedKeys] = useState<ReadonlySet<string>>(() => new Set())
  const allCollapsed = isSectionGroupCollapsed(visibleKeys, collapsedKeys)
  const expandAll = useCallback(() => setCollapsedKeys(previous => previous.size ? new Set<string>() : previous), [])
  const collapseAll = useCallback(() => setCollapsedKeys(previous => {
    const next = new Set(visibleKeys)
    return next.size === previous.size && isSectionGroupCollapsed(visibleKeys, previous) ? previous : next
  }), [visibleKeys])
  const setCollapsed = useCallback((key: string, value: boolean) => setCollapsedKeys(previous => updateSectionGroup(previous, key, value)), [])
  return { allCollapsed, expandAll, collapseAll, collapsedKeys, setCollapsed, setCollapsedKeys }
}
export type ExpandCollapseAllButtonProps = {
  allCollapsed: boolean; onExpandAll?: () => void; onCollapseAll?: () => void
  titleExpand?: string; titleCollapse?: string
}
export function ExpandCollapseAllButton({ allCollapsed, onExpandAll, onCollapseAll,
  titleExpand = PANEL_SECTION.expandAll, titleCollapse = PANEL_SECTION.collapseAll }: ExpandCollapseAllButtonProps) {
  const label = allCollapsed ? titleExpand : titleCollapse
  return <button type="button" className="agentic-toolbar-item agentic-panel-expand-collapse-all" title={label} aria-label={label}
    data-icon-only="" data-collapsed={allCollapsed} disabled={allCollapsed ? !onExpandAll : !onCollapseAll} onClick={allCollapsed ? onExpandAll : onCollapseAll}>
    <DisclosureChevron expanded={!allCollapsed} multiple />
  </button>
}
