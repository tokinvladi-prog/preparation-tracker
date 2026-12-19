import { db } from '../schema';
import type { Session } from '../types';
import { toDayKey } from '../../shared/lib/date';
import {
  validateSessionInput,
  type SessionInput,
} from '../../shared/lib/sessionRules';

export class SessionError extends Error {}

function build(input: SessionInput) {
  const errors = validateSessionInput(input);
  if (Object.keys(errors).length > 0)
    throw new SessionError(Object.values(errors)[0]);
  const durationSec = Math.round(input.durationSec);
  return {
    subjectId: input.subjectId,
    activityTypeId: input.activityTypeId,
    startAt: input.startAt,
    endAt: input.startAt + durationSec * 1000,
    durationSec,
    dayKey: toDayKey(input.startAt),
    note: input.note.trim(),
  };
}

export const sessionsRepo = {
  count: () => db.sessions.count(),
  getById: (id: number) => db.sessions.get(id),

  // from включительно, to исключительно; null = без границы
  async listByRange(
    from: number | null,
    to: number | null,
    subjectId?: number,
  ): Promise<Session[]> {
    const lo = from ?? -Infinity;
    const hi = to ?? Infinity;
    const list =
      subjectId != null
        ? await db.sessions
            .where('[subjectId+startAt]')
            .between([subjectId, lo], [subjectId, hi], true, false)
            .toArray()
        : await db.sessions
            .where('startAt')
            .between(lo, hi, true, false)
            .toArray();
    return list.sort((a, b) => b.startAt - a.startAt); // новые сверху
  },

  listByDayKey: (dayKey: string) =>
    db.sessions.where('dayKey').equals(dayKey).reverse().sortBy('startAt'),

  async create(input: SessionInput): Promise<number> {
    const now = Date.now();
    return db.sessions.add({
      ...build(input),
      source: 'manual',
      createdAt: now,
      updatedAt: now,
    });
  },

  update: (id: number, input: SessionInput) =>
    db.transaction('rw', db.sessions, async () => {
      if (!(await db.sessions.get(id)))
        throw new SessionError('Сессия не найдена');
      await db.sessions.update(id, { ...build(input), updatedAt: Date.now() });
    }),

  remove: (id: number) => db.sessions.delete(id),
};
