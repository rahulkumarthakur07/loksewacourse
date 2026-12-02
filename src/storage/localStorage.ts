import type {
  BookmarkItem,
  RecentItem,
  StudyTask,
  UserPreferences,
} from '../types/database';

const STORAGE_KEY = 'nasu_loksewa_learning_state_v1';

export interface PersistedLearningState {
  completedLessonIds: string[];
  completedTopicIds: string[];
  watchedVideoKeys: string[];
  bookmarks: BookmarkItem[];
  recentlyViewed: RecentItem[];
  tasks: StudyTask[];
  preferences: UserPreferences;
}

export const DEFAULT_PERSISTED_STATE: PersistedLearningState = {
  completedLessonIds: [],
  completedTopicIds: [],
  watchedVideoKeys: [],
  bookmarks: [],
  recentlyViewed: [],
  tasks: [],
  preferences: {
    targetServiceGroup: '',
    showOutdatedWarnings: true,
  },
};

export function loadPersistedState(): PersistedLearningState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedLearningState>;
    return {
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
        targetServiceGroup:
          typeof parsed.preferences?.targetServiceGroup === 'string'
            ? parsed.preferences.targetServiceGroup
            : '',
        showOutdatedWarnings:
          typeof parsed.preferences?.showOutdatedWarnings === 'boolean'
            ? parsed.preferences.showOutdatedWarnings
            : true,
      },
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function savePersistedState(state: PersistedLearningState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures gracefully
  }
}
