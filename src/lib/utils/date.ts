import {
  addDays,
  eachDayOfInterval,
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
  subDays,
} from 'date-fns';

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function parseLocalDate(isoDate: string): Date {
  return parseISO(`${isoDate}T00:00:00`);
}

export function formatMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return '0m';
  if (safe < 60) return `${safe}m`;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatClockSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getWeekDateRange(anchorDate: string): { start: string; end: string; days: string[] } {
  const anchor = parseLocalDate(anchorDate);
  const startDate = startOfWeek(anchor, { weekStartsOn: 1 });
  const endDate = endOfWeek(anchor, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: startDate, end: endDate }).map((d) =>
    format(d, 'yyyy-MM-dd')
  );
  return {
    start: format(startDate, 'yyyy-MM-dd'),
    end: format(endDate, 'yyyy-MM-dd'),
    days,
  };
}

export function shiftDate(isoDate: string, deltaDays: number): string {
  return format(addDays(parseLocalDate(isoDate), deltaDays), 'yyyy-MM-dd');
}

/**
 * Computes total tracked minutes without double-counting overlapping time intervals.
 * Records with explicit start_time & end_time are merged via interval union;
 * records without explicit timestamps contribute their duration_minutes directly.
 */
export function computeOverlapFreeMinutes(
  logs: Array<{
    start_time: string | null;
    end_time: string | null;
    duration_minutes: number;
  }>
): number {
  const intervals: Array<[number, number]> = [];
  let untimedMinutes = 0;

  for (const log of logs) {
    if (log.start_time && log.end_time) {
      const start = new Date(log.start_time).getTime();
      const end = new Date(log.end_time).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) {
        intervals.push([start, end]);
        continue;
      }
    }
    untimedMinutes += Math.max(0, log.duration_minutes);
  }

  if (intervals.length === 0) return untimedMinutes;

  intervals.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const [curStart, curEnd] = intervals[i];
    const last = merged[merged.length - 1];
    if (curStart <= last[1]) {
      last[1] = Math.max(last[1], curEnd);
    } else {
      merged.push([curStart, curEnd]);
    }
  }

  const intervalMinutes = merged.reduce(
    (sum, [s, e]) => sum + Math.round((e - s) / 60000),
    0
  );
  return intervalMinutes + untimedMinutes;
}

export function calculateStreak(activeDates: Set<string>, referenceDate = todayISO()): number {
  let count = 0;
  const ref = parseLocalDate(referenceDate);
  for (let i = 0; i < 365; i++) {
    const iso = format(subDays(ref, i), 'yyyy-MM-dd');
    if (activeDates.has(iso)) {
      count++;
    } else if (i > 0) {
      break;
    }
  }
  return count;
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
