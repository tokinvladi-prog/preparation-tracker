import { useDroppable } from '@dnd-kit/core';

export const ARCHIVE_ID = 'archive';

interface Props {
  count: number;
  expanded: boolean;
  dragging: boolean;
  onToggle: () => void;
}

export function ArchiveBar({ count, expanded, dragging, onToggle }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: ARCHIVE_ID });

  const state = isOver
    ? 'border-indigo-700 bg-indigo-50'
    : dragging
      ? 'border-dashed border-indigo-700 bg-white'
      : 'border-stone-200 bg-white';

  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className={`sticky bottom-4 z-10 flex min-h-14 w-full items-center justify-between
                  rounded-2xl border-2 px-4 font-semibold shadow-sm transition-colors ${state}`}
    >
      {isOver
        ? 'Отпустите, чтобы архивировать'
        : dragging
          ? 'Перетащите сюда, чтобы архивировать'
          : `Архив · ${count}`}
      <span aria-hidden="true" className="text-xl text-stone-600">
        {expanded ? '⌄' : '›'}
      </span>
    </button>
  );
}
