import { useSearchParams } from 'react-router';
import type { Subject } from '../../db/types';
import { startOfWeek, toDayKey } from '../../shared/lib/date';
import type { Filters, Period } from './filters';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Сегодня' },
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'all', label: 'Всё время' },
  { value: 'custom', label: 'Свой период' },
];

const fieldCls =
  'min-h-12 rounded-xl border border-stone-500 bg-white px-3 text-base text-stone-900';

export function SessionFilters({
  filters,
  subjects,
}: {
  filters: Filters;
  subjects: Subject[];
}) {
  const [params, setParams] = useSearchParams();

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch))
      // oxlint-disable-next-line no-unused-expressions
      v == null ? next.delete(k) : next.set(k, v);
    setParams(next, { replace: true });
  }

  function setPeriod(p: Period) {
    if (p === 'custom') {
      // oxlint-disable-next-line react/purity
      const now = new Date();
      update({
        period: 'custom',
        from: filters.from ?? toDayKey(startOfWeek(now).getTime()),
        to: filters.to ?? toDayKey(now.getTime()),
      });
    } else {
      update({ period: p === 'week' ? null : p, from: null, to: null }); // неделя = значение по умолчанию
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Период">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={filters.period === p.value}
            onClick={() => setPeriod(p.value)}
            className={`min-h-11 rounded-full border px-4 font-semibold ${
              filters.period === p.value
                ? 'border-indigo-700 bg-indigo-700 text-white'
                : 'border-stone-500 bg-white text-stone-900'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {filters.period === 'custom' && (
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-sm text-stone-600">
            С
            <input
              type="date"
              value={filters.from ?? ''}
              max={filters.to ?? undefined}
              onChange={(e) => update({ from: e.target.value || null })}
              className={fieldCls}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-stone-600">
            По
            <input
              type="date"
              value={filters.to ?? ''}
              min={filters.from ?? undefined}
              onChange={(e) => update({ to: e.target.value || null })}
              className={fieldCls}
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Предмет
          <select
            value={filters.subjectId ?? ''}
            onChange={(e) => update({ subject: e.target.value || null })}
            className={fieldCls}
          >
            <option value="">Все предметы</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.archived ? ' (архив)' : ''}
              </option>
            ))}
          </select>
        </label>
        {params.toString() !== '' && (
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className="mt-5 min-h-11 px-2 font-semibold text-indigo-700"
          >
            Сбросить
          </button>
        )}
      </div>
    </div>
  );
}
