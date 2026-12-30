import type { ActionOptions } from './action'

export type NoticeIntent = 'neutral' | 'info' | 'success' | 'warning' | 'danger'
export const NOTICE_ICONS: Readonly<Record<NoticeIntent, string>>
export function noticeRole(intent?: NoticeIntent): 'status' | 'alert'
export interface NoticeOptions {
  readonly message: string
  readonly title?: string
  readonly intent?: NoticeIntent
  readonly actions?: readonly ActionOptions[]
  /** Show the shared busy ring in place of the intent icon. */
  readonly busy?: boolean
  readonly onDismiss?: () => void
}
export function createNotice(options: NoticeOptions, doc?: Document): HTMLElement

export type RegionState = 'loading' | 'empty' | 'error'
export const REGION_STATES: readonly RegionState[]
export interface RegionMessageOptions {
  readonly state: RegionState
  readonly title: string
  readonly detail?: string
  /** A name from the shared icon library, for an empty region. */
  readonly icon?: string
  readonly action?: ActionOptions
  /** Placeholder lines to show while loading. */
  readonly lines?: number
}
export function createRegionMessage(options: RegionMessageOptions, doc?: Document): HTMLElement
export function createPlaceholder(options?: { readonly lines?: number }, doc?: Document): HTMLElement

export interface NotificationOptions extends Omit<NoticeOptions, 'onDismiss'> {
  /** Reuse an ID to update that notification in place, for example when its work ends. */
  readonly id?: string
  /** Milliseconds before it leaves, or null to keep it. News with an action, an error or work in progress stays by default. */
  readonly timeout?: number | null
}
/** Returns the notification's ID. */
export function notify(options: NotificationOptions, doc?: Document): string
export function dismissNotification(id: string, doc?: Document): boolean
export function clearNotifications(doc?: Document): void
