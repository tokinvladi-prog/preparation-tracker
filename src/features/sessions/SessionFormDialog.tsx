import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { ActivityType, Session, Subject } from '../../db/types';
import { useAllSubjects } from '../subjects/hooks';
import { useActivityTypes } from '../timer/hooks';
import { useSettings } from '../settings/hooks';
import { sessionActions, SessionError } from './hooks';
import { fromInputs, toDayKey, toTimeInput } from '../../shared/lib/date';
import {
  validateSessionInput,
  type SessionErrors,
  type SessionInput,
} from '../../shared/lib/sessionRules';
import { Button } from '../../shared/ui/Button';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog';
import { Modal } from '../../shared/ui/Modal';

interface DialogProps {
  open: boolean;
  session?: Session; // нет = создание
  onClose: () => void;
  onSaved?: (saved: SessionInput) => void; // родитель может отреагировать (например, сменить фильтр)
}

export function SessionFormDialog({
  open,
  session,
  onClose,
  onSaved,
}: DialogProps) {
  const subjects = useAllSubjects();
  const types = useActivityTypes();
  const settings = useSettings();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={session ? 'Редактирование сессии' : 'Новая сессия'}
    >
      {!subjects || !types || !settings ? (
        <div
          className="mt-4 h-64 animate-pulse rounded-xl bg-stone-200"
          aria-busy="true"
        />
      ) : (
        <FormBody
          session={session ?? null}
          // выбирать можно активные; предмет редактируемой сессии показываем, даже если он в архиве
          subjects={subjects.filter(
            (s) => !s.archived || s.id === session?.subjectId,
          )}
          types={types}
          defaultSubjectId={settings.defaultSubjectId}
          defaultTypeId={settings.defaultActivityTypeId}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Modal>
  );
}

const inputCls =
  'min-h-12 w-full rounded-xl border bg-white px-3.5 text-base text-stone-900';
const border = (err?: string) =>
  err ? 'border-2 border-rose-700' : 'border-stone-500';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-stone-600">
      {label}
      {children}
      {error && (
        <span role="alert" className="text-rose-700">
          {error}
        </span>
      )}
    </label>
  );
}

interface BodyProps {
  session: Session | null;
  subjects: Subject[];
  types: ActivityType[];
  defaultSubjectId: number | null;
  defaultTypeId: number | null;
  onClose: () => void;
  onSaved?: (saved: SessionInput) => void;
}

function FormBody({
  session,
  subjects,
  types,
  defaultSubjectId,
  defaultTypeId,
  onClose,
  onSaved,
}: BodyProps) {
  const activeSubjects = subjects.filter((s) => !s.archived);

  const startSubject =
    session?.subjectId ??
    (activeSubjects.some((s) => s.id === defaultSubjectId)
      ? defaultSubjectId
      : activeSubjects[0]?.id);
  const startType =
    session?.activityTypeId ??
    (types.some((t) => t.id === defaultTypeId) ? defaultTypeId : types[0]?.id);

  const [subjectId, setSubjectId] = useState(String(startSubject ?? ''));
  const [typeId, setTypeId] = useState(String(startType ?? ''));
  const [date, setDate] = useState(() =>
    toDayKey(session?.startAt ?? Date.now()),
  );
  const [time, setTime] = useState(() =>
    toTimeInput(session?.startAt ?? Date.now()),
  );
  const [hours, setHours] = useState(() =>
    String(Math.floor((session?.durationSec ?? 1800) / 3600)),
  );
  const [minutes, setMinutes] = useState(() =>
    String(Math.floor(((session?.durationSec ?? 1800) % 3600) / 60)),
  );
  const [note, setNote] = useState(session?.note ?? '');

  const [errors, setErrors] = useState<SessionErrors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (subjects.length === 0) {
    return (
      <div className="mt-4 flex flex-col gap-4">
        <p className="text-stone-600">
          Чтобы добавить сессию, сначала создайте хотя бы один предмет.
        </p>
        <Link to="/subjects" className="font-semibold text-indigo-700">
          Перейти к предметам
        </Link>
        <Button variant="secondary" onClick={onClose}>
          Закрыть
        </Button>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const startAt = fromInputs(date, time);
    const durationSec =
      (Number(hours) || 0) * 3600 + (Number(minutes) || 0) * 60;
    const raw = {
      subjectId: subjectId === '' ? null : Number(subjectId),
      activityTypeId: typeId === '' ? null : Number(typeId),
      startAt,
      durationSec,
    };

    const found = validateSessionInput(raw);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    const payload: SessionInput = {
      subjectId: raw.subjectId!,
      activityTypeId: raw.activityTypeId!,
      startAt: startAt!,
      durationSec,
      note,
    };
    setBusy(true);
    try {
      if (session) await sessionActions.update(session.id, payload);
      else await sessionActions.create(payload);
      onSaved?.(payload);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof SessionError
          ? err.message
          : 'Не удалось сохранить сессию',
      );
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="mt-4 flex flex-col gap-4">
        <Field label="Предмет" error={errors.subjectId}>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className={`${inputCls} ${border(errors.subjectId)}`}
          >
            <option value="" disabled>
              Выберите предмет
            </option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.archived ? ' (архив)' : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Тип активности" error={errors.activityTypeId}>
          <select
            value={typeId}
            onChange={(e) => setTypeId(e.target.value)}
            className={`${inputCls} ${border(errors.activityTypeId)}`}
          >
            <option value="" disabled>
              Выберите тип
            </option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="flex gap-3">
          <Field label="Дата" error={errors.startAt}>
            <input
              type="date"
              value={date}
              // oxlint-disable-next-line react/purity
              max={toDayKey(Date.now())}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputCls} ${border(errors.startAt)}`}
            />
          </Field>
          <Field label="Начало">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`${inputCls} ${border(errors.startAt)}`}
            />
          </Field>
        </div>

        <div className="flex gap-3">
          <Field label="Часы">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={24}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className={`${inputCls} ${border(errors.durationSec)}`}
            />
          </Field>
          <Field label="Минуты" error={errors.durationSec}>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={59}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className={`${inputCls} ${border(errors.durationSec)}`}
            />
          </Field>
        </div>

        <Field label="Заметка">
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Необязательно"
            className={`${inputCls} ${border()} py-3`}
          />
        </Field>

        {formError && (
          <p role="alert" className="text-sm text-rose-700">
            {formError}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="submit" disabled={busy} className="sm:min-w-36">
            Сохранить
          </Button>
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Отмена
          </Button>
          {session && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
              className="border-rose-700 text-rose-700 sm:mr-auto"
            >
              Удалить
            </Button>
          )}
        </div>
      </form>

      {session && (
        <ConfirmDialog
          open={confirmDelete}
          variant="danger"
          title="Удалить сессию?"
          description="Действие нельзя отменить. Из статистики она тоже исчезнет."
          confirmLabel="Удалить"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await sessionActions.remove(session.id);
            onClose();
          }}
        />
      )}
    </>
  );
}
