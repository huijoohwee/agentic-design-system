import { cloneElement, createElement, forwardRef, isValidElement, useLayoutEffect, useRef, type ReactElement, type ReactNode, type Ref } from 'react'
import { createDashboardRenderer, type LayoutProps, type CardGridProps, type Card, type PrimitiveProps } from '../../../site/dashboard.mjs'
import { mountDisclosureChevron } from '../../../site/toolbar-icons.js'
import 'agentic-design-system/profile.css'
import 'agentic-design-system/collection-layout.css'
import 'agentic-design-system/panels.css'

export type { DashboardCardAccent, PrimitiveProps } from '../../../site/dashboard.mjs'
export type DashboardCanvasLayoutProps = LayoutProps<ReactNode>
export type DashboardCard = Card<ReactNode>
export type DashboardCardGridProps = CardGridProps<ReactNode>
const renderer = createDashboardRenderer<ReactNode, ReactElement>((tag, props, ...children) => createElement(tag, props, ...children))
export const { DashboardCanvasLayout, DashboardCardGrid } = renderer

/** Disclosure reuses the floating panel surface, header, and body. Callers cannot restyle that chrome. */
export const DashboardPrimitive = forwardRef<HTMLElement, PrimitiveProps<ReactNode>>(function DashboardPrimitive(props, ref) {
  const host = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (props.kind === 'disclosure') mountDisclosureChevron(host.current)
  })
  const rendered = renderer.DashboardPrimitive(props)
  if (!isValidElement(rendered)) return rendered
  const hostProps: { ref: Ref<HTMLElement> } = {
    ref: (node: HTMLElement | null) => {
      host.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
  }
  return cloneElement(rendered as ReactElement<{ ref?: Ref<HTMLElement> }>, hostProps)
})
