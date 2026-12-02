import React, { useMemo, useState } from 'react';
import { Search, X, Link2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';

interface PickedItem {
  id: string;
  kind: 'lesson' | 'syllabus' | 'collection' | '';
}

interface SyllabusSearchPickerProps {
  value: PickedItem;
  onChange: (next: PickedItem) => void;
}

interface OptionItem {
  id: string;
  kind: 'lesson' | 'syllabus' | 'collection';
  label: string;
  meta: string;
  searchBlob: string;
}

export const SyllabusSearchPicker: React.FC<SyllabusSearchPickerProps> = ({
  value,
  onChange,
}) => {
  const { db, resolveItemRef } = useLearning();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const options = useMemo<OptionItem[]>(() => {
    if (!db) return [];
    const list: OptionItem[] = [];

    for (const l of db.lessons) {
      list.push({
        id: l.Topic_ID,
        kind: 'lesson',
        label: `${l.Lesson_EN} (${l.Lesson_NE})`,
        meta: `${l.Paper} · ${l.Unit} · ${l.Topic_ID}`,
        searchBlob: `${l.Topic_ID} ${l.Lesson_EN} ${l.Lesson_NE} ${l.Unit} ${l.Parent_Syllabus_Topic} ${l.Parent_English}`.toLowerCase(),
      });
    }

    for (const col of db.collections) {
      list.push({
        id: col.Topic_ID,
        kind: 'collection',
        label: col.title,
        meta: `${col.Paper} · ${col.videos.length} PYQ/Practice videos`,
        searchBlob: `${col.Topic_ID} ${col.title} ${col.Unit}`.toLowerCase(),
      });
    }

    for (const t of db.syllabusTopics) {
      const display = t.hasEnglishTranslation
        ? `${t.English_Translation} — ${t.Topic}`
        : t.Topic;
      list.push({
        id: t.ID,
        kind: 'syllabus',
        label: display,
        meta: `${t.Paper} · ${t.Group} · ${t.ID}`,
        searchBlob: `${t.ID} ${t.Paper} ${t.Group} ${t.Subject} ${t.Chapter} ${t.Topic} ${t.Subtopic} ${t.English_Translation}`.toLowerCase(),
      });
    }

    return list;
  }, [db]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 30);
    const terms = q.split(/\s+/).filter(Boolean);
    return options
      .filter((opt) => terms.every((term) => opt.searchBlob.includes(term)))
      .slice(0, 40);
  }, [options, query]);

  const selectedRef =
    value.id && value.kind ? resolveItemRef(value.kind, value.id) : null;

  return (
    <div className="relative">
      {selectedRef ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-medium text-blue-900">
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{selectedRef.title}</span>
            </div>
            {selectedRef.subtitle && (
              <div className="truncate text-blue-700/80">{selectedRef.subtitle}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange({ id: '', kind: '' })}
            className="shrink-0 rounded p-1 text-blue-700 hover:bg-blue-100"
            title="Clear syllabus link"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Link to syllabus topic or lesson (optional)..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          {isOpen && (
            <div className="absolute right-0 left-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-xs text-slate-500">
                <span>{filtered.length} matching syllabus items</span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-600 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              {filtered.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-500">
                  No matching syllabus items found.
                </div>
              ) : (
                filtered.map((opt) => (
                  <button
                    key={`${opt.kind}:${opt.id}`}
                    type="button"
                    onClick={() => {
                      onChange({ id: opt.id, kind: opt.kind });
                      setQuery('');
                      setIsOpen(false);
                    }}
                    className="flex w-full flex-col gap-0.5 border-b border-slate-100 px-3 py-2 text-left text-xs last:border-b-0 hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-900 line-clamp-1">
                      {opt.label}
                    </span>
                    <span className="text-slate-500 line-clamp-1">{opt.meta}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
