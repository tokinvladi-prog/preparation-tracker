import {
  addDays,
  addMonths,
  parseDayKey,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from '../../shared/lib/date';

export type Period = 'today' | 'week' | 'month' | 'all' | 'custom';
const PERIODS: Period[] = ['today', 'week', 'month', 'all', 'custom'];

export interface Filters {
  period: Period;
  from: string | null; // dayKey, только для custom
  to: string | null; // dayKey включительно, только для custom
  subjectId: number | null;
}

const validDay = (v: string | null) =>
  v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

export function parseFilters(p: URLSearchParams): Filters {
  const raw = p.get('period') as Period | null;
  const period = raw && PERIODS.includes(raw) ? raw : 'week';
  const subj = Number(p.get('subject'));
  return {
    period,
    from: period === 'custom' ? validDay(p.get('from')) : null,
    to: period === 'custom' ? validDay(p.get('to')) : null,
    subjectId: Number.isInteger(subj) && subj > 0 ? subj : null,
  };
}

// [from, to) в мс, локальная зона; null = без границы
export function resolveRange(
  f: Filters,
  now = new Date(),
): { from: number | null; to: number | null } {
  switch (f.period) {
    case 'today': {
      const s = startOfDay(now);
      return { from: s.getTime(), to: addDays(s, 1).getTime() };
    }
    case 'week': {
      const s = startOfWeek(now);
      return { from: s.getTime(), to: addDays(s, 7).getTime() };
    }
    case 'month': {
      const s = startOfMonth(now);
      return { from: s.getTime(), to: addMonths(s, 1).getTime() };
    }
    case 'custom':
      return {
        from: f.from ? parseDayKey(f.from).getTime() : null,
        to: f.to ? addDays(parseDayKey(f.to), 1).getTime() : null,
      };
    default:
      return { from: null, to: null };
  }
}

export function matchesFilters(
  f: Filters,
  s: { startAt: number; subjectId: number },
): boolean {
  const { from, to } = resolveRange(f);
  if (from != null && s.startAt < from) return false;
  if (to != null && s.startAt >= to) return false;
  return f.subjectId == null || f.subjectId === s.subjectId;
}
