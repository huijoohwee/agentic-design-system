import { createDesignIcon } from './toolbar-icons.js';
import { createColorPalette, DEFAULT_COLOR_SWATCHES, normalizeHexColor } from './color.js';

const firstMonth = '0001-01';
const isoDay = date => date.toISOString().slice(0, 10);
const utcDay = day => new Date(day + 'T00:00:00Z');

function validDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(day) || day.startsWith('0000')) return false;
  const date = utcDay(day);
  return Number.isFinite(+date) && isoDay(date) === day;
}

function move(date, days) {
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function monthGrid(month) {
  const first = utcDay(month + '-01');
  const leading = (first.getUTCDay() + 6) % 7;
  const last = new Date(first);
  last.setUTCMonth(first.getUTCMonth() + 1, 0);
  const cells = Math.ceil((last.getUTCDate() + leading) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => isoDay(move(new Date(first), i - leading)));
}

export function createCalendarNavigator(document, {
  label, value, max, optional = false, onSelect, accent = '', onAccentChange,
}) {
  if (!validDay(max)) throw new RangeError('Expected an ISO calendar maximum');
  const lastMonth = max.slice(0, 7);
  let selected = '';
  let month = lastMonth;
  let days = [];
  const weekday = new Intl.DateTimeFormat(document.documentElement.lang || 'en', {
    calendar: 'iso8601', weekday: 'short', timeZone: 'UTC',
  });

  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function button(text, action) {
    const element = el('button', 'agentic-form-control', text);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  }

  const element = el('div', 'agentic-calendar');
  const field = el('span', 'agentic-calendar-label', label);
  const trigger = button('', () => {
    if (!picker.matches(':popover-open')) showMonth((selected || max).slice(0, 7), selected || max);
  });
  trigger.classList.add('agentic-calendar-trigger');
  const displayed = el('time');
  const empty = el('span', '', 'Any date');
  trigger.append(createDesignIcon('CalendarClock', document), displayed, empty);
  const picker = el('section', 'agentic-calendar-picker');
  picker.setAttribute('popover', 'auto');
  picker.setAttribute('aria-label', label + ' navigator');
  trigger.popoverTargetElement = picker;

  const monthLabel = el('label', 'agentic-calendar-month', 'Month');
  const monthField = el('input', 'agentic-form-control');
  monthField.placeholder = 'YYYY-MM';
  monthField.setAttribute('aria-label', 'Month (YYYY-MM)');
  monthLabel.append(monthField);
  monthField.addEventListener('change', () => showMonth(monthField.value));
  monthField.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      showMonth(monthField.value);
    }
  });
  function shiftMonth(offset) {
    const date = utcDay(month + '-01');
    date.setUTCMonth(date.getUTCMonth() + offset);
    showMonth(isoDay(date).slice(0, 7));
  }
  const previous = button('‹', () => shiftMonth(-1));
  previous.setAttribute('aria-label', 'Previous month');
  const next = button('›', () => shiftMonth(1));
  next.setAttribute('aria-label', 'Next month');
  const navigation = el('div', 'agentic-calendar-navigation');
  navigation.append(previous, monthLabel, next);
  const table = el('table');
  const headings = table.createTHead().insertRow();
  for (let day = 4; day <= 10; day++) {
    const heading = el('th', '', weekday.format(utcDay('2021-01-' + String(day).padStart(2, '0'))));
    heading.scope = 'col';
    headings.append(heading);
  }
  const dates = table.createTBody();
  function focusDay(day) {
    const target = days.find(item => item.dataset.date === day && !item.disabled);
    if (!target) return;
    for (const item of days) item.tabIndex = item === target ? 0 : -1;
    target.focus();
  }
  dates.addEventListener('keydown', event => {
    const day = event.target.dataset?.date;
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!day || !Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const target = isoDay(move(utcDay(day), offsets[event.key]));
    if (!validDay(target) || target > max) return;
    if (target.slice(0, 7) !== month) showMonth(target.slice(0, 7), target);
    focusDay(target);
  });
  const actions = el('div', 'agentic-calendar-actions');
  actions.append(button('Latest available', () => choose(max)));
  if (optional) actions.append(button('Clear date', () => choose('')));
  const palette = el('section', 'agentic-color-palette');
  palette.setAttribute('popover', 'auto');
  palette.setAttribute('aria-label', label + ' colour palette');
  const paletteHeading = el('header');
  const done = button('Done', () => palette.hidePopover());
  const reset = button('Use theme colour', () => changeAccent(''));
  paletteHeading.append(el('strong', '', 'Calendar colour'), done);
  palette.append(paletteHeading);
  const paletteTrigger = button('', () => {
    paletteEditor ??= createColorPalette(palette, { value: editorAccent(), onValueChange: changeAccent });
    if (!reset.isConnected) palette.append(reset);
  });
  paletteTrigger.setAttribute('aria-label', 'Calendar colour');
  paletteTrigger.title = 'Calendar colour';
  paletteTrigger.popoverTargetElement = palette;
  paletteTrigger.append(createDesignIcon('Palette', document));
  actions.append(paletteTrigger);
  picker.append(navigation, table, actions, palette);
  element.append(field, trigger, picker);

  let paletteEditor;
  const editorAccent = () => accent || DEFAULT_COLOR_SWATCHES[3];
  function setAccent(next, fromPalette = false) {
    const color = next === '' ? '' : normalizeHexColor(next);
    if (color === null) throw new RangeError('Expected a hex calendar accent');
    accent = color;
    if (color) element.style.setProperty('--agentic-calendar-accent', color);
    else element.style.removeProperty('--agentic-calendar-accent');
    if (!fromPalette) paletteEditor?.update(editorAccent());
  }
  function changeAccent(color) {
    setAccent(color, Boolean(color));
    onAccentChange?.(color);
  }

  function setValue(day) {
    if (!(optional && day === '') && (!validDay(day) || day > max)) throw new RangeError('Date outside the calendar');
    selected = day;
    displayed.hidden = !day;
    empty.hidden = !!day;
    displayed.textContent = day;
    displayed.dateTime = day;
    trigger.setAttribute('aria-label', label + ', ' + (day || empty.textContent));
  }
  function close() {
    if (picker.matches(':popover-open')) picker.hidePopover();
  }
  function choose(day) {
    setValue(day);
    close();
    trigger.focus();
    onSelect(day);
  }
  function showMonth(requested, preferred = selected) {
    if (!/^\d{4}-\d{2}$/u.test(requested) || !validDay(requested + '-01') || requested > lastMonth) {
      monthField.setAttribute('aria-invalid', 'true');
      return;
    }
    monthField.removeAttribute('aria-invalid');
    month = requested;
    monthField.value = month;
    previous.disabled = month === firstMonth;
    next.disabled = month === lastMonth;
    table.setAttribute('aria-label', month);
    dates.replaceChildren();
    days = [];
    const grid = monthGrid(month);
    for (let i = 0; i < grid.length; i += 7) {
      const row = dates.insertRow();
      for (const day of grid.slice(i, i + 7)) {
        const cell = row.insertCell();
        if (!validDay(day)) continue;
        const item = button(String(Number(day.slice(-2))), () => choose(day));
        item.dataset.date = day;
        item.dataset.outside = String(!day.startsWith(month));
        item.disabled = day > max;
        item.tabIndex = -1;
        item.setAttribute('aria-label', day);
        item.setAttribute('aria-pressed', String(day === selected));
        cell.append(item);
        days.push(item);
      }
    }
    const tabStop = days.find(item => item.dataset.date === preferred && !item.disabled)
      || days.find(item => item.dataset.date.startsWith(month) && !item.disabled);
    if (tabStop) tabStop.tabIndex = 0;
  }
  setValue(value);
  setAccent(accent);
  return { element, setValue, setAccent, close };
}
