import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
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
} from '../types/database';
import {
  getChapterProgress,
  getPaperProgress,
  getTopicProgress,
} from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';
import { ChannelsPlaylistsModal } from '../components/ChannelsPlaylistsModal';

type SimpleFilter = 'all' | 'incomplete' | 'completed' | 'bookmarked';

export const CoursesPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    toggleLessonComplete,
    toggleSyllabusTopicComplete,
    isBookmarked,
  } = useLearning();

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedPaper, setSelectedPaper] = useState<string>(
    () => searchParams.get('paper') || 'Paper 1'
  );
  const [selectedGroup, setSelectedGroup] = useState<string>(
    () => searchParams.get('group') || state.preferences.targetServiceGroup || ''
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    () => searchParams.get('q') || ''
  );
  const [filter, setFilter] = useState<SimpleFilter>('all');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [showChannels, setShowChannels] = useState(false);

  useEffect(() => {
    const p = searchParams.get('paper');
    const g = searchParams.get('group');
    const q = searchParams.get('q');
    if (p) setSelectedPaper(p);
    if (g !== null) setSelectedGroup(g);
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  // Default Paper 3 to a single group so the user never faces 196 topics at once
  const activePaperNode = useMemo(() => {
    if (!db) return null;
    return db.papers.find((p) => p.name === selectedPaper) ?? db.papers[0] ?? null;
  }, [db, selectedPaper]);

  const effectiveGroup = useMemo(() => {
    if (!activePaperNode) return '';
    if (activePaperNode.groups.length <= 1) return activePaperNode.groups[0]?.name ?? '';
    if (
      selectedGroup &&
      activePaperNode.groups.some((g) => g.name === selectedGroup)
    ) {
      return selectedGroup;
    }
    return activePaperNode.groups[0]?.name ?? '';
  }, [activePaperNode, selectedGroup]);

  const activeGroupNode = useMemo(() => {
    if (!activePaperNode) return null;
    return (
      activePaperNode.groups.find((g) => g.name === effectiveGroup) ??
      activePaperNode.groups[0] ??
      null
    );
  }, [activePaperNode, effectiveGroup]);

  const handlePaperSelect = (paperName: string) => {
    setSelectedPaper(paperName);
    const next = new URLSearchParams();
    next.set('paper', paperName);
    if (paperName === 'Paper 3' && effectiveGroup) {
      next.set('group', effectiveGroup);
    }
    setSearchParams(next, { replace: true });
  };

  const handleGroupSelect = (groupName: string) => {
    setSelectedGroup(groupName);
    const next = new URLSearchParams();
    next.set('paper', selectedPaper);
    next.set('group', groupName);
    setSearchParams(next, { replace: true });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const terms = useMemo(
    () => normalizedQuery.split(/\s+/).filter(Boolean),
    [normalizedQuery]
  );
  const isFiltering = terms.length > 0 || filter !== 'all';

  const matchesLesson = (
    lesson: NormalizedLesson,
    parentTopic: NormalizedSyllabusTopic
  ): boolean => {
    const done = completedLessonSet.has(lesson.Topic_ID);
    if (filter === 'completed' && !done) return false;
    if (filter === 'incomplete' && done) return false;
    if (
      filter === 'bookmarked' &&
      !isBookmarked(lesson.Topic_ID, 'lesson') &&
      !isBookmarked(parentTopic.ID, 'syllabus')
    ) {
      return false;
    }
    if (terms.length > 0) {
      const hay = `${lesson.Topic_ID} ${lesson.Unit} ${lesson.Lesson_EN} ${lesson.Lesson_NE} ${lesson.Primary_Channel} ${parentTopic.Chapter} ${parentTopic.Topic} ${parentTopic.English_Translation}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  };

  const matchesTopic = (topic: NormalizedSyllabusTopic): boolean => {
    if (topic.lessons.length > 0) {
      return topic.lessons.some((l) => matchesLesson(l, topic));
    }
    const prog = getTopicProgress(topic, completedLessonSet, completedTopicSet);
    const done = prog.total > 0 && prog.completed === prog.total;
    if (filter === 'completed' && !done) return false;
    if (filter === 'incomplete' && done) return false;
    if (filter === 'bookmarked' && !isBookmarked(topic.ID, 'syllabus')) return false;

    if (terms.length > 0) {
      const hay = `${topic.ID} ${topic.Chapter} ${topic.Topic} ${topic.Subtopic} ${topic.English_Translation} ${topic.keywordAtoms.join(' ')}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  };

  const visibleSubjects = useMemo(() => {
    if (!activeGroupNode) return [];
    return activeGroupNode.subjects
      .map((sub) => ({
        ...sub,
        sections: sub.sections
          .map((sec) => ({
            ...sec,
            chapters: sec.chapters
              .map((ch) => ({
                ...ch,
                topics: ch.topics.filter(matchesTopic),
              }))
              .filter((ch) => ch.topics.length > 0),
          }))
          .filter((sec) => sec.chapters.length > 0),
      }))
      .filter((sub) => sub.sections.length > 0);
  }, [activeGroupNode, terms, filter, completedLessonSet, completedTopicSet, isBookmarked]);

  if (!db || !activePaperNode) return null;

  const isChapterOpen = (chKey: string, idx: number): boolean => {
    if (isFiltering) return true;
    if (chKey in expandedChapters) return expandedChapters[chKey];
    return idx === 0;
  };

  const renderChapter = (chapter: ChapterNode, chKey: string, idx: number) => {
    const open = isChapterOpen(chKey, idx);
    const prog = getChapterProgress(chapter, completedLessonSet, completedTopicSet);
    const hasPaper1Lessons = chapter.topics.some((t) => t.lessons.length > 0);

    return (
      <div
        key={chKey}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <button
          type="button"
          onClick={() =>
            setExpandedChapters((prev) => ({ ...prev, [chKey]: !open }))
          }
          className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {open ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <span className="text-sm font-semibold leading-snug text-slate-900">
              {chapter.name}
            </span>
          </div>

          <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
            {prog.completed}/{prog.total}
          </span>
        </button>

        {open && (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {hasPaper1Lessons
              ? chapter.topics.flatMap((topic) =>
                  topic.lessons
                    .filter((l) => matchesLesson(l, topic))
                    .map((lesson) => {
                      const done = completedLessonSet.has(lesson.Topic_ID);
                      return (
                        <div
                          key={lesson.Topic_ID}
                          className="flex min-h-[60px] items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                        >
                          <button
                            type="button"
                            onClick={() => toggleLessonComplete(lesson.Topic_ID)}
                            aria-label={
                              done
                                ? `Mark ${lesson.Lesson_EN} incomplete`
                                : `Mark ${lesson.Lesson_EN} complete`
                            }
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              done
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-blue-600'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </button>

                          <Link
                            to={`/learn/${encodeURIComponent(lesson.Topic_ID)}`}
                            className="flex min-w-0 flex-1 items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div
                                className={`text-sm font-medium leading-snug ${
                                  done ? 'text-slate-500' : 'text-slate-900'
                                }`}
                              >
                                {lesson.Lesson_EN}
                              </div>
                              <div className="mt-0.5 truncate text-xs text-slate-500">
                                {lesson.Lesson_NE} · {lesson.Primary_Duration}
                                {lesson.videos.length > 1
                                  ? ` · ${lesson.videos.length} videos`
                                  : ''}
                              </div>
                            </div>
                            <PlayCircle className="h-5 w-5 shrink-0 text-blue-700" />
                          </Link>
                        </div>
                      );
                    })
                )
              : chapter.topics.map((topic) => {
                  const done = completedTopicSet.has(topic.ID);
                  return (
                    <div
                      key={topic.ID}
                      className="flex min-h-[58px] items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSyllabusTopicComplete(topic.ID)}
                        aria-label={
                          done ? 'Mark topic incomplete' : 'Mark topic complete'
                        }
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent hover:border-blue-600'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>

                      <Link
                        to={`/learn/syllabus/${encodeURIComponent(topic.ID)}`}
                        className="flex min-w-0 flex-1 items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium leading-snug ${
                              done ? 'text-slate-500' : 'text-slate-900'
                            }`}
                          >
                            {topic.Topic}
                          </div>
                          {topic.Subtopic && (
                            <div className="mt-0.5 text-xs text-slate-600">
                              {topic.Subtopic}
                            </div>
                          )}
                          {topic.hasEnglishTranslation && (
                            <div className="mt-0.5 truncate text-xs text-slate-500">
                              {topic.English_Translation}
                            </div>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                    </div>
                  );
                })}
          </div>
        )}
      </div>
    );
  };

  const activePaperProgress = getPaperProgress(
    activePaperNode,
    completedLessonSet,
    completedTopicSet,
    activePaperNode.name === 'Paper 3' ? effectiveGroup : undefined
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6 lg:py-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Courses</h1>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {activePaperProgress.completed}/{activePaperProgress.total} done
        </span>
      </div>

      {/* Stage Selector Pills (Horizontal scroll on narrow screens, no page overflow) */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {db.papers.map((paper) => {
          const active = paper.name === activePaperNode.name;
          const label =
            paper.name === 'Final Stage (Computer Skill Test)'
              ? 'Computer Test'
              : paper.name;
          return (
            <button
              key={paper.name}
              type="button"
              onClick={() => handlePaperSelect(paper.name)}
              className={`min-h-[40px] shrink-0 rounded-lg px-3.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Paper 3 Service Group Switcher (One clean group at a time) */}
      {activePaperNode.groups.length > 1 && (
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {activePaperNode.groups.map((group) => {
            const active = group.name === effectiveGroup;
            return (
              <button
                key={group.name}
                type="button"
                onClick={() => handleGroupSelect(group.name)}
                className={`min-h-[36px] shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {group.shortName}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Stage Progress Bar */}
      <ProgressBar
        completed={activePaperProgress.completed}
        total={activePaperProgress.total}
        size="xs"
      />

      {/* Search + Simple Filter Row */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search in ${activePaperNode.name}...`}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'incomplete', label: 'Remaining' },
              { id: 'completed', label: 'Completed' },
              { id: 'bookmarked', label: 'Saved' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                filter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Syllabus Hierarchy */}
      {visibleSubjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">No matching lessons</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilter('all');
            }}
            className="mt-3 min-h-[38px] rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleSubjects.map((subject) => (
            <section key={subject.name} className="space-y-3">
              <h2 className="px-0.5 text-sm font-semibold text-slate-800">
                {subject.name}
              </h2>

              {subject.sections.map((section) => {
                const showSectionTitle = !section.name.startsWith('—');
                return (
                  <div key={section.name} className="space-y-2.5">
                    {showSectionTitle && (
                      <div className="px-0.5 text-xs font-medium text-slate-500">
                        {section.name}
                      </div>
                    )}
                    <div className="space-y-2.5">
                      {section.chapters.map((chapter, idx) =>
                        renderChapter(
                          chapter,
                          `${activePaperNode.name}::${effectiveGroup}::${subject.name}::${section.name}::${chapter.name}`,
                          idx
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      )}

      {/* Paper 1 PYQ & Practice Collections (Cleanly at bottom of Paper 1) */}
      {activePaperNode.name === 'Paper 1' && !isFiltering && db.collections.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h2 className="px-0.5 text-sm font-semibold text-slate-800">
            Past Questions & Orientation
          </h2>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {db.collections.map((col) => (
              <Link
                key={col.Topic_ID}
                to={`/learn/${encodeURIComponent(col.Topic_ID)}`}
                className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">
                    {col.Topic_ID === 'P1-GK-ALL'
                      ? 'GK Past Papers & Orientation'
                      : 'IQ / GMAT Past Papers & Boosters'}
                  </div>
                  <div className="text-xs text-slate-500">
                    {col.videos.length} videos
                  </div>
                </div>
                <PlayCircle className="h-5 w-5 shrink-0 text-blue-700" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Quiet contextual footer links */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500">
        {activePaperNode.name === 'Paper 1' ? (
          <button
            type="button"
            onClick={() => setShowChannels(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-slate-600 hover:text-blue-700"
          >
            <Tv className="h-3.5 w-3.5" />
            Channels ({db.channels.length}) & Playlists ({db.playlists.length})
          </button>
        ) : (
          <span>Syllabus verified from official PSC PDF</span>
        )}

        <a
          href={
            activePaperNode.name === 'Paper 1' ||
            activePaperNode.name === 'Final Stage (Computer Skill Test)'
              ? db.officialSources.exam_scheme_paper1_computer_test_pdf
              : db.officialSources.paper2_paper3_all_groups_pdf
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1 font-medium text-slate-600 hover:text-blue-700"
        >
          Official PDF
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {showChannels && (
        <ChannelsPlaylistsModal onClose={() => setShowChannels(false)} />
      )}
    </div>
  );
};
