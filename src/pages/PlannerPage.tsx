import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  Download,
  Edit3,
  Link2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { StudyTask } from '../types/database';
import { getPaperProgress, getUnitProgress } from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';
import { Badge, getPriorityTone } from '../components/Badge';
import { SyllabusSearchPicker } from '../components/SyllabusSearchPicker';

type TaskFilter = 'all' | 'pending' | 'completed';

export const PlannerPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    overallProgress,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    toggleBookmark,
    updatePreferences,
    resolveItemRef,
    getItemLink,
    resetAllProgressAndData,
    importPersistedData,
  } = useLearning();

  // Task form state (used for both Create & Edit)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [dueDate, setDueDate] = useState('');
  const [linked, setLinked] = useState<{
    id: string;
    kind: 'lesson' | 'syllabus' | 'collection' | '';
  }>({ id: '', kind: '' });

  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setNotes('');
    setPriority('Medium');
    setDueDate('');
    setLinked({ id: '', kind: '' });
  };

  const startEdit = (task: StudyTask) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setNotes(task.notes);
    setPriority(task.priority);
    setDueDate(task.dueDate);
    setLinked({
      id: task.linkedItemId,
      kind: task.linkedItemKind,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTaskId) {
      updateTask(editingTaskId, {
        title: title.trim(),
        notes: notes.trim(),
        priority,
        dueDate,
        linkedItemId: linked.id,
        linkedItemKind: linked.kind,
      });
    } else {
      addTask({
        title: title.trim(),
        notes: notes.trim(),
        priority,
        dueDate,
        completed: false,
        linkedItemId: linked.id,
        linkedItemKind: linked.kind,
      });
    }
    resetForm();
  };

  const filteredTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (taskFilter === 'pending') return !t.completed;
      if (taskFilter === 'completed') return t.completed;
      return true;
    });
  }, [state.tasks, taskFilter]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nasu-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
      setImportMessage(
        res.ok ? 'Backup imported successfully.' : res.error || 'Import failed.'
      );
      setTimeout(() => setImportMessage(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!db) return null;

  const pendingCount = state.tasks.filter((t) => !t.completed).length;
  const completedTaskCount = state.tasks.filter((t) => t.completed).length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* Header & Preferences */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Study Planner & Progress Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track syllabus mastery, organize study tasks linked to real topics, and manage bookmarks locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="target-service-group"
              className="text-xs font-medium text-slate-600"
            >
              Target Paper 3 Group:
            </label>
            <select
              id="target-service-group"
              value={state.preferences.targetServiceGroup}
              onChange={(e) =>
                updatePreferences({ targetServiceGroup: e.target.value })
              }
              className="max-w-[230px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="">All 5 Groups (combined)</option>
              {db.paper3Groups.map((g) => (
                <option key={g} value={g}>
                  {g.split('(')[0].trim()}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={state.preferences.showOutdatedWarnings}
              onChange={(e) =>
                updatePreferences({ showOutdatedWarnings: e.target.checked })
              }
              className="rounded border-slate-300 text-blue-700 focus:ring-0"
            />
            Show freshness warnings
          </label>
        </div>
      </div>

      {/* Progress Summary Across Exam Stages */}
      <section className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Overall Preparation Progress
              </h2>
              <p className="text-xs text-slate-500">
                {state.preferences.targetServiceGroup
                  ? `Calculated for Paper 1 + Paper 2 + ${
                      state.preferences.targetServiceGroup.split('(')[0].trim()
                    } + Final Stage`
                  : 'Calculated across all Papers and Service Groups'}
              </p>
            </div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {overallProgress.percentage}%
            </div>
          </div>
          <div className="mt-3">
            <ProgressBar
              completed={overallProgress.completed}
              total={overallProgress.total}
              showLabel
              size="md"
            />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {db.papers.map((paper) => {
              const prog = getPaperProgress(
                paper,
                completedLessonSet,
                completedTopicSet,
                state.preferences.targetServiceGroup || undefined
              );
              return (
                <Link
                  key={paper.name}
                  to={`/courses?paper=${encodeURIComponent(paper.name)}`}
                  className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span className="truncate">{paper.name}</span>
                    <span className="font-mono text-slate-600">
                      {prog.percentage}%
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      completed={prog.completed}
                      total={prog.total}
                      showLabel
                      size="xs"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 12-Col Grid: Study Planner (7 cols) + Bookmarks / History / Units (5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Study Planner / To-Do List */}
        <section className="space-y-5 lg:col-span-7">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {editingTaskId ? 'Edit Study Task' : 'New Study Task'}
              </h2>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What do you plan to study or revise?"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'High' | 'Medium' | 'Low')
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="High">High priority</option>
                    <option value="Medium">Medium priority</option>
                    <option value="Low">Low priority</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Due date (optional)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Associate with syllabus topic or lesson (optional)
                </label>
                <SyllabusSearchPicker value={linked} onChange={setLinked} />
              </div>

              <div>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notes, page numbers, or practice targets (optional)..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingTaskId ? 'Update Task' : 'Add Study Task'}
                </button>
              </div>
            </form>
          </div>

          {/* Task List */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-sm font-semibold text-slate-900">
                Tasks ({pendingCount} pending · {completedTaskCount} done)
              </div>
              <div className="flex gap-1">
                {(['all', 'pending', 'completed'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTaskFilter(f)}
                    className={`rounded px-2.5 py-1 text-xs font-medium capitalize ${
                      taskFilter === f
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                {state.tasks.length === 0
                  ? 'No study tasks yet. Create a task above or add one directly from any syllabus topic or lesson.'
                  : 'No tasks match this filter.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredTasks.map((task) => {
                  const linkedRef =
                    task.linkedItemId && task.linkedItemKind
                      ? resolveItemRef(task.linkedItemKind, task.linkedItemId)
                      : null;

                  return (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 px-4 py-3.5 hover:bg-slate-50/70"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          task.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              task.completed
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {task.title}
                          </span>
                          <Badge tone={getPriorityTone(task.priority)}>
                            {task.priority}
                          </Badge>
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                              <Calendar className="h-3 w-3" />
                              {task.dueDate}
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <p className="text-xs text-slate-600">{task.notes}</p>
                        )}

                        {linkedRef && task.linkedItemKind && (
                          <Link
                            to={getItemLink(task.linkedItemKind, task.linkedItemId)}
                            className="inline-flex max-w-full items-center gap-1.5 rounded border border-blue-200 bg-blue-50/60 px-2 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                          >
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{linkedRef.title}</span>
                          </Link>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          title="Edit task"
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          title="Delete task"
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: Bookmarks, Recently Viewed, Unit Progress, Backup */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Bookmarks */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Bookmark className="h-4 w-4 text-amber-600" />
                Bookmarks ({state.bookmarks.length})
              </div>
            </div>
            {state.bookmarks.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">
                Bookmark any syllabus topic, video lesson, or PYQ set while studying to save it here.
              </div>
            ) : (
              <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
                {state.bookmarks.map((bm) => {
                  const ref = resolveItemRef(bm.kind, bm.id);
                  if (!ref) return null;
                  return (
                    <div
                      key={`${bm.kind}:${bm.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-slate-50"
                    >
                      <Link
                        to={getItemLink(bm.kind, bm.id)}
                        className="min-w-0 flex-1"
                      >
                        <div className="truncate font-medium text-slate-900 hover:text-blue-700">
                          {ref.title}
                        </div>
                        {ref.subtitle && (
                          <div className="truncate text-[11px] text-slate-500">
                            {ref.subtitle}
                          </div>
                        )}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(bm.id, bm.kind)}
                        title="Remove bookmark"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recently Viewed */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-slate-500" />
              Recently Viewed ({state.recentlyViewed.length})
            </div>
            {state.recentlyViewed.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">
                Lessons and syllabus topics you open will appear here for quick continuation.
              </div>
            ) : (
              <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
                {state.recentlyViewed.slice(0, 10).map((rv) => {
                  const ref = resolveItemRef(rv.kind, rv.id);
                  if (!ref) return null;
                  const link =
                    rv.videoId && rv.kind !== 'syllabus'
                      ? `${getItemLink(rv.kind, rv.id)}?v=${encodeURIComponent(rv.videoId)}`
                      : getItemLink(rv.kind, rv.id);
                  return (
                    <Link
                      key={`${rv.kind}:${rv.id}`}
                      to={link}
                      className="block px-4 py-2.5 text-xs hover:bg-slate-50"
                    >
                      <div className="truncate font-medium text-slate-900 hover:text-blue-700">
                        {ref.title}
                      </div>
                      {ref.subtitle && (
                        <div className="truncate text-[11px] text-slate-500">
                          {ref.subtitle}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Paper 1 Unit Progress */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900">
              Paper 1 Progress by Unit
            </div>
            <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto px-4 py-2">
              {db.unitOrder.map((unit) => {
                const unitLessons = db.lessonsByUnit.get(unit) || [];
                const prog = getUnitProgress(unitLessons, completedLessonSet);
                return (
                  <div key={unit} className="space-y-1.5 py-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={`/courses?paper=Paper%201&q=${encodeURIComponent(unit.split(' ')[0])}`}
                        className="truncate font-medium text-slate-800 hover:text-blue-700 hover:underline"
                      >
                        {unit}
                      </Link>
                      <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                        {prog.completed}/{prog.total}
                      </span>
                    </div>
                    <ProgressBar
                      completed={prog.completed}
                      total={prog.total}
                      size="xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Local Storage Backup & Reset */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900">
              Local Study Data (Browser Storage)
            </div>
            <p className="text-[11px] text-slate-500">
              Export your progress, tasks, and bookmarks as JSON or restore on another device.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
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
                  className="inline-flex items-center gap-1.5 rounded border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Data
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllProgressAndData();
                      setConfirmReset(false);
                    }}
                    className="rounded bg-rose-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            {importMessage && (
              <p className="text-xs font-medium text-blue-700">{importMessage}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
