import type { ActivityType, Session, Subject } from '../../db/types';
import { dayLabel } from '../../shared/lib/date';
import { formatDuration, formatTime } from '../../shared/lib/format';

interface Group {
  dayKey: string;
  items: Session[];
  totalSec: number;
}

// сессии уже отсортированы по startAt убыванию, поэтому дни идут подряд
// oxlint-disable-next-line react/only-export-components
export function groupByDay(sessions: Session[]): Group[] {
  const groups: Group[] = [];
  for (const s of sessions) {
    const last = groups[groups.length - 1];
    if (last && last.dayKey === s.dayKey) {
      last.items.push(s);
      last.totalSec += s.durationSec;
    } else
      groups.push({ dayKey: s.dayKey, items: [s], totalSec: s.durationSec });
  }
  return groups;
}

interface Props {
  sessions: Session[];
  subjects: Subject[];
  types: ActivityType[];
  onSelect: (session: Session) => void;
}

export function SessionList({ sessions, subjects, types, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-5">
      {groupByDay(sessions).map((g) => (
        <section key={g.dayKey} aria-label={dayLabel(g.dayKey)}>
          <h2 className="flex justify-between border-b border-stone-200 pb-2 font-bold first-letter:uppercase">
            <span>{dayLabel(g.dayKey)}</span>
            <span>{formatDuration(g.totalSec)}</span>
          </h2>
          <ul>
            {g.items.map((s) => {
              const subject = subjects.find((x) => x.id === s.subjectId);
              const type = types.find((x) => x.id === s.activityTypeId);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(s)}
                    className="flex min-h-16 w-full items-center gap-3 border-b border-stone-200 py-3 text-left hover:bg-stone-50"
                  >
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: subject?.color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {subject?.name ?? 'Удалённый предмет'}
                      </span>
                      <span className="block text-sm text-stone-600">
                        {type?.name} · {formatTime(s.startAt)}–
                        {formatTime(s.endAt)}
                      </span>
                      {s.note && (
                        <span className="line-clamp-1 text-sm text-stone-600">
                          {s.note}
                        </span>
                      )}
                    </span>
                    <span className="font-bold">
                      {formatDuration(s.durationSec)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
