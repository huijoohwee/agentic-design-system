/** Type bridge for the adjacent Design System-owned JavaScript runtime. */
declare module '*site/toolbar-icons.js' {
  export function createDesignIcon(name: string, ownerDocument?: Document): SVGSVGElement

  export function mountDisclosureChevron(root: ParentNode | null | undefined): number

  export function updatePanelControlButton(
    button: HTMLButtonElement,
    control: string,
    options?: { action?: () => void; disabled?: boolean; pressed?: boolean },
  ): HTMLButtonElement

  export function updatePanelControlGroup(
    group: HTMLElement,
    options?: {
      actions?: Record<string, (() => void) | undefined>
      disabled?: Record<string, boolean | undefined>
      minimized?: boolean
      pinned?: boolean
    },
  ): HTMLElement

  export const webAppActions: Readonly<Record<'share' | 'export' | 'openFile', Readonly<{ icon: string; label: string }>>>
  export function createWebAppActionIcon(action: 'share' | 'export' | 'openFile', ownerDocument?: Document): SVGSVGElement
  export function getWebAppActionLabel(action: 'share' | 'export' | 'openFile'): string
  export function applyWebAppAction(button: HTMLButtonElement, action: 'share' | 'export' | 'openFile'): HTMLButtonElement
  export function createWebAppActionButton(action: 'share' | 'export' | 'openFile', ownerDocument?: Document): HTMLButtonElement
  export function hydrateWebAppActions(root?: ParentNode | null): number
}

declare module '*.css'
