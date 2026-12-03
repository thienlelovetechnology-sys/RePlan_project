const EN_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function toLocalIso(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

export function createRelativeDate(dayOffset: number, time = '09:00'): Date {
  const date = new Date();
  const [hours, minutes] = time.split(':').map(Number);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function parseScheduleDate(value: string, reference = new Date()): Date | null {
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) return parsed;

  const normalized = value.toLocaleLowerCase('en-US');
  const timeMatch = normalized.match(/(\d{1,2}):(\d{2})/);
  const hours = Number(timeMatch?.[1] ?? 9);
  const minutes = Number(timeMatch?.[2] ?? 0);
  const date = new Date(reference);
  date.setHours(hours, minutes, 0, 0);

  if (normalized.includes('yesterday')) date.setDate(date.getDate() - 1);
  else if (normalized.includes('tomorrow')) date.setDate(date.getDate() + 1);
  else if (!normalized.includes('today')) {
    const weekdayIndex = EN_WEEKDAYS.findIndex((day) => normalized.includes(day.toLocaleLowerCase('en-US')));
    if (weekdayIndex >= 0) {
      const delta = (weekdayIndex - date.getDay() + 7) % 7;
      date.setDate(date.getDate() + delta);
    } else {
      return null;
    }
  }

  return date;
}

export function isSameDay(left: Date, right: Date): boolean {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

export function getWeekDays(reference = new Date()): Date[] {
  const start = startOfDay(reference);
  const mondayOffset = start.getDay() === 0 ? -6 : 1 - start.getDay();
  start.setDate(start.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(date);
}

export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', day: '2-digit', month: '2-digit' }).format(date);
}

export function formatWeekRange(days: Date[]): string {
  if (days.length === 0) return '';
  const short = (date: Date) => new Intl.DateTimeFormat('en-US', { day: '2-digit', month: '2-digit' }).format(date);
  return `${short(days[0])} – ${short(days[days.length - 1])}`;
}
