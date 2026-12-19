// pages/SessionsPage.tsx
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Session } from '../db/types';
import { useAllSubjects } from '../features/subjects/hooks';
import { useActivityTypes } from '../features/timer/hooks';
import { useSessions, useSessionsCount } from '../features/sessions/hooks';
import {
  matchesFilters,
  parseFilters,
  resolveRange,
} from '../features/sessions/filters';
import { SessionFilters } from '../features/sessions/SessionFilters';
import { SessionList } from '../features/sessions/SessionList';
import { SessionFormDialog } from '../features/sessions/SessionFormDialog';
import { formatDuration } from '../shared/lib/format';
import { Button } from '../shared/ui/Button';
import { EmptyState } from '../shared/ui/EmptyState';

export default function SessionsPage() {
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState<{ open: boolean; session?: Session }>({
    open: false,
  });

  const filters = parseFilters(params);
  const { from, to } = resolveRange(filters);
  const sessions = useSessions(from, to, filters.subjectId);
  const total = useSessionsCount();
  const subjects = useAllSubjects();
  const types = useActivityTypes();

  const openNew = () => setEditor({ open: true });

  const dialog = (
    <SessionFormDialog
      open={editor.open}
      session={editor.session}
      onClose={() => setEditor((e) => ({ ...e, open: false }))}
      // если сохранённая запись не попадает в текущие фильтры, показываем всё время, чтобы её было видно
      onSaved={(saved) => {
        if (!matchesFilters(filters, saved))
          setParams({ period: 'all' }, { replace: true });
      }}
    />
  );

  if (!sessions || total === undefined || !subjects || !types) {
    return (
      <div className="p-5" aria-busy="true">
        <div className="h-48 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    );
  }

  const sumSec = sessions.reduce((sum, s) => sum + s.durationSec, 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-5 lg:p-10">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Сессии</h1>
        {total > 0 && <Button onClick={openNew}>+ Добавить</Button>}
      </header>

      {total === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white">
          <EmptyState
            title="Пока нет сессий"
            description="Запустите таймер на главной или добавьте занятие вручную."
            action={<Button onClick={openNew}>Добавить сессию</Button>}
          />
        </div>
      ) : (
        <>
          <SessionFilters filters={filters} subjects={subjects} />
          {sessions.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white">
              <EmptyState
                title="Ничего не найдено"
                description="Попробуйте изменить период или предмет."
                action={
                  <Button
                    variant="secondary"
                    onClick={() =>
                      setParams({ period: 'all' }, { replace: true })
                    }
                  >
                    Показать всё время
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <p className="text-sm text-stone-600">
                Сессий: {sessions.length} · всего {formatDuration(sumSec)}
              </p>
              <SessionList
                sessions={sessions}
                subjects={subjects}
                types={types}
                onSelect={(s) => setEditor({ open: true, session: s })}
              />
            </>
          )}
        </>
      )}

      {dialog}
    </div>
  );
}
