import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { loadCourseDatabase } from '../data/databaseAdapter';
import {
  DEFAULT_PERSISTED_STATE,
  loadPersistedState,
  savePersistedState,
  type PersistedLearningState,
} from '../storage/localStorage';
import type {
  BookmarkItem,
  NormalizedDatabase,
  RecentItem,
  StudyItemRef,
  StudyTask,
  UserPreferences,
} from '../types/database';
import { getOverallTrackProgress, type ProgressMetric } from '../utils/progress';

export interface ContinueTarget {
  kind: 'lesson' | 'syllabus' | 'collection';
  id: string;
  title: string;
  subtitle: string;
  route: string;
  isResume: boolean;
}

interface LearningContextValue {
  db: NormalizedDatabase | null;
  loading: boolean;
  error: string | null;
  state: PersistedLearningState;
  completedLessonSet: Set<string>;
  completedTopicSet: Set<string>;
  watchedVideoSet: Set<string>;
  bookmarkMap: Map<string, BookmarkItem>;
  overallProgress: ProgressMetric;
  paper1Progress: ProgressMetric;
  continueTarget: ContinueTarget | null;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  toggleLessonComplete: (lessonId: string) => void;
  setLessonComplete: (lessonId: string, complete: boolean) => void;
  toggleSyllabusTopicComplete: (topicId: string) => void;
  setTopicLessonsComplete: (lessonIds: string[], complete: boolean) => void;
  toggleVideoWatched: (videoKey: string) => void;
  markVideoWatched: (videoKey: string) => void;
  toggleBookmark: (id: string, kind: 'lesson' | 'syllabus' | 'collection') => void;
  isBookmarked: (id: string, kind: 'lesson' | 'syllabus' | 'collection') => boolean;
  recordRecentView: (
    id: string,
    kind: 'lesson' | 'syllabus' | 'collection',
    videoId?: string
  ) => void;
  addTask: (
    input: Omit<StudyTask, 'id' | 'createdAt' | 'updatedAt'>
  ) => StudyTask;
  updateTask: (
    id: string,
    patch: Partial<Omit<StudyTask, 'id' | 'createdAt'>>
  ) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resolveItemRef: (
    kind: 'lesson' | 'syllabus' | 'collection',
    id: string
  ) => StudyItemRef | null;
  getItemLink: (kind: 'lesson' | 'syllabus' | 'collection', id: string) => string;
  resetAllProgressAndData: () => void;
  importPersistedData: (jsonText: string) => { ok: boolean; error?: string };
}

const LearningContext = createContext<LearningContextValue | null>(null);

