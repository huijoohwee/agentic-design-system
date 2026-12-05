import type { FloatingPanelSheetPosition } from './floating-panel-contract'

export interface BottomSheetOptions {
  /** Accessible name of the handle button; the host supplies the wording. */
  label: string
  /** Control that opens the sheet. Click toggles collapsed and half; Escape returns focus to it. */
  opener?: HTMLElement
  /** Initial position. Defaults to collapsed. */
  position?: FloatingPanelSheetPosition
  /** Called with the new position whenever it changes, from the user or from setPosition. */
  onChange?: (position: FloatingPanelSheetPosition) => void
  /** Overrides where Escape returns focus. Defaults to the opener, else the control focused before the sheet opened. */
  returnFocus?: () => void
}

export interface BottomSheetController {
  /** Host-driven position. Throws RangeError for an unknown value; moves no focus. */
  setPosition(position: FloatingPanelSheetPosition): FloatingPanelSheetPosition
  /** Move one position up (+1) or down (-1), clamped at collapsed and full. */
  step(delta: 1 | -1): FloatingPanelSheetPosition
  readonly handle: HTMLButtonElement
  readonly position: FloatingPanelSheetPosition
}

/**
 * Mounts the handle, pointer-drag snapping, and keyboard behaviour on a `.agentic-panel-bottom-dock` element.
 * Handle: vertical drag previews and snaps to the nearest position while sub-threshold taps step up and wrap from full to collapsed;
 * ArrowUp/ArrowDown step; Home collapses; End expands fully.
 * Escape steps down one position, does nothing at collapsed, and ignores IME composition,
 * handled events and Escape inside an open dialog.
 */
export function mountBottomSheet(dock: HTMLElement, options: BottomSheetOptions): BottomSheetController
