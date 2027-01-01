export type SlideAction = 'add' | 'duplicate' | 'earlier' | 'later' | 'hide' | 'remove'
export const SLIDE_ACTIONS: readonly SlideAction[]
export interface SlideBarSlide {
  readonly title?: string
  readonly hidden?: boolean
  readonly notes?: string
  /** Current value of each setting, by its key. */
  readonly settings?: Readonly<Record<string, string>>
}
export interface SlideSetting {
  readonly key: string
  readonly label: string
  /** Without options the setting is a number. */
  readonly options?: readonly { readonly value: string; readonly label: string }[]
}
export interface SlideBarOptions {
  readonly label?: string
  readonly actions?: readonly SlideAction[]
  readonly settings?: readonly SlideSetting[]
  /** Slides count from 0. With click steps left, Previous and Next may name a slide before the first or after the last. */
  readonly onSelect: (index: number) => void
  /** Adds the buttons that change slides. */
  readonly onAction?: (action: SlideAction, index: number) => void
  readonly onSetting?: (key: string, value: string, index: number) => void
  /** Adds the Notes button and its text box. */
  readonly onNotes?: (notes: string, index: number) => void
}
export interface SlideBar {
  readonly element: HTMLElement
  readonly current: number
  /** `back` and `forward` keep Previous and Next on at the ends of the deck while click steps remain. */
  update(change: { readonly slides?: readonly SlideBarSlide[]; readonly current?: number; readonly back?: boolean; readonly forward?: boolean }): void
}
export function createSlideBar(doc: Document, options: SlideBarOptions): SlideBar
export interface SlideShowPage {
  readonly element: Element
  /** How many click steps the slide has. */
  readonly steps?: number
  readonly transition?: string
  /** Seconds before the show moves on by itself, counted once every step is shown. */
  readonly advance?: number
}
export interface SlideShowOptions {
  readonly label?: string
  readonly count: number
  /** Draw a slide with its first `step` steps shown. `step` may be `Infinity` for all of them. */
  readonly render: (slide: number, step: number) => SlideShowPage
  /** Called with the slide the show ended on. */
  readonly onClose?: (slide: number) => void
}
export interface SlideShow {
  readonly element: HTMLDialogElement
  /** Start at a slide. The show fills the page, and the screen too where the browser allows it. */
  open(slide?: number): void
  close(): void
}
export function createSlideShow(doc: Document, options: SlideShowOptions): SlideShow
