import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  ListPlus,
  PlayCircle,
  Search,
  Tv,
  X,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type {
  ChapterNode,
  NormalizedLesson,
  NormalizedSyllabusTopic,
  PaperNode,
} from '../types/database';
import {
  getChapterProgress,
  getPaperProgress,
  getSectionProgress,
  getTopicProgress,
} from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';
import { Badge, getOutdatedTone, getPriorityTone, getQualityTone } from '../components/Badge';
import { QuickTaskModal } from '../components/QuickTaskModal';
import { ChannelsPlaylistsModal } from '../components/ChannelsPlaylistsModal';

type CompletionFilter = 'all' | 'incomplete' | 'completed' | 'bookmarked';
type PriorityFilter = 'all' | 'high' | 'medium' | 'low';
type VideoCoverageFilter = 'all' | 'covered' | 'partial' | 'weak';

export const CoursesPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    toggleLessonComplete,
    toggleSyllabusTopicComplete,
    setTopicLessonsComplete,
    toggleBookmark,
    isBookmarked,
    updatePreferences,
  } = useLearning();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialPaper = searchParams.get('paper') || 'Paper 1';
  const initialGroup = searchParams.get('group') || '';
  const initialQuery = searchParams.get('q') || '';

  const [selectedPaper, setSelectedPaper] = useState<string>(initialPaper);
  const [selectedGroup, setSelectedGroup] = useState<string>(initialGroup);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [coverageFilter, setCoverageFilter] = useState<VideoCoverageFilter>('all');

  // Collapsible states
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});

  // Modals
  const [taskModalTarget, setTaskModalTarget] = useState<{
    title: string;
    id: string;
    kind: 'lesson' | 'syllabus' | 'collection';
  } | null>(null);
  const [showChannelsModal, setShowChannelsModal] = useState(false);

  // Sync URL query updates on navigation
  useEffect(() => {
    const p = searchParams.get('paper');
    const g = searchParams.get('group');
    const q = searchParams.get('q');
    if (p) setSelectedPaper(p);
    if (g !== null) setSelectedGroup(g);
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  const handlePaperSelect = (paperName: string) => {
    setSelectedPaper(paperName);
    if (paperName !== 'Paper 3') {
      setSelectedGroup('');
    }
    const next = new URLSearchParams();
    next.set('paper', paperName);
    if (paperName === 'Paper 3' && selectedGroup) {
      next.set('group', selectedGroup);
    }
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next, { replace: true });
  };

  const handleGroupSelect = (groupName: string) => {
    setSelectedGroup(groupName);
    const next = new URLSearchParams();
    next.set('paper', selectedPaper);
    if (groupName) next.set('group', groupName);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    setSearchParams(next, { replace: true });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering =
    Boolean(normalizedQuery) ||
    completionFilter !== 'all' ||
    priorityFilter !== 'all' ||
    coverageFilter !== 'all';

  const topicMatchesFilters = useMemo(() => {
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);

    return (topic: NormalizedSyllabusTopic): boolean => {
      // Priority filter
      if (priorityFilter !== 'all') {
        const pLower = topic.Priority.toLowerCase();
        if (!pLower.startsWith(priorityFilter)) return false;
      }

      // Completion / bookmark filter
      const prog = getTopicProgress(topic, completedLessonSet, completedTopicSet);
      const isDone = prog.total > 0 && prog.completed === prog.total;
      if (completionFilter === 'completed' && !isDone) return false;
      if (completionFilter === 'incomplete' && isDone) return false;
      if (completionFilter === 'bookmarked') {
        const anyBookmarked =
          isBookmarked(topic.ID, 'syllabus') ||
          topic.lessons.some((l) => isBookmarked(l.Topic_ID, 'lesson'));
        if (!anyBookmarked) return false;
      }

      // Paper 1 video coverage filter
      if (coverageFilter !== 'all') {
        if (topic.lessons.length === 0) return false;
        const hasMatch = topic.lessons.some((l) => {
          if (coverageFilter === 'covered') return l.Status === 'Covered';
          if (coverageFilter === 'partial') return l.Status === 'Partial';
          if (coverageFilter === 'weak') return l.Quality === 'Weak';
          return true;
        });
        if (!hasMatch) return false;
      }

      // Text search across topic + child lessons + mapped video titles/channels
      if (terms.length > 0) {
        const lessonText = topic.lessons
          .map(
            (l) =>
              `${l.Topic_ID} ${l.Unit} ${l.Lesson_EN} ${l.Lesson_NE} ${l.Primary_Title} ${l.Primary_Channel} ${l.Primary_Teacher} ${l.videos
                .map((v) => `${v.Video_Title} ${v.Channel} ${v.Teacher} ${v.Playlist_Title}`)
                .join(' ')}`
          )
          .join(' ');
        const hay = `${topic.ID} ${topic.Official_No} ${topic.Paper} ${topic.Group} ${topic.Subject} ${topic.Section} ${topic.Chapter} ${topic.Topic} ${topic.Subtopic} ${topic.English_Translation} ${topic.keywordAtoms.join(' ')} ${lessonText}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }

      return true;
    };
  }, [
    normalizedQuery,
    priorityFilter,
    completionFilter,
    coverageFilter,
    completedLessonSet,
    completedTopicSet,
    isBookmarked,
  ]);

  const lessonMatchesFilters = useMemo(() => {
    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return (lesson: NormalizedLesson, parentTopic: NormalizedSyllabusTopic): boolean => {
      const done = completedLessonSet.has(lesson.Topic_ID);
      if (completionFilter === 'completed' && !done) return false;
      if (completionFilter === 'incomplete' && done) return false;
      if (
        completionFilter === 'bookmarked' &&
        !isBookmarked(lesson.Topic_ID, 'lesson') &&
        !isBookmarked(parentTopic.ID, 'syllabus')
      ) {
        return false;
      }
      if (coverageFilter === 'covered' && lesson.Status !== 'Covered') return false;
      if (coverageFilter === 'partial' && lesson.Status !== 'Partial') return false;
      if (coverageFilter === 'weak' && lesson.Quality !== 'Weak') return false;

      if (terms.length > 0) {
        const parentHay = `${parentTopic.ID} ${parentTopic.Topic} ${parentTopic.English_Translation} ${parentTopic.Chapter}`.toLowerCase();
        const lessonHay = `${lesson.Topic_ID} ${lesson.Unit} ${lesson.Lesson_EN} ${lesson.Lesson_NE} ${lesson.Primary_Title} ${lesson.Primary_Channel} ${lesson.Primary_Teacher} ${lesson.videos
          .map((v) => `${v.Video_Title} ${v.Channel} ${v.Teacher} ${v.Playlist_Title}`)
          .join(' ')}`.toLowerCase();
        // Keep lesson if either the lesson itself matches all terms OR the parent syllabus topic matches all terms
        const lessonHit = terms.every((t) => lessonHay.includes(t));
        const parentHit = terms.every((t) => parentHay.includes(t));
        if (!lessonHit && !parentHit) return false;
      }
      return true;
    };
  }, [normalizedQuery, completionFilter, coverageFilter, completedLessonSet, isBookmarked]);

  // Filter papers & hierarchy dynamically
  const visiblePapers = useMemo<PaperNode[]>(() => {
    if (!db) return [];
    return db.papers
      .filter((p) => selectedPaper === 'all' || p.name === selectedPaper)
      .map((p) => ({
        ...p,
        groups: p.groups
          .filter((g) => {
            if (p.name === 'Paper 3' && selectedGroup) {
              return g.name === selectedGroup;
            }
            return true;
          })
          .map((g) => ({
            ...g,
            subjects: g.subjects
              .map((sub) => ({
                ...sub,
                sections: sub.sections
                  .map((sec) => ({
                    ...sec,
                    chapters: sec.chapters
                      .map((ch) => ({
                        ...ch,
                        topics: ch.topics.filter(topicMatchesFilters),
                      }))
                      .filter((ch) => ch.topics.length > 0),
                  }))
                  .filter((sec) => sec.chapters.length > 0),
              }))
              .filter((sub) => sub.sections.length > 0),
          }))
          .filter((g) => g.subjects.length > 0),
      }))
      .filter((p) => p.groups.length > 0);
  }, [db, selectedPaper, selectedGroup, topicMatchesFilters]);

  // Expand all / collapse all chapters & Paper 1 topics
  const expandAllVisible = () => {
    const chMap: Record<string, boolean> = {};
    const topMap: Record<string, boolean> = {};
    for (const p of visiblePapers) {
      for (const g of p.groups) {
        for (const sub of g.subjects) {
          for (const sec of sub.sections) {
            for (const ch of sec.chapters) {
              const chKey = `${p.name}::${g.name}::${sub.name}::${sec.name}::${ch.name}`;
              chMap[chKey] = true;
              for (const t of ch.topics) {
                if (t.lessons.length > 0) topMap[t.ID] = true;
              }
            }
          }
        }
      }
    }
    setCollapsedSections({});
    setExpandedChapters(chMap);
    setExpandedTopics(topMap);
  };

  const collapseAllVisible = () => {
    const chMap: Record<string, boolean> = {};
    for (const p of visiblePapers) {
      for (const g of p.groups) {
        for (const sub of g.subjects) {
          for (const sec of sub.sections) {
            for (const ch of sec.chapters) {
              const chKey = `${p.name}::${g.name}::${sub.name}::${sec.name}::${ch.name}`;
              chMap[chKey] = false;
            }
          }
        }
      }
    }
    setExpandedChapters(chMap);
    setExpandedTopics({});
  };

  if (!db) return null;

  const isChapterOpen = (chKey: string, idx: number): boolean => {
    if (isFiltering) return true;
    if (chKey in expandedChapters) return expandedChapters[chKey];
    // Open the first chapter of a section by default for immediate scanability
    return idx === 0;
  };

  const isTopicOpen = (topic: NormalizedSyllabusTopic): boolean => {
    if (topic.lessons.length === 0) return false;
    if (isFiltering) return true;
    if (topic.ID in expandedTopics) return expandedTopics[topic.ID];
    // Open first Paper 1 topic by default so user immediately sees lesson structure
    return topic.orderIndex === 0;
  };

  const renderChapter = (
    chapter: ChapterNode,
    chKey: string,
    idx: number
  ) => {
    const open = isChapterOpen(chKey, idx);
    const chProgress = getChapterProgress(
      chapter,
      completedLessonSet,
      completedTopicSet
    );
    const totalLessonsInChapter = chapter.topics.reduce(
      (sum, t) => sum + t.lessons.length,
      0
    );

    return (
      <div
        key={chKey}
        className="overflow-hidden rounded-lg border border-slate-200 bg-white"
      >
        <button
          type="button"
          onClick={() =>
            setExpandedChapters((prev) => ({ ...prev, [chKey]: !open }))
          }
          className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {open ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 text-sm sm:text-base">
                {chapter.name}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {chapter.topics.length} syllabus item{chapter.topics.length === 1 ? '' : 's'}
                {totalLessonsInChapter > 0 && ` · ${totalLessonsInChapter} mapped lessons`}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden w-28 sm:block">
              <ProgressBar
                completed={chProgress.completed}
                total={chProgress.total}
                size="xs"
              />
            </div>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              {chProgress.completed}/{chProgress.total}
            </span>
          </div>
        </button>

        {open && (
          <div className="divide-y divide-slate-200 border-t border-slate-200">
            {chapter.topics.map((topic) => {
              const tProgress = getTopicProgress(
                topic,
                completedLessonSet,
                completedTopicSet
              );
              const tComplete =
                tProgress.total > 0 && tProgress.completed === tProgress.total;
              const tPartial =
                tProgress.completed > 0 && tProgress.completed < tProgress.total;
              const hasLessons = topic.lessons.length > 0;
              const topicExpanded = isTopicOpen(topic);
              const bookmarked = isBookmarked(topic.ID, 'syllabus');

              const visibleLessons = hasLessons
                ? topic.lessons.filter((l) => lessonMatchesFilters(l, topic))
                : [];

              return (
                <div key={topic.ID} className="bg-white">
                  <div className="flex items-start gap-3 px-4 py-3.5">
                    {/* Completion Checkbox */}
                    <button
                      type="button"
                      onClick={() => {
                        if (hasLessons) {
                          setTopicLessonsComplete(
                            topic.lessons.map((l) => l.Topic_ID),
                            !tComplete
                          );
                        } else {
                          toggleSyllabusTopicComplete(topic.ID);
                        }
                      }}
                      title={
                        hasLessons
                          ? tComplete
                            ? 'Mark all lessons in this topic incomplete'
                            : 'Mark all lessons in this topic completed'
                          : tComplete
                          ? 'Mark topic incomplete'
                          : 'Mark topic completed'
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        tComplete
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : tPartial
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                      }`}
                    >
                      {tComplete ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : tPartial ? (
                        <span className="h-2 w-2 rounded-xs bg-blue-600" />
                      ) : null}
                    </button>

                    {/* Topic Main Content */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-medium text-slate-500">
                              {topic.ID}
                            </span>
                            {topic.Priority && topic.Priority !== 'N/A' && (
                              <Badge tone={getPriorityTone(topic.Priority)}>
                                {topic.Priority.replace(' (derived)', '')}
                              </Badge>
                            )}
                            {hasLessons && (
                              <Badge tone="blue">
                                {topic.lessons.length} lesson
                                {topic.lessons.length === 1 ? '' : 's'} ({tProgress.completed}/
                                {tProgress.total})
                              </Badge>
                            )}
                          </div>

                          <div
                            className={`text-sm font-medium leading-snug ${
                              tComplete ? 'text-slate-500' : 'text-slate-900'
                            }`}
                          >
                            {topic.Topic}
                          </div>

                          {topic.Subtopic && (
                            <div className="text-xs font-medium text-slate-700">
                              Subtopic: {topic.Subtopic}
                            </div>
                          )}

                          {topic.hasEnglishTranslation && (
                            <div className="text-xs text-slate-600">
                              {topic.English_Translation}
                              {topic.English_Source.toLowerCase().includes('unofficial') && (
                                <span
                                  className="ml-1.5 text-[11px] text-slate-400"
                                  title={topic.English_Source}
                                >
                                  (unofficial translation)
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Topic Actions */}
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(topic.ID, 'syllabus')}
                            title={bookmarked ? 'Remove bookmark' : 'Bookmark topic'}
                            className={`rounded p-1.5 transition-colors ${
                              bookmarked
                                ? 'bg-amber-50 text-amber-600'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                            }`}
                          >
                            <Bookmark
                              className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setTaskModalTarget({
                                title: topic.hasEnglishTranslation
                                  ? `Study: ${topic.English_Translation}`
                                  : `Study: ${topic.Topic}`,
                                id: topic.ID,
                                kind: 'syllabus',
                              })
                            }
                            title="Add study task for this topic"
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <ListPlus className="h-4 w-4" />
                          </button>

                          <Link
                            to={`/learn/syllabus/${encodeURIComponent(topic.ID)}`}
                            className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Details
                          </Link>

                          {hasLessons && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTopics((prev) => ({
                                  ...prev,
                                  [topic.ID]: !topicExpanded,
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100"
                            >
                              {topicExpanded ? 'Hide lessons' : 'Lessons'}
                              {topicExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Metadata Strip (only displayed where present) */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        {topic.Official_Syllabus_Reference && (
                          <span>Ref: {topic.Official_Syllabus_Reference}</span>
                        )}
                        {topic.Marks_Weightage && (
                          <span>Weightage: {topic.Marks_Weightage}</span>
                        )}
                      </div>

                      {topic.keywordAtoms.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {topic.keywordAtoms.map((kw) => (
                            <span
                              key={kw}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}

                      {topic.verificationNote && (
                        <div className="flex items-start gap-1.5 rounded border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>{topic.verificationNote}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Nested Paper 1 Lessons */}
                  {hasLessons && topicExpanded && visibleLessons.length > 0 && (
                    <div className="border-t border-slate-100 bg-slate-50/70 py-1.5 pl-8 pr-4 sm:pl-12">
                      <div className="divide-y divide-slate-200/80 rounded-md border border-slate-200 bg-white">
                        {visibleLessons.map((lesson) => {
                          const lDone = completedLessonSet.has(lesson.Topic_ID);
                          const lBookmarked = isBookmarked(lesson.Topic_ID, 'lesson');
                          const outdated =
                            lesson.Primary_Outdated_Flag === 'OUTDATED' ||
                            lesson.Primary_Outdated_Flag === 'CHECK';

                          return (
                            <div
                              key={lesson.Topic_ID}
                              className="flex flex-col justify-between gap-3 px-3.5 py-3 sm:flex-row sm:items-center"
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() => toggleLessonComplete(lesson.Topic_ID)}
                                  title={
                                    lDone
                                      ? 'Mark lesson incomplete'
                                      : 'Mark lesson completed'
                                  }
                                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors ${
                                    lDone
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                                  }`}
                                >
                                  <Check className="h-3 w-3 stroke-[2.5]" />
                                </button>

                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono text-[11px] text-slate-500">
                                      {lesson.Topic_ID}
                                    </span>
                                    <Badge
                                      tone={
                                        lesson.Status === 'Covered' ? 'green' : 'amber'
                                      }
                                    >
                                      {lesson.Status}
                                    </Badge>
                                    <Badge tone={getQualityTone(lesson.Quality)}>
                                      {lesson.Quality}
                                    </Badge>
                                    {outdated && state.preferences.showOutdatedWarnings && (
                                      <Badge
                                        tone={getOutdatedTone(lesson.Primary_Outdated_Flag)}
                                      >
                                        {lesson.Primary_Outdated_Flag}
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="text-sm font-medium text-slate-900">
                                    <Link
                                      to={`/learn/${encodeURIComponent(lesson.Topic_ID)}`}
                                      className="hover:text-blue-700 hover:underline"
                                    >
                                      {lesson.Lesson_EN}
                                    </Link>
                                    <span className="ml-2 text-xs font-normal text-slate-600">
                                      {lesson.Lesson_NE}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                                    <span>Primary: {lesson.Primary_Channel}</span>
                                    {lesson.Primary_Teacher &&
                                      !lesson.Primary_Teacher.toLowerCase().startsWith(
                                        'not stated'
                                      ) && <span>{lesson.Primary_Teacher}</span>}
                                    <span className="font-mono">
                                      {lesson.Primary_Duration}
                                    </span>
                                    <span>{lesson.Primary_Published}</span>
                                    <span>
                                      {lesson.videos.length} video
                                      {lesson.videos.length === 1 ? '' : 's'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleBookmark(lesson.Topic_ID, 'lesson')
                                  }
                                  title={
                                    lBookmarked ? 'Remove bookmark' : 'Bookmark lesson'
                                  }
                                  className={`rounded p-1.5 ${
                                    lBookmarked
                                      ? 'bg-amber-50 text-amber-600'
                                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                                  }`}
                                >
                                  <Bookmark
                                    className={`h-3.5 w-3.5 ${
                                      lBookmarked ? 'fill-current' : ''
                                    }`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setTaskModalTarget({
                                      title: `Watch & revise: ${lesson.Lesson_EN}`,
                                      id: lesson.Topic_ID,
                                      kind: 'lesson',
                                    })
                                  }
                                  title="Add lesson to study planner"
                                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                >
                                  <ListPlus className="h-3.5 w-3.5" />
                                </button>
                                <Link
                                  to={`/learn/${encodeURIComponent(lesson.Topic_ID)}`}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                                >
                                  <PlayCircle className="h-3.5 w-3.5" />
                                  Watch
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Courses & Official Syllabus
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Navigate all {db.counts.syllabus_rows} verified syllabus points and{' '}
            {db.counts.paper1_lessons} video-mapped Paper 1 lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChannelsModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Tv className="h-3.5 w-3.5 text-slate-500" />
            Channels ({db.channels.length}) & Playlists ({db.playlists.length})
          </button>
          <button
            type="button"
            onClick={expandAllVisible}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAllVisible}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Paper Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handlePaperSelect('all')}
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
            selectedPaper === 'all'
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span>All Stages</span>
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
              selectedPaper === 'all'
                ? 'bg-slate-800 text-slate-200'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {db.papers.length}
          </span>
        </button>

        {db.papers.map((paper) => {
          const prog = getPaperProgress(
            paper,
            completedLessonSet,
            completedTopicSet,
            state.preferences.targetServiceGroup || undefined
          );
          const active = selectedPaper === paper.name;
          return (
            <button
              key={paper.name}
              type="button"
              onClick={() => handlePaperSelect(paper.name)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{paper.name}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  active
                    ? 'bg-blue-800 text-blue-100'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {prog.completed}/{prog.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Service Group Selector when Paper 3 is active */}
      {selectedPaper === 'Paper 3' && db.paper3Groups.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Paper 3 Service Group Filter
            </span>
            {selectedGroup && (
              <button
                type="button"
                onClick={() =>
                  updatePreferences({
                    targetServiceGroup:
                      state.preferences.targetServiceGroup === selectedGroup
                        ? ''
                        : selectedGroup,
                  })
                }
                className={`text-xs font-medium ${
                  state.preferences.targetServiceGroup === selectedGroup
                    ? 'text-emerald-700'
                    : 'text-blue-700 hover:underline'
                }`}
              >
                {state.preferences.targetServiceGroup === selectedGroup
                  ? '✓ Saved as My Target Service Group'
                  : 'Set as My Target Service Group'}
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleGroupSelect('')}
              className={`rounded border px-2.5 py-1 text-xs font-medium ${
                selectedGroup === ''
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              All 5 Service Groups
            </button>
            {db.paper3Groups.map((group) => {
              const short = group.split('(')[0].trim();
              const active = selectedGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => handleGroupSelect(group)}
                  className={`rounded border px-2.5 py-1 text-xs font-medium ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter syllabus topics, Nepali/English titles, keywords, IDs, or video channels..."
            className="w-full rounded-md border border-slate-300 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-2 right-2 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by completion status"
            value={completionFilter}
            onChange={(e) => setCompletionFilter(e.target.value as CompletionFilter)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All items</option>
            <option value="incomplete">Incomplete only</option>
            <option value="completed">Completed only</option>
            <option value="bookmarked">Bookmarked only</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </select>

          {(selectedPaper === 'Paper 1' || selectedPaper === 'all') && (
            <select
              aria-label="Filter by video coverage"
              value={coverageFilter}
              onChange={(e) =>
                setCoverageFilter(e.target.value as VideoCoverageFilter)
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All video coverage</option>
              <option value="covered">Covered lessons</option>
              <option value="partial">Partial lessons</option>
              <option value="weak">Weak / needs supplement</option>
            </select>
          )}
        </div>
      </div>

      {/* Paper-Wide Practice, PYQ & Orientation Collections (Paper 1) */}
      {(selectedPaper === 'Paper 1' || selectedPaper === 'all') &&
        !isFiltering &&
        db.collections.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {db.collections.map((col) => (
              <div
                key={col.Topic_ID}
                className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge tone="blue">{col.Topic_ID}</Badge>
                    <span className="font-mono text-xs text-slate-500">
                      {col.videos.length} videos
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    {col.title}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {col.subtitle}
                  </p>
                </div>
                <Link
                  to={`/learn/${encodeURIComponent(col.Topic_ID)}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                >
                  <PlayCircle className="h-4 w-4" />
                  Open
                </Link>
              </div>
            ))}
          </div>
        )}

      {/* Pending Video Mapping Notice for Paper 2 / Paper 3 / Final Stage */}
      {(selectedPaper === 'Paper 2' || selectedPaper === 'Paper 3') &&
        db.pendingStages.length > 0 && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-800">
                Syllabus-first stage:{' '}
              </span>
              {selectedPaper} video mapping is listed under pending stages in the source database (
              {db.pendingStages.join('; ')}). All official syllabus points, sections, marks weightage, and progress checkboxes below are verified and active.
            </div>
            <a
              href={db.officialSources.paper2_paper3_all_groups_pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              PSC PDF
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

      {/* Hierarchical Syllabus Tree */}
      {visiblePapers.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No matching syllabus items
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing your search query or switching filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCompletionFilter('all');
              setPriorityFilter('all');
              setCoverageFilter('all');
            }}
            className="mt-4 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {visiblePapers.map((paper) => (
            <section key={paper.name} className="space-y-5">
              {selectedPaper === 'all' && (
                <div className="border-b border-slate-200 pb-2">
                  <h2 className="text-lg font-bold text-slate-900">{paper.name}</h2>
                </div>
              )}

              {paper.groups.map((group) => (
                <div key={`${paper.name}::${group.name}`} className="space-y-4">
                  {paper.groups.length > 1 && (
                    <div className="rounded-md border border-slate-200 bg-slate-100/80 px-4 py-2.5">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {group.name}
                      </h3>
                    </div>
                  )}

                  {group.subjects.map((subject) => (
                    <div
                      key={`${paper.name}::${group.name}::${subject.name}`}
                      className="space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {subject.name}
                        </h3>
                      </div>

                      {subject.sections.map((section) => {
                        const secKey = `${paper.name}::${group.name}::${subject.name}::${section.name}`;
                        const secCollapsed =
                          !isFiltering && Boolean(collapsedSections[secKey]);
                        const secProgress = getSectionProgress(
                          section,
                          completedLessonSet,
                          completedTopicSet
                        );

                        return (
                          <div key={secKey} className="space-y-3">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedSections((prev) => ({
                                  ...prev,
                                  [secKey]: !secCollapsed,
                                }))
                              }
                              className="flex w-full items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-100/70 px-3.5 py-2 text-left hover:bg-slate-100"
                            >
                              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                {secCollapsed ? (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                                <span>{section.name}</span>
                              </div>
                              <span className="font-mono text-xs text-slate-600 tabular-nums">
                                {secProgress.completed}/{secProgress.total} ({secProgress.percentage}%)
                              </span>
                            </button>

                            {!secCollapsed && (
                              <div className="space-y-3">
                                {section.chapters.map((chapter, idx) =>
                                  renderChapter(chapter, `${secKey}::${chapter.name}`, idx)
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {taskModalTarget && (
        <QuickTaskModal
          initialTitle={taskModalTarget.title}
          initialLinkedId={taskModalTarget.id}
          initialLinkedKind={taskModalTarget.kind}
          onClose={() => setTaskModalTarget(null)}
        />
      )}

      {showChannelsModal && (
        <ChannelsPlaylistsModal onClose={() => setShowChannelsModal(false)} />
      )}
    </div>
  );
};
