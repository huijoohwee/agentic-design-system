export interface CalendarNavigatorOptions {
  label: string;
  value: string;
  max: string;
  optional?: boolean;
  accent?: string;
  onAccentChange?(accent: string): void;
  onSelect(day: string): void;
}

export function createCalendarNavigator(document: Document, options: CalendarNavigatorOptions): {
  element: HTMLElement;
  setValue(day: string): void;
  setAccent(accent: string): void;
  close(): void;
};
