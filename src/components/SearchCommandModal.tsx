import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FileText, PlayCircle, Search, X } from 'lucide-react';
import { useLearning } from '../context/LearningContext';

interface SearchResult {
  id: string;
  kind: 'lesson' | 'syllabus' | 'collection' | 'video';
  title: string;
  subtitle: string;
  badge: string;
  route: string;
  score: number;
}

export const SearchCommandModal: React.FC = () => {
  const { db, isSearchOpen, closeSearch } = useLearning();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isSearchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    if (!db) return [];
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show helpful top entry points when query is empty
      const initial: SearchResult[] = [];
      for (const col of db.collections) {
        initial.push({
          id: col.Topic_ID,
          kind: 'collection',
          title: col.title,
          subtitle: `${col.videos.length} PYQ, Practice & Orientation videos`,
          badge: col.Topic_ID,
          route: `/learn/${encodeURIComponent(col.Topic_ID)}`,
          score: 100,
        });
      }
      for (const l of db.lessons.slice(0, 6)) {
        initial.push({
          id: l.Topic_ID,
          kind: 'lesson',
          title: `${l.Lesson_EN} (${l.Lesson_NE})`,
          subtitle: `${l.Unit} · ${l.videos.length} video${l.videos.length === 1 ? '' : 's'}`,
          badge: l.Topic_ID,
          route: `/learn/${encodeURIComponent(l.Topic_ID)}`,
          score: 90,
        });
      }
      return initial;
    }

    const terms = q.split(/\s+/).filter(Boolean);
    const hits: SearchResult[] = [];

    for (const l of db.lessons) {
      const hay = `${l.Topic_ID} ${l.Lesson_EN} ${l.Lesson_NE} ${l.Unit} ${l.Parent_Syllabus_Topic} ${l.Parent_English} ${l.Primary_Title}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        const titleMatch =
          l.Lesson_EN.toLowerCase().includes(q) || l.Lesson_NE.toLowerCase().includes(q);
        hits.push({
          id: l.Topic_ID,
          kind: 'lesson',
          title: `${l.Lesson_EN} — ${l.Lesson_NE}`,
          subtitle: `${l.Unit} · ${l.videos.length} video${l.videos.length === 1 ? '' : 's'}`,
          badge: l.Topic_ID,
          route: `/learn/${encodeURIComponent(l.Topic_ID)}`,
          score: titleMatch ? 120 : 80,
        });
      }
    }

    for (const t of db.syllabusTopics) {
      const hay = `${t.ID} ${t.Paper} ${t.Group} ${t.Subject} ${t.Section} ${t.Chapter} ${t.Topic} ${t.Subtopic} ${t.English_Translation} ${t.keywordAtoms.join(' ')}`.toLowerCase();
      if (terms.every((term) => hay.includes(term))) {
        hits.push({
          id: t.ID,
          kind: 'syllabus',
          title: t.hasEnglishTranslation ? t.English_Translation : t.Topic,
          subtitle: `${t.Paper} · ${t.Group} · ${t.Topic}`,
          badge: t.ID,
          route: `/learn/syllabus/${encodeURIComponent(t.ID)}`,
          score: t.Topic.toLowerCase().includes(q) ? 105 : 70,
        });
      }
    }

    const seenVideoKeys = new Set<string>();
    for (const v of db.allVideos) {
      if (seenVideoKeys.has(v.key)) continue;
      const hay = `${v.Video_Title} ${v.Channel} ${v.Teacher} ${v.Playlist_Title} ${v.Lesson}`.toLowerCase();
      if (terms.every((term) => hay.includes(term))) {
        seenVideoKeys.add(v.key);
        const isCollection = v.Topic_ID.endsWith('-ALL');
        const route = isCollection
          ? `/learn/${encodeURIComponent(v.Topic_ID)}?v=${encodeURIComponent(v.Video_ID)}`
          : `/learn/${encodeURIComponent(v.Topic_ID)}?v=${encodeURIComponent(v.Video_ID)}`;
        hits.push({
          id: v.key,
          kind: 'video',
          title: v.Video_Title,
          subtitle: `${v.Channel}${v.hasExplicitTeacher ? ` · ${v.Teacher}` : ''} · ${v.Duration} · ${v.Lesson}`,
          badge: v.Coverage,
          route,
          score: v.Video_Title.toLowerCase().includes(q) ? 95 : 60,
        });
      }
    }

    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, 35);
  }, [db, query]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-16 sm:pt-24"
      onClick={closeSearch}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Nepali or English syllabus, lessons, YouTube lectures, teachers, channels..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={closeSearch}
            className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 hover:bg-slate-100"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No syllabus topics, lessons, or videos matched "{query}".
            </div>
          ) : (
            results.map((item) => {
              const Icon =
                item.kind === 'video' || item.kind === 'collection'
                  ? PlayCircle
                  : item.kind === 'lesson'
                  ? BookOpen
                  : FileText;
              return (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => {
                    closeSearch();
                    navigate(item.route);
                  }}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-slate-900">
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {item.badge}
                      </span>
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
