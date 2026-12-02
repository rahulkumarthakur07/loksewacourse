import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Check,
  Edit3,
  Link2,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { StudyTask } from '../types/database';
import { SyllabusSearchPicker } from '../components/SyllabusSearchPicker';

type TaskFilter = 'pending' | 'completed' | 'all';

export const PlannerPage: React.FC = () => {
  const {
    db,
    state,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    resolveItemRef,
    getItemLink,
  } = useLearning();

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [linked, setLinked] = useState<{
    id: string;
    kind: 'lesson' | 'syllabus' | 'collection' | '';
  }>({ id: '', kind: '' });
  const [showOptions, setShowOptions] = useState(false);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('pending');

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setDueDate('');
    setLinked({ id: '', kind: '' });
    setShowOptions(false);
  };

  const startEdit = (task: StudyTask) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDueDate(task.dueDate);
    setLinked({ id: task.linkedItemId, kind: task.linkedItemKind });
    setShowOptions(Boolean(task.dueDate || task.linkedItemId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTaskId) {
      updateTask(editingTaskId, {
        title: title.trim(),
        dueDate,
        linkedItemId: linked.id,
        linkedItemKind: linked.kind,
      });
    } else {
      addTask({
        title: title.trim(),
        notes: '',
        priority: 'Medium',
        dueDate,
        completed: false,
        linkedItemId: linked.id,
        linkedItemKind: linked.kind,
      });
    }
    resetForm();
  };

  const pendingCount = useMemo(
    () => state.tasks.filter((t) => !t.completed).length,
    [state.tasks]
  );
  const completedCount = state.tasks.length - pendingCount;

  const filteredTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (taskFilter === 'pending') return !t.completed;
      if (taskFilter === 'completed') return t.completed;
      return true;
    });
  }, [state.tasks, taskFilter]);

  if (!db) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Planner</h1>
        <span className="text-xs text-slate-500 tabular-nums">
          {pendingCount} to do · {completedCount} done
        </span>
      </div>

      {/* Fast Inline Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              editingTaskId ? 'Edit study task...' : 'Add a study task...'
            }
            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            aria-label="Link lesson or set date"
            title="Link lesson or set date"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              showOptions || linked.id || dueDate
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 active:bg-blue-900"
          >
            <Plus className="h-4 w-4" />
            <span>{editingTaskId ? 'Save' : 'Add'}</span>
          </button>
        </div>

        {showOptions && (
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <SyllabusSearchPicker value={linked} onChange={setLinked} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="task-due-date"
                  className="text-xs font-medium text-slate-600"
                >
                  Due date
                </label>
                <input
                  id="task-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>

              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel edit
                </button>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Simple Filter Pills */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { id: 'pending', label: `To do (${pendingCount})` },
            { id: 'completed', label: `Done (${completedCount})` },
            { id: 'all', label: `All (${state.tasks.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTaskFilter(tab.id)}
            className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors ${
              taskFilter === tab.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredTasks.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-slate-500">
            {state.tasks.length === 0
              ? 'No study tasks yet. Add one above to get started.'
              : taskFilter === 'pending'
              ? 'All tasks completed.'
              : 'No completed tasks yet.'}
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
                  className="flex min-h-[60px] items-start gap-3 px-4 py-3.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(task.id)}
                    aria-label={
                      task.completed ? 'Mark task incomplete' : 'Mark task complete'
                    }
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      task.completed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent hover:border-blue-600'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div
                      className={`text-sm font-medium leading-snug ${
                        task.completed
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </div>

                    {(linkedRef || task.dueDate) && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {linkedRef && task.linkedItemKind && (
                          <Link
                            to={getItemLink(task.linkedItemKind, task.linkedItemId)}
                            className="inline-flex max-w-full items-center gap-1 text-blue-700 hover:underline"
                          >
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{linkedRef.title}</span>
                          </Link>
                        )}
                        {task.dueDate && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <Calendar className="h-3 w-3" />
                            {task.dueDate}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => startEdit(task)}
                      aria-label="Edit task"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label="Delete task"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
