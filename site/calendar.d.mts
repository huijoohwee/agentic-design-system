export interface CalendarNavigatorOptions {
  label: string;
  value: string;
  max: string;
  optional?: boolean;
  onSelect(day: string): void;
}

export function createCalendarNavigator(document: Document, options: CalendarNavigatorOptions): {
  element: HTMLElement;
  setValue(day: string): void;
  close(): void;
};
