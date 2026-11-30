import { NavLink } from 'react-router';

export default function MorePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-5 lg:p-10">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Предметы</h1>
      </header>
      <main>
        <nav className="bg-white flex flex-col rounded-2xl border border-stone-200">
          <NavLink
            className="flex min-h-14 w-full items-center justify-between
                  px-4 font-semibold transition-colors border-b border-stone-200"
            to="/subjects"
          >
            Предметы
            <span aria-hidden="true" className="text-xl text-stone-600">
              ›
            </span>
          </NavLink>
          <NavLink
            className="flex min-h-14 w-full items-center justify-between
                  px-4 font-semibold transition-colors"
            to="/settings"
          >
            Настройки
            <span aria-hidden="true" className="text-xl text-stone-600">
              ›
            </span>
          </NavLink>
        </nav>
      </main>
    </div>
  );
}
