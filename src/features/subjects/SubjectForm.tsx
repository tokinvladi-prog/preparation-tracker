import { useState, type FormEvent } from 'react';
import type { Subject } from '../../db/types';
import { subjectActions, SubjectError } from './hooks';
import { SUBJECT_COLORS } from './subjectColors';
import { Modal } from '../../shared/ui/Modal';
import { Button } from '../../shared/ui/Button';

interface Props {
  open: boolean;
  subject?: Subject;
  onClose: () => void;
}

export function SubjectForm({ open, subject, onClose }: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={subject ? 'Редактирование предмета' : 'Новый предмет'}
    >
      <FormBody subject={subject} onClose={onClose} />
    </Modal>
  );
}

function FormBody({ subject, onClose }: Omit<Props, 'open'>) {
  const [name, setName] = useState(subject?.name ?? '');
  const [color, setColor] = useState<string>(
    subject?.color ?? SUBJECT_COLORS[0].value,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (subject) await subjectActions.update(subject.id, { name, color });
      else await subjectActions.create({ name, color });
      onClose();
    } catch (err) {
      setError(
        err instanceof SubjectError
          ? err.message
          : 'Не удалось сохранить предмет',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm text-stone-600">
        Название
        <input
          autoFocus
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={error ? true : undefined}
          className="min-h-12 rounded-xl border border-stone-500 px-3.5 text-base text-stone-900"
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm text-stone-600">Цвет</legend>
        <div className="flex flex-wrap gap-2.5">
          {SUBJECT_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-label={c.name}
              aria-pressed={c.value === color}
              onClick={() => setColor(c.value)}
              style={{ backgroundColor: c.value }}
              className={`size-11 rounded-full ${
                c.value === color ? 'ring-2 ring-stone-900 ring-offset-2' : ''
              }`}
            />
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}

      <Button type="submit" fullWidth disabled={busy}>
        Сохранить
      </Button>
      <Button variant="secondary" fullWidth disabled={busy} onClick={onClose}>
        Отмена
      </Button>
    </form>
  );
}
