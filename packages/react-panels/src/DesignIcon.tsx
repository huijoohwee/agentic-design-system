import React from 'react'
import iconLibrary from '../../../site/icons.json' with { type: 'json' }
import { createDesignIcon } from '../../../site/toolbar-icons.js'

export type DesignIconName = keyof typeof iconLibrary.icons

export function DesignIcon({ name }: { name: DesignIconName }) {
  const host = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const element = host.current
    if (element) element.replaceChildren(createDesignIcon(name, element.ownerDocument))
  }, [name])
  return <span ref={host} aria-hidden="true" className="agentic-dialog-icon" />
}

