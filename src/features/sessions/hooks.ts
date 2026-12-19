import { useLiveQuery } from 'dexie-react-hooks';
import { sessionsRepo } from '../../db/repositories/sessionsRepo';
import { toDayKey } from '../../shared/lib/date';

export const useSessions = (
  from: number | null,
  to: number | null,
  subjectId: number | null,
) =>
  useLiveQuery(
    () => sessionsRepo.listByRange(from, to, subjectId ?? undefined),
    [from, to, subjectId],
  );

export const useSessionsCount = () =>
  useLiveQuery(() => sessionsRepo.count(), []);

// null = не найдена (или нет id), undefined = ещё грузится
export const useSession = (id: number | null) =>
  useLiveQuery(
    async () =>
      id == null || Number.isNaN(id)
        ? null
        : ((await sessionsRepo.getById(id)) ?? null),
    [id],
  );

export function useTodaySessions() {
  // oxlint-disable-next-line react/purity
  const key = toDayKey(Date.now());
  return useLiveQuery(() => sessionsRepo.listByDayKey(key), [key]);
}

export {
  sessionsRepo as sessionActions,
  SessionError,
} from '../../db/repositories/sessionsRepo';
