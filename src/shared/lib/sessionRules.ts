export const MAX_DURATION_SEC = 24 * 3600;

export interface SessionInput {
  subjectId: number;
  activityTypeId: number;
  startAt: number;
  durationSec: number;
  note: string;
}

export type SessionErrors = Partial<
  Record<'subjectId' | 'activityTypeId' | 'startAt' | 'durationSec', string>
>;

export function validateSessionInput(
  i: {
    subjectId: number | null;
    activityTypeId: number | null;
    startAt: number | null;
    durationSec: number;
  },
  now = Date.now(),
): SessionErrors {
  const e: SessionErrors = {};
  if (i.subjectId == null || Number.isNaN(i.subjectId))
    e.subjectId = 'Выберите предмет';
  if (i.activityTypeId == null || Number.isNaN(i.activityTypeId))
    e.activityTypeId = 'Выберите тип активности';
  if (i.startAt == null) e.startAt = 'Укажите дату и время начала';
  else if (i.startAt > now) e.startAt = 'Начало не может быть в будущем';
  if (!(i.durationSec > 0)) e.durationSec = 'Длительность должна быть больше 0';
  else if (i.durationSec > MAX_DURATION_SEC)
    e.durationSec = 'Не больше 24 часов';
  return e;
}
