/// <reference path="./design-system-runtime.d.ts" />

export { FloatingPanelShell } from './FloatingPanelShell'
export type { FloatingPanelShellProps } from './FloatingPanelShell'
export { FloatingPanelCloseButton } from './FloatingPanelCloseButton'
export type { FloatingPanelCloseButtonProps } from './FloatingPanelCloseButton'
export { FloatingPanelTabs, FloatingPanelTab } from './FloatingPanelTabs'
export type { FloatingPanelTabsProps, FloatingPanelTabProps } from '../../../site/floating-panel-contract'
export { PanelControlButton } from './PanelControlButton'
export type { PanelControlButtonProps } from './PanelControlButton'
export { PanelControlGroup } from './PanelControlGroup'
export type { PanelControlGroupProps, PanelControlActions, PanelControlDisabledState } from './PanelControlGroup'
export { ActionButton } from './ActionButton'
export type { ActionButtonProps, ActionTone } from './ActionButton'
export { DialogShell, DialogActionButton, DesignIcon } from './DialogShell'
export type { DialogShellProps, DialogActionButtonProps, DialogActionTone, DesignIconName } from './DialogShell'

export { PanelTabHeader, HeadingActions, SettingsSectionHeader, CollapsibleSection, PanelDisclosure, PanelScrollRegion, ExpandCollapseAllButton, useCollapsibleSectionGroup, PanelDisclosureGroup, usePanelDisclosureGroup } from './PanelSection'
export type { SettingsSectionHeaderProps, CollapsibleSectionProps, PanelDisclosureProps, ExpandCollapseAllButtonProps } from './PanelSection'

export { CanvasToolIcon, canvasTools, WebAppActionIcon, webAppActions } from './CanvasToolIcon'
export type { CanvasToolId, WebAppActionId } from './CanvasToolIcon'

export { PanelMenuItem } from './PanelMenuItem'
export type { PanelMenuItemProps } from './PanelMenuItem'

export { TreeScope, TreeRow, TreeChevron, TreeSlot, TreeDisclosure, TreeFileButton, TreeLabel } from './TreeControls'


import React from 'react'
import 'agentic-design-system/collection-layout.css'

type PreviewAttributes = Pick<React.HTMLAttributes<HTMLElement>, 'id' | 'aria-label'> & {
  [key: `data-${string}`]: string | undefined
}

export type CollectionCardPreviewProps = {
  title: React.ReactNode
  aspectRatio: '16:9' | '9:16'
  children: React.ReactNode
  cardProps?: PreviewAttributes
  previewProps?: PreviewAttributes
}

/** Shared collection card frame. The host supplies the preview content. */
export function CollectionCardPreview({ title, aspectRatio, children, cardProps, previewProps }: CollectionCardPreviewProps) {
  return React.createElement('article', { ...cardProps, className: 'agentic-collection-card-preview' },
    React.createElement('header', { className: 'agentic-collection-title' }, title),
    React.createElement('div', { className: 'agentic-collection-card-preview-body' },
      React.createElement('section', {
        ...previewProps, className: 'agentic-collection-preview agentic-collection-card-preview-frame',
        'data-agentic-preview-aspect': aspectRatio,
      }, children),
    ),
  )
}
