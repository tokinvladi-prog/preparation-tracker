import { db } from '../schema';

export class SubjectError extends Error {}

const normalize = (name: string) => name.trim().replace(/\s+/g, ' ');

async function assertValidName(name: string, exceptId?: number) {
  if (name.length < 1 || name.length > 40) {
    throw new SubjectError('Название должно быть от 1 до 40 символов');
  }

  const all = await db.subjects.toArray();
  const lower = name.toLocaleLowerCase('ru');
  if (
    all.some(
      (s) => s.id !== exceptId && s.name.toLocaleLowerCase('ru') === lower,
    )
  ) {
    throw new SubjectError('Предмет с таким названием уже есть');
  }
}

const handleMobileTransactionError = (error: any) => {
  if (
    error?.name === 'AbortError' ||
    error?.name === 'TransactionInactiveError' ||
    error?.name === 'UnknownError' ||
    error?.message?.includes('Unable to open cursor')
  ) {
    console.warn('Транзакция IndexedDB была прервана браузером:', error);
    throw new SubjectError(
      'Не удалось сохранить данные. Возможно, приложение было свернуто. Попробуйте еще раз.',
    );
  }
  throw error;
};

export const subjectsRepo = {
  listAll: () => db.subjects.orderBy('order').toArray(),

  listActive: async () => {
    const all = await db.subjects.orderBy('order').toArray();
    return all.filter((s) => !s.archived);
  },

  getById: (id: number) => db.subjects.get(id),

  idsWithSessions: async () => {
    const sessions = await db.sessions.toArray();
    return new Set(sessions.map((s) => s.subjectId));
  },

  create: async (input: { name: string; color: string }) => {
    try {
      return await db.transaction('rw', db.subjects, async () => {
        const name = normalize(input.name);
        await assertValidName(name);
        const last = await db.subjects.orderBy('order').last();
        return await db.subjects.add({
          name,
          color: input.color,
          archived: false,
          order: (last?.order ?? 0) + 1,
          createdAt: Date.now(),
        });
      });
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },

  update: async (id: number, input: { name: string; color: string }) => {
    try {
      await db.transaction('rw', db.subjects, async () => {
        const name = normalize(input.name);
        await assertValidName(name, id);
        await db.subjects.update(id, { name, color: input.color });
      });
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },

  archive: async (id: number) => {
    try {
      await db.transaction('rw', db.subjects, db.settings, async () => {
        await db.subjects.update(id, { archived: true });
        const settings = await db.settings.get('app');
        if (settings?.defaultSubjectId === id) {
          await db.settings.update('app', { defaultSubjectId: null });
        }
      });
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },

  restore: async (id: number) => {
    try {
      await db.subjects.update(id, { archived: false });
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },

  remove: async (id: number) => {
    try {
      await db.transaction(
        'rw',
        db.subjects,
        db.sessions,
        db.activeTimer,
        db.settings,
        async () => {
          if ((await db.sessions.where('subjectId').equals(id).count()) > 0) {
            throw new SubjectError(
              'У предмета есть сессии, его можно только архивировать',
            );
          }
          if ((await db.activeTimer.get('current'))?.subjectId === id) {
            throw new SubjectError('Предмет используется активным таймером');
          }
          await db.subjects.delete(id);
          const settings = await db.settings.get('app');
          if (settings?.defaultSubjectId === id) {
            await db.settings.update('app', { defaultSubjectId: null });
          }
        },
      );
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },

  reorder: async (ids: number[]) => {
    try {
      await db.transaction('rw', db.subjects, async () => {
        const found = (await db.subjects.bulkGet(ids)).filter(
          (s) => s !== undefined,
        ) as Array<{ order: number }>;

        if (found.length !== ids.length)
          throw new SubjectError(
            'Список предметов изменился, повторите попытку',
          );

        const slots = found.map((s) => s.order).sort((a, b) => a - b);

        const updates = ids.map((id, index) =>
          db.subjects.update(id, { order: slots[index] }),
        );
        await Promise.all(updates);
      });
    } catch (error) {
      handleMobileTransactionError(error);
    }
  },
};
