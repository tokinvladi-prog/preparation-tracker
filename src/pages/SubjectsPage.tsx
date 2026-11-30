// pages/SubjectsPage.tsx
import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Subject } from '../db/types';
import { SubjectForm } from '../features/subjects/SubjectForm';
import { SortableSubjectRow } from '../features/subjects/SortableSubjectRow';
import { ArchiveBar, ARCHIVE_ID } from '../features/subjects/ArchiveBar';
import {
  useAllSubjects,
  useSubjectIdsWithSessions,
  subjectActions,
  SubjectError,
} from '../features/subjects/hooks';
import { Button } from '../shared/ui/Button';
import { ConfirmDialog } from '../shared/ui/ConfirmDialog';
import { EmptyState } from '../shared/ui/EmptyState';

const collisionDetection: CollisionDetection = (args) => {
  const archive = pointerWithin(args).find((c) => c.id === ARCHIVE_ID);
  if (archive) return [archive];
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => c.id !== ARCHIVE_ID,
    ),
  });
};

const small = 'min-h-11 px-3.5 text-sm';

export default function SubjectsPage() {
  const subjects = useAllSubjects();
  const withSessions = useSubjectIdsWithSessions();

  const [form, setForm] = useState<{ open: boolean; subject?: Subject }>({
    open: false,
  });
  const [toDelete, setToDelete] = useState<Subject | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [dragId, setDragId] = useState<UniqueIdentifier | null>(null);
  const [override, setOverride] = useState<{
    key: string;
    ids: number[];
  } | null>(null);
  const [error, setError] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (!subjects || !withSessions) {
    return (
      <div className="p-5" aria-busy="true">
        <div className="h-40 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    );
  }

  const fromDb = subjects.filter((s) => !s.archived);
  const archived = subjects.filter((s) => s.archived);

  const key = fromDb.map((s) => `${s.id}:${s.order}`).join();
  const active =
    override && override.key === key
      ? override.ids
          .map((id) => fromDb.find((s) => s.id === id))
          .filter((s): s is Subject => !!s)
      : fromDb;

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError('');
    try {
      await action();
      return true;
    } catch (err) {
      setError(
        err instanceof SubjectError ? err.message : 'Что-то пошло не так',
      );
      return false;
    }
  }

  async function onDragEnd({ active: a, over }: DragEndEvent) {
    setDragId(null);
    if (!over) return;
    const id = Number(a.id);

    if (over.id === ARCHIVE_ID) {
      await run(() => subjectActions.archive(id));
      return;
    }
    if (a.id === over.id) return;

    const ids = active.map((s) => s.id);
    const next = arrayMove(ids, ids.indexOf(id), ids.indexOf(Number(over.id)));
    setOverride({ key, ids: next });
    if (!(await run(() => subjectActions.reorder(next)))) setOverride(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-5 lg:p-10">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Предметы</h1>
        <Button onClick={() => setForm({ open: true })}>+ Добавить</Button>
      </header>

      <p className="-mt-2 text-sm text-stone-600">
        Тяните за ⠿, чтобы изменить порядок, или бросьте предмет на полосу
        «Архив».
      </p>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={(e) => setDragId(e.active.id)}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragId(null)}
      >
        {active.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white">
            <EmptyState
              title="Нет активных предметов"
              description="Добавьте предмет, чтобы запускать таймер."
              action={
                <Button onClick={() => setForm({ open: true })}>
                  Добавить предмет
                </Button>
              }
            />
          </div>
        ) : (
          <SortableContext
            items={active.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex flex-col gap-2">
              {active.map((s) => (
                <SortableSubjectRow
                  key={s.id}
                  subject={s}
                  onEdit={() => setForm({ open: true, subject: s })}
                  onArchive={() => run(() => subjectActions.archive(s.id))}
                />
              ))}
            </ul>
          </SortableContext>
        )}

        <ArchiveBar
          count={archived.length}
          expanded={showArchive}
          dragging={dragId !== null}
          onToggle={() => setShowArchive((v) => !v)}
        />
      </DndContext>

      {showArchive &&
        (archived.length === 0 ? (
          <p className="px-1 text-sm text-stone-600">В архиве пока пусто.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {archived.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2"
              >
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <span className="min-w-32 flex-1 font-semibold text-stone-600">
                  {s.name}
                </span>
                <div className="ml-auto flex gap-2">
                  <Button
                    variant="secondary"
                    className={small}
                    onClick={() => run(() => subjectActions.restore(s.id))}
                  >
                    Вернуть
                  </Button>
                  {!withSessions.has(s.id) && (
                    <Button
                      variant="ghost"
                      className={`${small} text-rose-700 hover:bg-rose-50`}
                      onClick={() => setToDelete(s)}
                    >
                      Удалить
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ))}
      <p className="px-1 text-sm text-stone-600">
        Архивные предметы не показываются на таймере, но остаются в истории и
        статистике.
      </p>

      <SubjectForm
        open={form.open}
        subject={form.subject}
        onClose={() => setForm({ open: false })}
      />

      <ConfirmDialog
        open={toDelete !== null}
        variant="danger"
        title="Удалить предмет?"
        description={`«${toDelete?.name ?? ''}» будет удалён навсегда. Сессий у него нет.`}
        confirmLabel="Удалить"
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const target = toDelete!;
          setToDelete(null);
          await run(() => subjectActions.remove(target.id));
        }}
      />
    </div>
  );
}
