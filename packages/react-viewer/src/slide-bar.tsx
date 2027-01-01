import React from 'react'
import { createSlideBar, type SlideBarOptions, type SlideBarSlide } from '../../../site/slide-deck.js'
import '../../../site/slide-deck.css'

export type SlideBarProps = SlideBarOptions & { slides: readonly SlideBarSlide[]; current: number; back?: boolean; forward?: boolean }
/** The shared slide bar in a React page. The native bar draws it, so both stay the same. */
export function SlideBar({ slides, current, back = false, forward = false, label, actions, settings, ...callbacks }: SlideBarProps) {
  const host = React.useRef<HTMLDivElement>(null), bar = React.useRef<ReturnType<typeof createSlideBar> | null>(null), latest = React.useRef(callbacks)
  latest.current = callbacks
  const acts = Boolean(callbacks.onAction), sets = Boolean(callbacks.onSetting), noted = Boolean(callbacks.onNotes)
  React.useLayoutEffect(() => {
    const parent = host.current
    if (!parent) return
    const made = createSlideBar(parent.ownerDocument, { label, actions, settings, onSelect: index => latest.current.onSelect(index),
      ...(acts ? { onAction: (action, index) => latest.current.onAction?.(action, index) } : {}), ...(sets ? { onSetting: (key, value, index) => latest.current.onSetting?.(key, value, index) } : {}),
      ...(noted ? { onNotes: (notes, index) => latest.current.onNotes?.(notes, index) } : {}) })
    bar.current = made
    parent.append(made.element)
    return () => { bar.current = null; made.element.remove() }
  }, [label, actions, settings, acts, sets, noted])
  React.useLayoutEffect(() => { bar.current?.update({ slides, current, back, forward }) }, [slides, current, back, forward, label, actions, settings, acts, sets, noted])
  return <div ref={host} style={{ display: 'contents' }} />
}
export type { SlideAction, SlideBarSlide, SlideSetting } from '../../../site/slide-deck.js'
