import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BookOpen, CheckSquare, ExternalLink, Home, Search } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { SearchCommandModal } from './SearchCommandModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, overallProgress, openSearch, state } = useLearning();

  const pendingTasksCount = state.tasks.filter((t) => !t.completed).length;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-slate-900 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-800 text-xs font-bold tracking-tight text-white">
                NS
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-slate-900">
                  NaSu Prep
                </div>
                <div className="hidden text-[11px] text-slate-500 sm:block">
                  नायब सुब्बा पाठ्यक्रम
                </div>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                <Home className="h-3.5 w-3.5" />
                Overview
              </NavLink>
              <NavLink to="/courses" className={navLinkClass}>
                <BookOpen className="h-3.5 w-3.5" />
                Courses & Syllabus
              </NavLink>
              <NavLink to="/planner" className={navLinkClass}>
                <CheckSquare className="h-3.5 w-3.5" />
                Study Planner
                {pendingTasksCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-800">
                    {pendingTasksCount}
                  </span>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openSearch}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">Search syllabus & videos</span>
              <span className="sm:hidden">Search</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/planner"
              title="Track progress across your chosen exam track"
              className="hidden items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:inline-flex hover:border-slate-300"
            >
              <span className="text-slate-500">Progress</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {overallProgress.percentage}%
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile bottom-strip nav inside header */}
        <div className="flex items-center justify-around border-t border-slate-100 bg-white px-2 py-1.5 md:hidden">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="h-3.5 w-3.5" />
            Overview
          </NavLink>
          <NavLink to="/courses" className={navLinkClass}>
            <BookOpen className="h-3.5 w-3.5" />
            Courses
          </NavLink>
          <NavLink to="/planner" className={navLinkClass}>
            <CheckSquare className="h-3.5 w-3.5" />
            Planner
            {pendingTasksCount > 0 && (
              <span className="rounded-full bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-800">
                {pendingTasksCount}
              </span>
            )}
          </NavLink>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1">
            <div className="font-medium text-slate-700">
              {db?.project ?? 'NaSu (Nayab Subba) Loksewa Preparation Platform'}
            </div>
            <div>
              Source-of-truth dataset generated{' '}
              <span className="font-mono">
                {db?.generated ? db.generated.replace('T', ' ') : '—'}
              </span>
              . Progress & study tasks are saved locally in your browser.
            </div>
          </div>

          {db?.officialSources && (
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={db.officialSources.exam_scheme_paper1_computer_test_pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700"
              >
                Official Paper 1 & CST PDF
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={db.officialSources.paper2_paper3_all_groups_pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-700"
              >
                Official Paper 2 & 3 PDF
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </footer>

      <SearchCommandModal />
    </div>
  );
};
