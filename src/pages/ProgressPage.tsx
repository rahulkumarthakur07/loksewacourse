import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { getPaperProgress, getUnitProgress } from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';

export const ProgressPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    overallProgress,
    continueTarget,
    toggleBookmark,
    updatePreferences,
    resolveItemRef,
    getItemLink,
    resetAllProgressAndData,
    importPersistedData,
  } = useLearning();

  const [showUnits, setShowUnits] = useState(false);
  const [showDataTools, setShowDataTools] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!db) return null;

  const remaining = Math.max(0, overallProgress.total - overallProgress.completed);
  // `unitOrder` now spans every paper — keep this section Paper-1-only (14 units)
  // so its label stays accurate.
  const paper1Units = db.unitOrder.filter(
    (unit) => (db.lessonsByUnit.get(unit) || [])[0]?.Paper === 'Paper 1'
  );

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nasu-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = importPersistedData(text);
      setStatusMsg(res.ok ? 'Backup restored.' : res.error || 'Import failed.');
      setTimeout(() => setStatusMsg(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-5 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Progress</h1>
        {continueTarget && (
          <Link
            to={continueTarget.route}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Continue
          </Link>
        )}
      </div>

      {/* Overall Progress Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Overall Completion
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {overallProgress.completed} completed · {remaining} remaining
            </div>
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {overallProgress.percentage}%
          </div>
        </div>

        <ProgressBar
          completed={overallProgress.completed}
          total={overallProgress.total}
          size="md"
        />

        {/* Target Paper 3 Service Group */}
        <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <label
            htmlFor="progress-service-group"
            className="text-xs font-medium text-slate-600"
          >
            Paper 3 Service Group
          </label>
          <select
            id="progress-service-group"
            value={state.preferences.targetServiceGroup}
            onChange={(e) =>
              updatePreferences({ targetServiceGroup: e.target.value })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="">All 5 Groups</option>
            {db.paper3Groups.map((g) => (
              <option key={g} value={g}>
                {g.split('(')[0].trim()}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Progress by Paper / Stage */}
      <section className="space-y-2.5">
        <h2 className="px-0.5 text-sm font-semibold text-slate-900">
          By Course Stage
        </h2>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {db.papers.map((paper) => {
            const prog = getPaperProgress(
              paper,
              completedLessonSet,
              completedTopicSet,
              state.preferences.targetServiceGroup || undefined
            );
            const left = Math.max(0, prog.total - prog.completed);
            return (
              <Link
                key={paper.name}
                to={`/courses?paper=${encodeURIComponent(paper.name)}`}
                className="flex min-h-[68px] items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-slate-50 active:bg-slate-100"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {paper.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {prog.percentage}%
                    </span>
                  </div>
                  <ProgressBar
                    completed={prog.completed}
                    total={prog.total}
                    size="xs"
                  />
                  <div className="text-xs text-slate-500 tabular-nums">
                    {prog.completed} done · {left} left
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Paper 1 Unit Breakdown (Collapsible) */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setShowUnits((v) => !v)}
          className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-slate-50"
        >
          <span className="text-sm font-semibold text-slate-900">
            Paper 1 Units ({paper1Units.length})
          </span>
          {showUnits ? (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {showUnits && (
          <div className="divide-y divide-slate-100 border-t border-slate-100 px-4">
            {paper1Units.map((unit) => {
              const unitLessons = db.lessonsByUnit.get(unit) || [];
              const prog = getUnitProgress(unitLessons, completedLessonSet);
              return (
                <Link
                  key={unit}
                  to={`/courses?paper=Paper%201&q=${encodeURIComponent(unit.split(' ')[0])}`}
                  className="block py-3 hover:opacity-80"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {unit}
                    </span>
                    <span className="shrink-0 font-mono text-slate-500 tabular-nums">
                      {prog.completed}/{prog.total}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <ProgressBar
                      completed={prog.completed}
                      total={prog.total}
                      size="xs"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Bookmarks (only if user has any) */}
      {state.bookmarks.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-1.5 px-0.5 text-sm font-semibold text-slate-900">
            <Bookmark className="h-4 w-4 text-amber-600" />
            Saved ({state.bookmarks.length})
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {state.bookmarks.map((bm) => {
              const ref = resolveItemRef(bm.kind, bm.id);
              if (!ref) return null;
              return (
                <div
                  key={`${bm.kind}:${bm.id}`}
                  className="flex min-h-[54px] items-center justify-between gap-2 px-4 py-3"
                >
                  <Link
                    to={getItemLink(bm.kind, bm.id)}
                    className="min-w-0 flex-1"
                  >
                    <div className="truncate text-sm font-medium text-slate-900 hover:text-blue-700">
                      {ref.title}
                    </div>
                    {ref.subtitle && (
                      <div className="truncate text-xs text-slate-500">
                        {ref.subtitle}
                      </div>
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(bm.id, bm.kind)}
                    aria-label="Remove saved item"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quiet Local Data & Official PDFs Disclosure */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setShowDataTools((v) => !v)}
          className="flex min-h-[50px] w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <span>Backup, Reset & Official PSC PDFs</span>
          {showDataTools ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showDataTools && (
          <div className="space-y-4 border-t border-slate-100 p-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export Backup
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore Backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Progress
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllProgressAndData();
                      setConfirmReset(false);
                    }}
                    className="min-h-[38px] rounded-lg bg-rose-700 px-3 py-1.5 font-medium text-white hover:bg-rose-800"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] rounded-lg border border-slate-300 px-3 py-1.5 text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {statusMsg && (
              <p className="font-medium text-blue-700">{statusMsg}</p>
            )}

            <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-slate-600">
              <a
                href={db.officialSources.exam_scheme_paper1_computer_test_pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-blue-700"
              >
                Official Paper 1 & CST PDF
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={db.officialSources.paper2_paper3_all_groups_pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-blue-700"
              >
                Official Paper 2 & 3 PDF
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
