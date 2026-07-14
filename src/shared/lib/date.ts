/**
 * Date utility functions for ClearRoutine.
 * All dates are stored/worked with as ISO strings YYYY-MM-DD.
 */

/** Format a Date to YYYY-MM-DD */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD to local Date (noon to avoid timezone shifts) */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

/** Get today as YYYY-MM-DD */
export function todayISO(): string {
  return toISODate(new Date());
}

/** Add N days to an ISO date */
export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Get difference in days between two ISO dates (d2 - d1) */
export function diffDays(d1: string, d2: string): number {
  const a = fromISODate(d1);
  const b = fromISODate(d2);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/** Get day of week: 1=Monday, 7=Sunday */
export function getWeekDayNumber(iso: string): number {
  const d = fromISODate(iso);
  // getDay(): 0=Sunday...6=Saturday → convert to 1=Monday...7=Sunday
  return d.getDay() === 0 ? 7 : d.getDay();
}

/** Check if a date string is valid YYYY-MM-DD */
export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = fromISODate(s);
  return !isNaN(d.getTime());
}

/** Compare two ISO dates: -1 if a < b, 0 if equal, 1 if a > b */
export function compareISODates(a: string, b: string): -1 | 0 | 1 {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/** Get array of dates between start and end (inclusive) */
export function dateRange(start: string, end: string): string[] {
  const dates: string[] = [];
  let current = start;
  while (current <= end) {
    dates.push(current);
    current = addDays(current, 1);
  }
  return dates;
}

/** Format ISO date for display: "Mon, 15 Jul" */
export function formatDateShort(iso: string): string {
  const d = fromISODate(iso);
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${weekDays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
}

/** Format ISO date for display: "15 July 2026" */
export function formatDateLong(iso: string): string {
  const d = fromISODate(iso);
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** Get day name in Russian */
export function getDayNameRu(dayNumber: number): string {
  const names: Record<number, string> = {
    1: "Пн", 2: "Вт", 3: "Ср", 4: "Чт",
    5: "Пт", 6: "Сб", 7: "Вс",
  };
  return names[dayNumber] ?? "";
}

/** Get full day name in Russian */
export function getDayNameFullRu(dayNumber: number): string {
  const names: Record<number, string> = {
    1: "Понедельник", 2: "Вторник", 3: "Среда", 4: "Четверг",
    5: "Пятница", 6: "Суббота", 7: "Воскресенье",
  };
  return names[dayNumber] ?? "";
}

/**
 * Find the nearest date from `fromDate` (inclusive) that falls on one of the
 * `selectedDays` (1=Monday...7=Sunday). If `fromDate` itself is one of the
 * selected days, it is returned as-is.
 */
export function nearestTreatmentDay(
  fromDate: string,
  selectedDays: number[]
): string {
  if (selectedDays.length === 0) return fromDate;
  const sorted = [...selectedDays].sort((a, b) => a - b);

  // Check up to 7 days forward
  for (let offset = 0; offset < 7; offset++) {
    const candidate = addDays(fromDate, offset);
    const dow = getWeekDayNumber(candidate);
    if (sorted.includes(dow)) return candidate;
  }

  // Fallback (should never happen with valid input)
  return fromDate;
}
