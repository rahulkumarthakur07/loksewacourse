import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, Play } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { getPaperProgress } from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';

export const LandingPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    overallProgress,
    continueTarget,
    toggleTaskComplete,
    resolveItemRef,
    getItemLink,
  } = useLearning();

  if (!db) return null;

  const pendingTasks = state.tasks.filter((t) => !t.completed).slice(0, 4);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-5 sm:px-6 lg:py-8">
      {/* 1. Primary Action: Continue / Start Learning */}
      {continueTarget && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-blue-700">
            {continueTarget.isResume ? 'Continue learning' : 'Start learning'}
          </div>
          <h1 className="mt-1.5 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
            {continueTarget.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{continueTarget.subtitle}</p>

          <Link
            to={continueTarget.route}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:bg-blue-900 sm:w-auto sm:inline-flex"
          >
            <Play className="h-4 w-4 fill-current" />
            {continueTarget.isResume ? 'Continue Lesson' : 'Start First Lesson'}
          </Link>
        </section>
      )}

      {/* 2. Overall Progress Snapshot */}
      <Link
        to="/progress"
        className="block rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900">
            Your Progress
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 tabular-nums">
            {overallProgress.percentage}%
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </span>
        </div>
        <div className="mt-3">
          <ProgressBar
            completed={overallProgress.completed}
            total={overallProgress.total}
            size="md"
          />
        </div>
        <div className="mt-2 text-xs text-slate-500 tabular-nums">
          {overallProgress.completed} of {overallProgress.total} completed
        </div>
      </Link>

      {/* 3. Courses (Papers) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-semibold text-slate-900">Courses</h2>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {db.papers.map((paper) => {
            const prog = getPaperProgress(
              paper,
              completedLessonSet,
              completedTopicSet,
              state.preferences.targetServiceGroup || undefined
            );
            const subtitle = paper.hasMappedVideos
              ? `${prog.total} video lessons`
              : paper.groups.length > 1
              ? `${paper.groups.length} service groups · ${prog.total} topics`
              : `${prog.total} syllabus topics`;

            return (
              <Link
                key={paper.name}
                to={`/courses?paper=${encodeURIComponent(paper.name)}`}
                className="flex min-h-[64px] items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50 active:bg-slate-100"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {paper.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                      {prog.completed}/{prog.total}
                    </span>
                  </div>
                  <ProgressBar
                    completed={prog.completed}
                    total={prog.total}
                    size="xs"
                  />
                  <div className="text-xs text-slate-500">{subtitle}</div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Today's Study Tasks (only if there are pending tasks) */}
      {pendingTasks.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-semibold text-slate-900">Study Tasks</h2>
            <Link
              to="/planner"
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Open Planner
            </Link>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {pendingTasks.map((task) => {
              const linkedRef =
                task.linkedItemId && task.linkedItemKind
                  ? resolveItemRef(task.linkedItemKind, task.linkedItemId)
                  : null;

              return (
                <div
                  key={task.id}
                  className="flex min-h-[54px] items-center gap-3 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(task.id)}
                    aria-label={`Mark "${task.title}" complete`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-transparent transition-colors hover:border-blue-600 active:bg-blue-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-900">
                      {task.title}
                    </div>
                    {linkedRef && task.linkedItemKind && (
                      <Link
                        to={getItemLink(task.linkedItemKind, task.linkedItemId)}
                        className="truncate text-xs text-blue-700 hover:underline"
                      >
                        {linkedRef.title}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
