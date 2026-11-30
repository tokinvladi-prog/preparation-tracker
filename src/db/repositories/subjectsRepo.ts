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

export const subjectsRepo = {
  listAll: () => db.subjects.orderBy('order').toArray(),
  listActive: () =>
    db.subjects
      .orderBy('order')
      .filter((s) => !s.archived)
      .toArray(),
  getById: (id: number) => db.subjects.get(id),

  idsWithSessions: async () =>
    new Set((await db.sessions.orderBy('subjectId').uniqueKeys()) as number[]),

  create: (input: { name: string; color: string }) =>
    db.transaction('rw', db.subjects, async () => {
      const name = normalize(input.name);
      await assertValidName(name);
      const last = await db.subjects.orderBy('order').last();
      return db.subjects.add({
        name,
        color: input.color,
        archived: false,
        order: (last?.order ?? 0) + 1,
        createdAt: Date.now(),
      });
    }),

  update: (id: number, input: { name: string; color: string }) =>
    db.transaction('rw', db.subjects, async () => {
      const name = normalize(input.name);
      await assertValidName(name, id);
      await db.subjects.update(id, { name, color: input.color });
    }),

  archive: (id: number) =>
    db.transaction('rw', db.subjects, db.settings, async () => {
      await db.subjects.update(id, { archived: true });
      const settings = await db.settings.get('app');
      if (settings?.defaultSubjectId === id) {
        await db.settings.update('app', { defaultSubjectId: null });
      }
    }),

  restore: (id: number) => db.subjects.update(id, { archived: false }),

  remove: (id: number) =>
    db.transaction(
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
    ),

  reorder: (ids: number[]) =>
    db.transaction('rw', db.subjects, async () => {
      const found = (await db.subjects.bulkGet(ids)).filter(
        (s) => s !== undefined,
      );
      if (found.length !== ids.length)
        throw new SubjectError('Список предметов изменился, повторите попытку');
      const slots = found.map((s) => s.order).sort((a, b) => a - b);
      for (let i = 0; i < ids.length; i++) {
        await db.subjects.update(ids[i], { order: slots[i] });
      }
    }),
};
