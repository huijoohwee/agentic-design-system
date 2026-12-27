import React from 'react'
import { createUsageNotes, type UsageNotesProps } from '../../../site/usage-notes.js'
import '../../../site/vendor/shared-ui-profile.css'
import '../../../site/toolbar.css'
import '../../../site/usage-notes.css'

export type { UsageNotesProps }
const useLayout = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

export function UsageNotes(props: UsageNotesProps) {
  const host = React.useRef<HTMLSpanElement>(null)
  const signature = JSON.stringify(props)
  useLayout(() => {
    const node = host.current!
    const trigger = createUsageNotes(props, node.ownerDocument)
    node.append(trigger)
    return () => {
      trigger.remove()
    }
  }, [signature])
  return <span ref={host} />
}
