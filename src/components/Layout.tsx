import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BarChart3, BookOpen, CheckSquare, Home, Search } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { SearchCommandModal } from './SearchCommandModal';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/courses', label: 'Courses', icon: BookOpen, end: false },
  { to: '/progress', label: 'Progress', icon: BarChart3, end: false },
  { to: '/planner', label: 'Planner', icon: CheckSquare, end: false },
] as const;

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { openSearch, state } = useLearning();
  const location = useLocation();
  const pendingTasks = state.tasks.filter((t) => !t.completed).length;

  const isLearnRoute = location.pathname.startsWith('/learn');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-14 items-center gap-2.5 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white">
              NS
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              NaSu Prep
            </span>
          </Link>
        </div>

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={openSearch}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              Search
            </span>
            <kbd className="font-mono text-[10px] text-slate-400">⌘K</kbd>
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => {
                const active =
                  isActive || (to === '/courses' && isLearnRoute);
                return `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`;
              }}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </span>
              {to === '/planner' && pendingTasks > 0 && (
                <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                  {pendingTasks}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-xs font-bold text-white">
              NS
            </span>
            <span className="text-sm font-semibold text-slate-900">
              NaSu Prep
            </span>
          </Link>

          <button
            type="button"
            onClick={openSearch}
            aria-label="Search lessons and topics"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 active:bg-slate-100"
          >
            <Search className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 pb-24 lg:pb-10">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Bottom navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/98 backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => {
                const active =
                  isActive || (to === '/courses' && isLearnRoute);
                return `relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500 active:text-slate-900'
                }`;
              }}
            >
              {({ isActive }) => {
                const active =
                  isActive || (to === '/courses' && isLearnRoute);
                return (
                  <>
                    {active && (
                      <span className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-700" />
                    )}
                    <span className="relative">
                      <Icon
                        className={`h-5 w-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                      />
                      {to === '/planner' && pendingTasks > 0 && (
                        <span className="absolute -top-1 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-700 px-1 font-mono text-[9px] font-semibold text-white">
                          {pendingTasks > 9 ? '9+' : pendingTasks}
                        </span>
                      )}
                    </span>
                    <span>{label}</span>
                  </>
                );
              }}
            </NavLink>
          ))}
        </div>
      </nav>

      <SearchCommandModal />
    </div>
  );
};