function makeBookmarkKey(kind: string, id: string): string {
  return `${kind}::${id}`;
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState<NormalizedDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<PersistedLearningState>(() => loadPersistedState());
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    loadCourseDatabase()
      .then((loaded) => {
        if (!active) return;
        setDb(loaded);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load course database');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const completedLessonSet = useMemo(
    () => new Set(state.completedLessonIds),
    [state.completedLessonIds]
  );
  const completedTopicSet = useMemo(
    () => new Set(state.completedTopicIds),
    [state.completedTopicIds]
  );
  const watchedVideoSet = useMemo(
    () => new Set(state.watchedVideoKeys),
    [state.watchedVideoKeys]
  );

  const bookmarkMap = useMemo(() => {
    const m = new Map<string, BookmarkItem>();
    for (const b of state.bookmarks) {
      m.set(makeBookmarkKey(b.kind, b.id), b);
    }
    return m;
  }, [state.bookmarks]);

  const overallProgress = useMemo(() => {
    if (!db) return { completed: 0, total: 0, percentage: 0 };
    return getOverallTrackProgress(
      db,
      completedLessonSet,
      completedTopicSet,
      state.preferences.targetServiceGroup || undefined
    );
  }, [db, completedLessonSet, completedTopicSet, state.preferences.targetServiceGroup]);

  const paper1Progress = useMemo(() => {
    if (!db) return { completed: 0, total: 0, percentage: 0 };
    const paper1Lessons = db.lessons.filter((l) => l.Paper === 'Paper 1');
    const total = paper1Lessons.length;
    const completed = paper1Lessons.filter((l) =>
      completedLessonSet.has(l.Topic_ID)
    ).length;
    return {
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [db, completedLessonSet]);

  const getItemLink = useCallback(
    (kind: 'lesson' | 'syllabus' | 'collection', id: string): string => {
      if (kind === 'syllabus') {
        return `/learn/syllabus/${encodeURIComponent(id)}`;
      }
      return `/learn/${encodeURIComponent(id)}`;
    },
    []
  );

  const resolveItemRef = useCallback(
    (kind: 'lesson' | 'syllabus' | 'collection', id: string): StudyItemRef | null => {
      if (!db || !id) return null;
      if (kind === 'lesson') {
        const lesson = db.lessonById.get(id);
        if (!lesson) return null;
        return {
          kind: 'lesson',
          id: lesson.Topic_ID,
          title: lesson.Lesson_EN,
          subtitle: `${lesson.Unit} · ${lesson.Lesson_NE}`,
          paper: lesson.Paper,
        };
      }
      if (kind === 'collection') {
        const col = db.collectionById.get(id);
        if (!col) return null;
        return {
          kind: 'collection',
          id: col.Topic_ID,
          title: col.title,
          subtitle: col.Unit,
          paper: col.Paper,
        };
      }
      const topic = db.syllabusById.get(id);
      if (!topic) return null;
      return {
        kind: 'syllabus',
        id: topic.ID,
        title: topic.hasEnglishTranslation ? topic.English_Translation : topic.Topic,
        subtitle: `${topic.Paper} · ${topic.Chapter}`,
        paper: topic.Paper,
      };
    },
    [db]
  );

  // Determine the single best "Continue Learning" target
  const continueTarget = useMemo<ContinueTarget | null>(() => {
    if (!db) return null;

    // 1. Most recent incomplete item if user has history
    for (const rv of state.recentlyViewed) {
      if (rv.kind === 'lesson') {
        const lesson = db.lessonById.get(rv.id);
        if (lesson) {
          if (!completedLessonSet.has(lesson.Topic_ID)) {
            return {
              kind: 'lesson',
              id: lesson.Topic_ID,
              title: lesson.Lesson_EN,
              subtitle: `${lesson.Unit} · ${lesson.Lesson_NE}`,
              route: rv.videoId
                ? `/learn/${encodeURIComponent(lesson.Topic_ID)}?v=${encodeURIComponent(rv.videoId)}`
                : `/learn/${encodeURIComponent(lesson.Topic_ID)}`,
              isResume: true,
            };
          }
          // If the most recent lesson was just completed, suggest the very next lesson!
          const next = db.lessons[lesson.orderIndex + 1];
          if (next && !completedLessonSet.has(next.Topic_ID)) {
            return {
              kind: 'lesson',
              id: next.Topic_ID,
              title: next.Lesson_EN,
              subtitle: `Up next · ${next.Unit}`,
              route: `/learn/${encodeURIComponent(next.Topic_ID)}`,
              isResume: true,
            };
          }
        }
      } else if (rv.kind === 'syllabus') {
        const topic = db.syllabusById.get(rv.id);
        if (topic && !completedTopicSet.has(topic.ID)) {
          return {
            kind: 'syllabus',
            id: topic.ID,
            title: topic.hasEnglishTranslation ? topic.English_Translation : topic.Topic,
            subtitle: `${topic.Paper} · ${topic.Chapter}`,
            route: `/learn/syllabus/${encodeURIComponent(topic.ID)}`,
            isResume: true,
          };
        }
      }
    }

    // 2. First incomplete Paper 1 lesson
    const nextIncomplete = db.lessons.find((l) => !completedLessonSet.has(l.Topic_ID));
    if (nextIncomplete) {
      return {
        kind: 'lesson',
        id: nextIncomplete.Topic_ID,
        title: nextIncomplete.Lesson_EN,
        subtitle: `${nextIncomplete.Unit} · ${nextIncomplete.Lesson_NE}`,
        route: `/learn/${encodeURIComponent(nextIncomplete.Topic_ID)}`,
        isResume: completedLessonSet.size > 0,
      };
    }

    // 3. Fallback to first lesson
    const first = db.lessons[0];
    if (!first) return null;
    return {
      kind: 'lesson',
      id: first.Topic_ID,
      title: first.Lesson_EN,
      subtitle: `${first.Unit} · ${first.Lesson_NE}`,
      route: `/learn/${encodeURIComponent(first.Topic_ID)}`,
      isResume: false,
    };
  }, [db, state.recentlyViewed, completedLessonSet, completedTopicSet]);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  }, []);

  const setLessonComplete = useCallback((lessonId: string, complete: boolean) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      if (complete && !exists) {
        return {
          ...prev,
          completedLessonIds: [...prev.completedLessonIds, lessonId],
        };
      }
      if (!complete && exists) {
        return {
          ...prev,
          completedLessonIds: prev.completedLessonIds.filter((id) => id !== lessonId),
        };
      }
      return prev;
    });
  }, []);

  const toggleSyllabusTopicComplete = useCallback((topicId: string) => {
    setState((prev) => {
      const exists = prev.completedTopicIds.includes(topicId);
      return {
        ...prev,
        completedTopicIds: exists
          ? prev.completedTopicIds.filter((id) => id !== topicId)
          : [...prev.completedTopicIds, topicId],
      };
    });
  }, []);

  const setTopicLessonsComplete = useCallback((lessonIds: string[], complete: boolean) => {
    setState((prev) => {
      const next = new Set(prev.completedLessonIds);
      for (const id of lessonIds) {
        if (complete) next.add(id);
        else next.delete(id);
      }
      return {
        ...prev,
        completedLessonIds: Array.from(next),
      };
    });
  }, []);

  const toggleVideoWatched = useCallback((videoKey: string) => {
    setState((prev) => {
      const exists = prev.watchedVideoKeys.includes(videoKey);
      return {
        ...prev,
        watchedVideoKeys: exists
          ? prev.watchedVideoKeys.filter((k) => k !== videoKey)
          : [...prev.watchedVideoKeys, videoKey],
      };
    });
  }, []);

  const markVideoWatched = useCallback((videoKey: string) => {
    setState((prev) => {
      if (prev.watchedVideoKeys.includes(videoKey)) return prev;
      return {
        ...prev,
        watchedVideoKeys: [...prev.watchedVideoKeys, videoKey],
      };
    });
  }, []);

  const toggleBookmark = useCallback(
    (id: string, kind: 'lesson' | 'syllabus' | 'collection') => {
      setState((prev) => {
        const exists = prev.bookmarks.some((b) => b.id === id && b.kind === kind);
        return {
          ...prev,
          bookmarks: exists
            ? prev.bookmarks.filter((b) => !(b.id === id && b.kind === kind))
            : [{ id, kind, savedAt: new Date().toISOString() }, ...prev.bookmarks],
        };
      });
    },
    []
  );

  const isBookmarked = useCallback(
    (id: string, kind: 'lesson' | 'syllabus' | 'collection') =>
      bookmarkMap.has(makeBookmarkKey(kind, id)),
    [bookmarkMap]
  );

  const recordRecentView = useCallback(
    (id: string, kind: 'lesson' | 'syllabus' | 'collection', videoId?: string) => {
      setState((prev) => {
        const top = prev.recentlyViewed[0];
        if (top && top.id === id && top.kind === kind && top.videoId === videoId) {
          return prev;
        }
        const filtered = prev.recentlyViewed.filter(
          (r) => !(r.id === id && r.kind === kind)
        );
        const item: RecentItem = {
          id,
          kind,
          videoId,
          viewedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          recentlyViewed: [item, ...filtered].slice(0, 20),
        };
      });
    },
    []
  );

  const addTask = useCallback(
    (input: Omit<StudyTask, 'id' | 'createdAt' | 'updatedAt'>): StudyTask => {
      const now = new Date().toISOString();
      const created: StudyTask = {
        ...input,
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
      }));
      return created;
    },
    []
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<StudyTask, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        ),
      }));
    },
    []
  );

  const toggleTaskComplete = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, updatedAt: new Date().toISOString() }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const resetAllProgressAndData = useCallback(() => {
    setState(DEFAULT_PERSISTED_STATE);
  }, []);

  const importPersistedData = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedLearningState>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid backup file format.' };
        }
        setState({
          completedLessonIds: Array.isArray(parsed.completedLessonIds)
            ? parsed.completedLessonIds
            : [],
          completedTopicIds: Array.isArray(parsed.completedTopicIds)
            ? parsed.completedTopicIds
            : [],
          watchedVideoKeys: Array.isArray(parsed.watchedVideoKeys)
            ? parsed.watchedVideoKeys
            : [],
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          recentlyViewed: Array.isArray(parsed.recentlyViewed) ? parsed.recentlyViewed : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          preferences: {
            targetServiceGroup: parsed.preferences?.targetServiceGroup ?? '',
            showOutdatedWarnings: parsed.preferences?.showOutdatedWarnings ?? true,
          },
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON backup.' };
      }
    },
    []
  );

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  const value = useMemo<LearningContextValue>(
    () => ({
      db,
      loading,
      error,
      state,
      completedLessonSet,
      completedTopicSet,
      watchedVideoSet,
      bookmarkMap,
      overallProgress,
      paper1Progress,
      continueTarget,
      isSearchOpen,
      openSearch,
      closeSearch,
      toggleLessonComplete,
      setLessonComplete,
      toggleSyllabusTopicComplete,
      setTopicLessonsComplete,
      toggleVideoWatched,
      markVideoWatched,
      toggleBookmark,
      isBookmarked,
      recordRecentView,
      addTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      updatePreferences,
      resolveItemRef,
      getItemLink,
      resetAllProgressAndData,
      importPersistedData,
    }),
    [
      db,
      loading,
      error,
      state,
      completedLessonSet,
      completedTopicSet,
      watchedVideoSet,
      bookmarkMap,
      overallProgress,
      paper1Progress,
      continueTarget,
      isSearchOpen,
      openSearch,
      closeSearch,
      toggleLessonComplete,
      setLessonComplete,
      toggleSyllabusTopicComplete,
      setTopicLessonsComplete,
      toggleVideoWatched,
      markVideoWatched,
      toggleBookmark,
      isBookmarked,
      recordRecentView,
      addTask,
      updateTask,
      toggleTaskComplete,
      deleteTask,
      updatePreferences,
      resolveItemRef,
      getItemLink,
      resetAllProgressAndData,
      importPersistedData,
    ]
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
};

export function useLearning(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearning must be used inside LearningProvider');
  return ctx;
}
