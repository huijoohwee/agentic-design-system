import React from 'react'
import { createDesignIcon } from '../../../site/toolbar-icons.js'

/** The same square disclosure affordance is used in panels, trees and bulk actions. */
export function DisclosureChevron({ expanded, direction = 'down', multiple = false }: {
  expanded: boolean; direction?: 'down' | 'start'; multiple?: boolean
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const host = ref.current
    if (!host) return
    const icon = createDesignIcon(multiple ? 'ChevronsDown' : 'ChevronDown', host.ownerDocument)
    icon.classList.add('agentic-disclosure-chevron')
    host.replaceChildren(icon)
  }, [multiple])
  return <span ref={ref} className="agentic-disclosure-control" data-expanded={expanded}
    data-direction={direction} aria-hidden="true" />
}
