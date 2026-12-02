import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  Info,
  ListPlus,
  PlayCircle,
  Tv,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { formatViewCount } from '../data/youtube';
import type {
  NormalizedLesson,
  NormalizedSyllabusTopic,
  NormalizedVideo,
  StudyCollection,
} from '../types/database';
import { Badge, getOutdatedTone, getPriorityTone, getQualityTone } from '../components/Badge';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { QuickTaskModal } from '../components/QuickTaskModal';
import { ProgressBar } from '../components/ProgressBar';
import { getTopicProgress } from '../utils/progress';

export const LearnPage: React.FC<{ mode?: 'lesson' | 'syllabus' }> = ({
  mode = 'lesson',
}) => {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawId = params.itemId || params.syllabusId || '';
  const itemId = decodeURIComponent(rawId);
  const requestedVideoId = searchParams.get('v') || '';

  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    watchedVideoSet,
    toggleLessonComplete,
    toggleSyllabusTopicComplete,
    setTopicLessonsComplete,
    toggleVideoWatched,
    markVideoWatched,
    toggleBookmark,
    isBookmarked,
    recordRecentView,
  } = useLearning();

  const [showQueries, setShowQueries] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const lesson: NormalizedLesson | null = useMemo(() => {
    if (!db || mode === 'syllabus') return null;
    return db.lessonById.get(itemId) ?? null;
  }, [db, mode, itemId]);

  const collection: StudyCollection | null = useMemo(() => {
    if (!db || mode === 'syllabus' || lesson) return null;
    return db.collectionById.get(itemId) ?? null;
  }, [db, mode, lesson, itemId]);

  const syllabusTopic: NormalizedSyllabusTopic | null = useMemo(() => {
    if (!db) return null;
    if (mode === 'syllabus') return db.syllabusById.get(itemId) ?? null;
    if (lesson) return db.syllabusById.get(lesson.Parent_Topic_ID) ?? null;
    return null;
  }, [db, mode, itemId, lesson]);

  const videoList: NormalizedVideo[] = useMemo(() => {
    if (lesson) return lesson.videos;
    if (collection) return collection.videos;
    return [];
  }, [lesson, collection]);

  const activeVideo: NormalizedVideo | null = useMemo(() => {
    if (videoList.length === 0) return null;
    if (requestedVideoId) {
      const found = videoList.find(
        (v) => v.Video_ID === requestedVideoId || v.youtubeId === requestedVideoId
      );
      if (found) return found;
    }
    if (lesson?.primaryVideo) return lesson.primaryVideo;
    return videoList[0];
  }, [videoList, requestedVideoId, lesson]);

  // Record recently viewed
  useEffect(() => {
    if (!db) return;
    if (lesson) {
      recordRecentView(lesson.Topic_ID, 'lesson', activeVideo?.Video_ID);
    } else if (collection) {
      recordRecentView(collection.Topic_ID, 'collection', activeVideo?.Video_ID);
    } else if (syllabusTopic && mode === 'syllabus') {
      recordRecentView(syllabusTopic.ID, 'syllabus');
    }
  }, [db, lesson, collection, syllabusTopic, mode, activeVideo?.Video_ID, recordRecentView]);

  // Reset expandable query box on route change
  useEffect(() => {
    setShowQueries(false);
  }, [itemId]);

  const selectVideo = (v: NormalizedVideo) => {
    const next = new URLSearchParams(searchParams);
    next.set('v', v.Video_ID);
    setSearchParams(next, { replace: true });
  };

  if (!db) return null;

  // Missing item guard
  if (!lesson && !collection && !syllabusTopic) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-xl font-semibold text-slate-900">Item not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          No syllabus topic or lesson with ID "{itemId}" exists in the database.
        </p>
        <Link
          to="/courses"
          className="mt-5 inline-flex items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses & Syllabus
        </Link>
      </div>
    );
  }

  /* ============================================================================
     SYLLABUS TOPIC DETAIL VIEW (Paper 1/2/3/Final Stage)
     ============================================================================ */
  if (mode === 'syllabus' && syllabusTopic) {
    const sameTrackTopics = db.syllabusTopics.filter(
      (t) => t.Paper === syllabusTopic.Paper && t.Group === syllabusTopic.Group
    );
    const trackIdx = sameTrackTopics.findIndex((t) => t.ID === syllabusTopic.ID);
    const prevTopic = trackIdx > 0 ? sameTrackTopics[trackIdx - 1] : null;
    const nextTopic =
      trackIdx >= 0 && trackIdx < sameTrackTopics.length - 1
        ? sameTrackTopics[trackIdx + 1]
        : null;

    const hasLessons = syllabusTopic.lessons.length > 0;
    const prog = getTopicProgress(syllabusTopic, completedLessonSet, completedTopicSet);
    const isComplete = prog.total > 0 && prog.completed === prog.total;
    const bookmarked = isBookmarked(syllabusTopic.ID, 'syllabus');

    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link to="/courses" className="hover:text-blue-700 hover:underline">
            Courses & Syllabus
          </Link>
          <span>/</span>
          <Link
            to={`/courses?paper=${encodeURIComponent(syllabusTopic.Paper)}${
              syllabusTopic.Paper === 'Paper 3'
                ? `&group=${encodeURIComponent(syllabusTopic.Group)}`
                : ''
            }`}
            className="hover:text-blue-700 hover:underline"
          >
            {syllabusTopic.Paper}
          </Link>
          <span>/</span>
          <span className="truncate font-medium text-slate-700">
            {syllabusTopic.Chapter}
          </span>
        </div>

        {/* Main Header Card */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-medium text-slate-500">
                  {syllabusTopic.ID}
                </span>
                {syllabusTopic.Official_No && (
                  <Badge tone="neutral">Official #{syllabusTopic.Official_No}</Badge>
                )}
                {syllabusTopic.Priority && syllabusTopic.Priority !== 'N/A' && (
                  <Badge tone={getPriorityTone(syllabusTopic.Priority)}>
                    {syllabusTopic.Priority}
                  </Badge>
                )}
              </div>
              <h1 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                {syllabusTopic.Topic}
              </h1>
              {syllabusTopic.Subtopic && (
                <p className="text-sm font-medium text-slate-700">
                  Subtopic: {syllabusTopic.Subtopic}
                </p>
              )}
              {syllabusTopic.hasEnglishTranslation && (
                <p className="text-sm text-slate-600">
                  {syllabusTopic.English_Translation}
                  {syllabusTopic.English_Source && (
                    <span className="ml-2 text-xs text-slate-400">
                      ({syllabusTopic.English_Source})
                    </span>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(syllabusTopic.ID, 'syllabus')}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
                  bookmarked
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>

              <button
                type="button"
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ListPlus className="h-3.5 w-3.5" />
                Add Task
              </button>

              <button
                type="button"
                onClick={() => {
                  if (hasLessons) {
                    setTopicLessonsComplete(
                      syllabusTopic.lessons.map((l) => l.Topic_ID),
                      !isComplete
                    );
                  } else {
                    toggleSyllabusTopicComplete(syllabusTopic.ID);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isComplete
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isComplete ? 'Completed' : 'Mark Completed'}
              </button>
            </div>
          </div>

          <ProgressBar
            completed={prog.completed}
            total={prog.total}
            showLabel
            size="sm"
          />

          <dl className="grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Paper & Service Group</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {syllabusTopic.Paper} · {syllabusTopic.Group}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Subject & Section</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {syllabusTopic.Subject} · {syllabusTopic.Section}
              </dd>
            </div>
            {syllabusTopic.Official_Syllabus_Reference && (
              <div>
                <dt className="text-slate-500">Official Reference</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {syllabusTopic.Official_Syllabus_Reference}
                </dd>
              </div>
            )}
            {syllabusTopic.Marks_Weightage && (
              <div>
                <dt className="text-slate-500">Marks / Weightage</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {syllabusTopic.Marks_Weightage}
                </dd>
              </div>
            )}
          </dl>

          {syllabusTopic.keywordAtoms.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 text-xs font-medium text-slate-500">
                Official Syllabus Keywords
              </div>
              <div className="flex flex-wrap gap-1.5">
                {syllabusTopic.keywordAtoms.map((kw) => (
                  <span
                    key={kw}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-800"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {syllabusTopic.verificationNote && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{syllabusTopic.verificationNote}</span>
            </div>
          )}
        </div>

        {/* Mapped Video Lessons (Paper 1) OR Pending Video Notice (Paper 2/3/Final Stage) */}
        {hasLessons ? (
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Mapped Video Lessons ({syllabusTopic.lessons.length})
            </h2>
            <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {syllabusTopic.lessons.map((l) => {
                const done = completedLessonSet.has(l.Topic_ID);
                return (
                  <div
                    key={l.Topic_ID}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleLessonComplete(l.Topic_ID)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-slate-500">
                            {l.Topic_ID}
                          </span>
                          <Badge tone={l.Status === 'Covered' ? 'green' : 'amber'}>
                            {l.Status}
                          </Badge>
                          <Badge tone={getQualityTone(l.Quality)}>{l.Quality}</Badge>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900">
                          {l.Lesson_EN} ·{' '}
                          <span className="font-normal text-slate-600">
                            {l.Lesson_NE}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {l.Primary_Channel} · {l.Primary_Duration} · {l.videos.length}{' '}
                          video{l.videos.length === 1 ? '' : 's'}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/learn/${encodeURIComponent(l.Topic_ID)}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Watch Lesson
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-5 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-800">
                  No video lectures mapped yet for {syllabusTopic.Paper}
                </p>
                <p>
                  The source dataset currently maps YouTube lectures for Paper 1 (GK & GMAT), while{' '}
                  {db.pendingStages.join(' and ')} are listed as pending stages. You can still track your completion status, bookmark this topic, and create study tasks against it.
                </p>
                <a
                  href={
                    syllabusTopic.Paper === 'Final Stage (Computer Skill Test)'
                      ? db.officialSources.exam_scheme_paper1_computer_test_pdf
                      : db.officialSources.paper2_paper3_all_groups_pdf
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                >
                  Open Official PSC Syllabus PDF
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Prev / Next Topic Navigation */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-5">
          {prevTopic ? (
            <Link
              to={`/learn/syllabus/${encodeURIComponent(prevTopic.ID)}`}
              className="flex max-w-[48%] items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">Previous Topic</div>
                <div className="truncate font-medium text-slate-800">
                  {prevTopic.hasEnglishTranslation
                    ? prevTopic.English_Translation
                    : prevTopic.Topic}
                </div>
              </div>
            </Link>
          ) : (
            <div />
          )}

          {nextTopic ? (
            <Link
              to={`/learn/syllabus/${encodeURIComponent(nextTopic.ID)}`}
              className="flex max-w-[48%] items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-right text-xs hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">Next Topic</div>
                <div className="truncate font-medium text-slate-800">
                  {nextTopic.hasEnglishTranslation
                    ? nextTopic.English_Translation
                    : nextTopic.Topic}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          ) : (
            <div />
          )}
        </div>

        {taskModalOpen && (
          <QuickTaskModal
            initialTitle={`Study: ${
              syllabusTopic.hasEnglishTranslation
                ? syllabusTopic.English_Translation
                : syllabusTopic.Topic
            }`}
            initialLinkedId={syllabusTopic.ID}
            initialLinkedKind="syllabus"
            onClose={() => setTaskModalOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ============================================================================
     VIDEO LESSON / COLLECTION WORKSPACE
     ============================================================================ */
  const currentKind: 'lesson' | 'collection' = lesson ? 'lesson' : 'collection';
  const currentId = lesson ? lesson.Topic_ID : collection!.Topic_ID;
  const bookmarked = isBookmarked(currentId, currentKind);
  const lessonCompleted = lesson ? completedLessonSet.has(lesson.Topic_ID) : false;

  // Previous / Next Lesson order
  const prevLesson =
    lesson && lesson.orderIndex > 0 ? db.lessons[lesson.orderIndex - 1] : null;
  const nextLesson =
    lesson && lesson.orderIndex < db.lessons.length - 1
      ? db.lessons[lesson.orderIndex + 1]
      : null;

  // Sibling lessons under same Parent_Topic_ID or same Unit
  const siblingTopicLessons =
    lesson && syllabusTopic
      ? syllabusTopic.lessons.filter((l) => l.Topic_ID !== lesson.Topic_ID)
      : [];
  const unitLessons = lesson
    ? (db.lessonsByUnit.get(lesson.Unit) || []).filter(
        (l) => l.Topic_ID !== lesson.Topic_ID
      )
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Breadcrumb + Prev/Next */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link to="/courses?paper=Paper%201" className="hover:text-blue-700 hover:underline">
            Paper 1
          </Link>
          <span>/</span>
          <span>{lesson ? lesson.Unit : collection!.Unit}</span>
          <span>/</span>
          <span className="font-mono text-slate-700">{currentId}</span>
        </div>

        <div className="flex items-center gap-2">
          {lesson ? (
            <>
              <Link
                to={
                  prevLesson
                    ? `/learn/${encodeURIComponent(prevLesson.Topic_ID)}`
                    : '#'
                }
                aria-disabled={!prevLesson}
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                  prevLesson
                    ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    : 'pointer-events-none border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Prev Lesson
              </Link>
              <Link
                to={
                  nextLesson
                    ? `/learn/${encodeURIComponent(nextLesson.Topic_ID)}`
                    : '#'
                }
                aria-disabled={!nextLesson}
                className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                  nextLesson
                    ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    : 'pointer-events-none border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                Next Lesson
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            db.collections.map((col) => (
              <Link
                key={col.Topic_ID}
                to={`/learn/${encodeURIComponent(col.Topic_ID)}`}
                className={`rounded border px-2.5 py-1.5 text-xs font-medium ${
                  col.Topic_ID === currentId
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {col.Topic_ID}
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Lesson / Collection Title & Action Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {lesson ? (
              <>
                <Badge tone={lesson.Status === 'Covered' ? 'green' : 'amber'}>
                  {lesson.Status}
                </Badge>
                <Badge tone={getQualityTone(lesson.Quality)}>
                  Quality: {lesson.Quality}
                </Badge>
                {lesson.Flags && <Badge tone="neutral">{lesson.Flags}</Badge>}
              </>
            ) : (
              <Badge tone="blue">{collection!.videos.length} PYQ & Practice Videos</Badge>
            )}
          </div>

          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {lesson ? lesson.Lesson_EN : collection!.title}
          </h1>
          <p className="text-sm text-slate-600">
            {lesson ? lesson.Lesson_NE : collection!.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(currentId, currentKind)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium ${
              bookmarked
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            {bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ListPlus className="h-3.5 w-3.5" />
            Add Task
          </button>

          {lesson && (
            <button
              type="button"
              onClick={() => toggleLessonComplete(lesson.Topic_ID)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                lessonCompleted
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {lessonCompleted ? 'Lesson Completed' : 'Mark Completed'}
            </button>
          )}
        </div>
      </div>

      {/* Main 12-Col Video Studio Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Player + Metadata (8 cols) */}
        <div className="space-y-5 lg:col-span-8">
          {activeVideo ? (
            <>
              <YouTubePlayer video={activeVideo} />

              {/* Active Video Metadata Card */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          activeVideo.Priority === 'Primary'
                            ? 'blue'
                            : activeVideo.Priority === 'Optional'
                            ? 'amber'
                            : 'neutral'
                        }
                      >
                        {activeVideo.Priority}
                      </Badge>
                      <Badge tone="neutral">{activeVideo.Coverage}</Badge>
                      <Badge
                        tone={
                          activeVideo.Verification_Status === 'VERIFIED'
                            ? 'green'
                            : 'amber'
                        }
                      >
                        {activeVideo.Verification_Status}
                        {activeVideo.isCaptionVerified ? ' (Caption-checked)' : ''}
                      </Badge>
                      {(activeVideo.Outdated_Flag === 'OUTDATED' ||
                        activeVideo.Outdated_Flag === 'CHECK') &&
                        state.preferences.showOutdatedWarnings && (
                          <Badge tone={getOutdatedTone(activeVideo.Outdated_Flag)}>
                            {activeVideo.Outdated_Flag}
                          </Badge>
                        )}
                      {activeVideo.isUnlisted && (
                        <Badge tone="neutral">Unlisted YouTube Link</Badge>
                      )}
                    </div>

                    <h2 className="text-base font-semibold leading-snug text-slate-900">
                      {activeVideo.Video_Title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleVideoWatched(activeVideo.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                      watchedVideoSet.has(activeVideo.key)
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {watchedVideoSet.has(activeVideo.key)
                      ? 'Watched'
                      : 'Mark Video Watched'}
                  </button>
                </div>

                {/* Outdated / Syllabus Era Alert if relevant */}
                {(activeVideo.Outdated_Flag === 'OUTDATED' ||
                  activeVideo.Outdated_Flag === 'CHECK' ||
                  activeVideo.Syllabus_Era.includes('pre-')) &&
                  state.preferences.showOutdatedWarnings && (
                    <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <span className="font-semibold">
                          Freshness / Era Note ({activeVideo.Outdated_Flag}):
                        </span>{' '}
                        Published {activeVideo.Published} ({activeVideo.Syllabus_Era}).
                        Verify volatile facts, current affairs, or 2081 syllabus changes against newer material.
                      </div>
                    </div>
                  )}

                {/* Honest Metadata Grid */}
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-500">Channel</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {activeVideo.Channel_URL ? (
                        <a
                          href={activeVideo.Channel_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                        >
                          <Tv className="h-3 w-3" />
                          {activeVideo.Channel}
                        </a>
                      ) : (
                        activeVideo.Channel
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-500">Teacher</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {activeVideo.hasExplicitTeacher
                        ? activeVideo.Teacher
                        : 'Not stated in title/desc'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-500">Duration & Published</dt>
                    <dd className="mt-0.5 font-mono text-slate-900">
                      {activeVideo.Duration} · {activeVideo.Published}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-500">Views</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-mono text-slate-900">
                      <Eye className="h-3 w-3 text-slate-400" />
                      {formatViewCount(activeVideo.Views)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-slate-500">Language</dt>
                    <dd className="mt-0.5 text-slate-900">{activeVideo.Language}</dd>
                  </div>

                  <div>
                    <dt className="text-slate-500">Syllabus Era</dt>
                    <dd className="mt-0.5 text-slate-900">{activeVideo.Syllabus_Era}</dd>
                  </div>
                </dl>

                {(activeVideo.Verification_Method || activeVideo.Notes) && (
                  <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    {activeVideo.Verification_Method && (
                      <div>
                        <span className="font-medium text-slate-700">
                          Verification method:{' '}
                        </span>
                        {activeVideo.Verification_Method}
                      </div>
                    )}
                    {activeVideo.Notes && (
                      <div>
                        <span className="font-medium text-slate-700">Notes: </span>
                        {activeVideo.Notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
              No playable videos are mapped for this lesson yet.
            </div>
          )}

          {/* Weak / Partial Guidance (real JSON data only) */}
          {lesson && (lesson.Status_Reason || lesson.gapInfo) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>
                  Coverage Note ({lesson.Status} · {lesson.Quality})
                </span>
              </div>
              {lesson.Status_Reason && <p>{lesson.Status_Reason}</p>}
              {lesson.gapInfo?.Why && (
                <p>
                  <span className="font-semibold">Why limited: </span>
                  {lesson.gapInfo.Why}
                </p>
              )}
              {lesson.gapInfo?.Suggested_next_step && (
                <p>
                  <span className="font-semibold">Suggested study step: </span>
                  {lesson.gapInfo.Suggested_next_step}
                </p>
              )}
            </div>
          )}

          {/* Parent Official Syllabus Topic Context */}
          {lesson && syllabusTopic && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Parent Official Syllabus Topic ({syllabusTopic.ID})
                </span>
                <Link
                  to={`/learn/syllabus/${encodeURIComponent(syllabusTopic.ID)}`}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Open full syllabus topic →
                </Link>
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {syllabusTopic.Topic}
              </div>
              {syllabusTopic.hasEnglishTranslation && (
                <div className="text-xs text-slate-600">
                  {syllabusTopic.English_Translation}
                </div>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                <span>{syllabusTopic.Official_Syllabus_Reference}</span>
                <span>{syllabusTopic.Marks_Weightage}</span>
              </div>
              {syllabusTopic.keywordAtoms.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {syllabusTopic.keywordAtoms.map((kw) => (
                    <span
                      key={kw}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {lesson.Search_Queries_Tried && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowQueries((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    {showQueries ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Search queries checked in dataset
                  </button>
                  {showQueries && (
                    <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-slate-500">
                      {lesson.Search_Queries_Tried}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Video Switcher + Related Lessons (4 cols) */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Available Videos for this Lesson / Collection */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  {lesson ? 'Available Lectures & Practice' : 'Collection Videos'} (
                  {videoList.length})
                </h2>
                {activeVideo && (
                  <button
                    type="button"
                    onClick={() => markVideoWatched(activeVideo.key)}
                    className="text-[11px] font-medium text-blue-700 hover:underline"
                  >
                    {watchedVideoSet.has(activeVideo.key) ? 'Watched ✓' : 'Mark current'}
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Switch between primary, alternative, or practice/PYQ recordings
              </p>
            </div>

            <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
              {videoList.map((v, idx) => {
                const isActive = activeVideo?.key === v.key;
                const isWatched = watchedVideoSet.has(v.key);
                const thumbUrl = v.youtubeId
                  ? `https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`
                  : null;

                return (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => selectVideo(v)}
                    className={`flex w-full items-start gap-3 p-3 text-left transition-colors ${
                      isActive ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded border border-slate-200 bg-slate-900">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <PlayCircle className="h-5 w-5 text-slate-400" />
                        </div>
                      )}
                      <span className="absolute right-1 bottom-1 rounded bg-slate-950/85 px-1 py-0.5 font-mono text-[10px] text-white">
                        {v.Duration}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-semibold uppercase tracking-wide ${
                            v.Priority === 'Primary'
                              ? 'text-blue-700'
                              : v.Priority === 'Optional'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {idx + 1}. {v.Priority} · {v.Coverage}
                        </span>
                        {isWatched && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                      </div>

                      <div
                        className={`text-xs font-medium leading-snug line-clamp-2 ${
                          isActive ? 'text-blue-950' : 'text-slate-900'
                        }`}
                      >
                        {v.Video_Title}
                      </div>

                      <div className="truncate text-[11px] text-slate-500">
                        {v.Channel} · {v.Published}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sibling Lessons in same Syllabus Topic */}
          {siblingTopicLessons.length > 0 && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800">
                Other Lessons in {syllabusTopic?.Official_No} ({siblingTopicLessons.length})
              </div>
              <div className="divide-y divide-slate-100">
                {siblingTopicLessons.map((sib) => {
                  const sibDone = completedLessonSet.has(sib.Topic_ID);
                  return (
                    <Link
                      key={sib.Topic_ID}
                      to={`/learn/${encodeURIComponent(sib.Topic_ID)}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">
                          {sib.Lesson_EN}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {sib.Lesson_NE} · {sib.Primary_Duration}
                        </div>
                      </div>
                      {sibDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <PlayCircle className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Other Lessons in Same Unit + PYQ Link */}
          {lesson && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800">
                Unit Navigation ({lesson.Unit})
              </div>
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
                {unitLessons.map((u) => {
                  const uDone = completedLessonSet.has(u.Topic_ID);
                  return (
                    <Link
                      key={u.Topic_ID}
                      to={`/learn/${encodeURIComponent(u.Topic_ID)}`}
                      className="flex items-center justify-between gap-2 px-4 py-2 text-xs hover:bg-slate-50"
                    >
                      <span className="truncate text-slate-800">{u.Lesson_EN}</span>
                      {uDone && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      )}
                    </Link>
                  );
                })}
              </div>
              <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
                <Link
                  to={
                    lesson.Unit.startsWith('GMAT')
                      ? '/learn/P1-GMAT-ALL'
                      : '/learn/P1-GK-ALL'
                  }
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Open{' '}
                  {lesson.Unit.startsWith('GMAT')
                    ? 'Paper 1 GMAT/IQ PYQs & Boosters'
                    : 'Paper 1 GK PYQs & Orientation'}{' '}
                  →
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      {taskModalOpen && (
        <QuickTaskModal
          initialTitle={
            lesson
              ? `Revise: ${lesson.Lesson_EN}`
              : `Practice: ${collection!.title}`
          }
          initialLinkedId={currentId}
          initialLinkedKind={currentKind}
          onClose={() => setTaskModalOpen(false)}
        />
      )}
    </div>
  );
};
