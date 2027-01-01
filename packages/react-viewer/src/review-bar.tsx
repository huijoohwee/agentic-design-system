import React from 'react'
import { createReviewBar, type ReviewBarOptions, type ReviewChange } from '../../../site/document-review.js'
import '../../../site/document-review.css'

export type ReviewBarProps = ReviewBarOptions & { changes: readonly ReviewChange[]; tracking?: boolean }
/** The shared review bar in a React page. The native bar draws it, so both stay the same. */
export function ReviewBar({ changes, tracking, label, onTrack, ...callbacks }: ReviewBarProps) {
  const host = React.useRef<HTMLDivElement>(null), bar = React.useRef<ReturnType<typeof createReviewBar> | null>(null), latest = React.useRef({ ...callbacks, onTrack })
  latest.current = { ...callbacks, onTrack }
  const canTrack = Boolean(onTrack)
  React.useLayoutEffect(() => {
    const parent = host.current
    if (!parent) return
    const made = createReviewBar(parent.ownerDocument, { label, onSettle: (decision, index) => latest.current.onSettle(decision, index), onSelect: index => latest.current.onSelect?.(index),
      ...(canTrack ? { onTrack: (next: boolean) => latest.current.onTrack?.(next) } : {}) })
    bar.current = made
    parent.append(made.element)
    return () => { bar.current = null; made.element.remove() }
  }, [label, canTrack])
  React.useLayoutEffect(() => { bar.current?.update({ changes, tracking }) }, [changes, tracking, label, canTrack])
  return <div ref={host} style={{ display: 'contents' }} />
}
export { describeChange, showReviewChange } from '../../../site/document-review.js'
export type { ReviewChange } from '../../../site/document-review.js'
