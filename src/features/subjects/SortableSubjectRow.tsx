import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Subject } from '../../db/types';
import { Button } from '../../shared/ui/Button';

interface Props {
  subject: Subject;
  onEdit: () => void;
  onArchive: () => void;
}

const small = 'min-h-11 px-3.5 text-sm';

export function SortableSubjectRow({ subject, onEdit, onArchive }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: subject.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex flex-wrap items-center gap-2 rounded-2xl border bg-white px-2 py-2 ${
        isDragging
          ? 'relative z-20 border-2 border-indigo-700 shadow-xl'
          : 'border-stone-200'
      }`}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Перетащить: ${subject.name}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg
                   text-stone-600 select-none active:cursor-grabbing"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="9" cy="6" r="1.7" />
          <circle cx="15" cy="6" r="1.7" />
          <circle cx="9" cy="12" r="1.7" />
          <circle cx="15" cy="12" r="1.7" />
          <circle cx="9" cy="18" r="1.7" />
          <circle cx="15" cy="18" r="1.7" />
        </svg>
      </button>
      <span
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: subject.color }}
      />
      <span className="min-w-28 flex-1 font-semibold">{subject.name}</span>
      <div className="ml-auto flex gap-2">
        <Button variant="secondary" className={small} onClick={onEdit}>
          Править
        </Button>
        <Button variant="secondary" className={small} onClick={onArchive}>
          В архив
        </Button>
      </div>
    </li>
  );
}
