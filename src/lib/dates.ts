import { Habit, HabitFrequency } from '../types/planner';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatReadableDate(iso: string): string {
  if (!iso) return '';
  const d = parseIsoDate(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const d = parseIsoDate(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatMWK(amount: number): string {
  const rounded = Math.round(amount || 0);
  const abs = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-MWK ${abs}` : `MWK ${abs}`;
}

export function formatCompactMWK(amount: number): string {
  const abs = Math.abs(amount || 0);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}MK ${(abs / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}MK ${(abs / 1_000).toFixed(0)}k`;
  }
  return `${sign}MK ${abs.toFixed(0)}`;
}

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  isToday: boolean;
}

export function getCountdown(targetIso: string, now: Date = new Date()): CountdownBreakdown {
  const target = parseIsoDate(targetIso);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  const isToday = toIsoDate(target) === toIsoDate(now);
  const isPast = diffMs < 0 && !isToday;
  const absMs = Math.max(0, Math.abs(diffMs));

  const days = Math.floor(absMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((absMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((absMs / (1000 * 60)) % 60);
  const seconds = Math.floor((absMs / 1000) % 60);

  return { days, hours, minutes, seconds, isPast, isToday };
}

export function getMonthGrid(year: number, monthIndex: number): Array<{ date: string; day: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: Array<{ date: string; day: number; inMonth: boolean }> = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const dayNum = daysInPrevMonth - i;
    const d = new Date(year, monthIndex - 1, dayNum);
    cells.push({ date: toIsoDate(d), day: dayNum, inMonth: false });
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    const d = new Date(year, monthIndex, dayNum);
    cells.push({ date: toIsoDate(d), day: dayNum, inMonth: true });
  }

  const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, monthIndex + 1, i);
    cells.push({ date: toIsoDate(d), day: i, inMonth: false });
  }

  return cells;
}

export function getRecentDays(count: number, endDate: Date = new Date()): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(d.getDate() - i);
    result.push(toIsoDate(d));
  }
  return result;
}

function getWeekKey(d: Date): string {
  const temp = new Date(d);
  temp.setHours(0, 0, 0, 0);
  const dayNum = temp.getDay() || 7;
  temp.setDate(temp.getDate() + 4 - dayNum);
  const yearStart = new Date(temp.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getMonthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function isHabitCompletedForCurrentPeriod(habit: Habit, refDate: Date = new Date()): boolean {
  const today = toIsoDate(refDate);
  if (habit.frequency === 'daily') {
    return habit.completedDates.includes(today);
  }
  if (habit.frequency === 'weekly') {
    const targetWeek = getWeekKey(refDate);
    return habit.completedDates.some((d) => getWeekKey(parseIsoDate(d)) === targetWeek);
  }
  const targetMonth = getMonthKey(refDate);
  return habit.completedDates.some((d) => getMonthKey(parseIsoDate(d)) === targetMonth);
}

export function calculateHabitStreak(habit: Habit, refDate: Date = new Date()): number {
  const completed = habit.completedDates;
  if (!completed.length) return 0;

  if (habit.frequency === 'daily') {
    const set = new Set(completed);
    let streak = 0;
    const cursor = new Date(refDate);
    if (!set.has(toIsoDate(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (set.has(toIsoDate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  if (habit.frequency === 'weekly') {
    const weeks = new Set(completed.map((iso) => getWeekKey(parseIsoDate(iso))));
    let streak = 0;
    const cursor = new Date(refDate);
    if (!weeks.has(getWeekKey(cursor))) {
      cursor.setDate(cursor.getDate() - 7);
    }
    while (weeks.has(getWeekKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 7);
    }
    return streak;
  }

  // Monthly
  const months = new Set(completed.map((iso) => getMonthKey(parseIsoDate(iso))));
  let streak = 0;
  const cursor = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
  if (!months.has(getMonthKey(cursor))) {
    cursor.setMonth(cursor.getMonth() - 1);
  }
  while (months.has(getMonthKey(cursor))) {
    streak += 1;
    cursor.setMonth(cursor.getMonth() - 1);
  }
  return streak;
}

export function periodLabel(freq: HabitFrequency): string {
  if (freq === 'daily') return 'day';
  if (freq === 'weekly') return 'week';
  return 'month';
}
