import { createElement, type ReactElement, type ReactNode } from 'react'
import { CollectionCardPreview, type CollectionCardPreviewProps } from 'agentic-design-system/react/panels'
import { createWidgetCardRenderer, type WidgetCardLayout } from '../../../site/widget-card.js'
import 'agentic-design-system/profile.css'
import 'agentic-design-system/inline-chip.css'
import 'agentic-design-system/widget-card.css'

export { WIDGET_CARD_CLASSES, WIDGET_CARD_LAYOUTS } from '../../../site/widget-card.js'
export type { WidgetCardLayout } from '../../../site/widget-card.js'

const renderer = createWidgetCardRenderer<ReactNode, ReactElement>((tag, props, ...children) => createElement(tag, props, ...children))
export const { WidgetCardHeader, WidgetCardChoices } = renderer

export type WidgetCardPreviewProps = Omit<CollectionCardPreviewProps, 'children'> & { layout: WidgetCardLayout }

/** A titled picture of one layout, for a palette or a list of card types. */
export function WidgetCardPreview({ layout, ...frame }: WidgetCardPreviewProps) {
  return createElement(CollectionCardPreview, { ...frame, children: createElement(renderer.WidgetCardDrawing, { layout }) })
}
