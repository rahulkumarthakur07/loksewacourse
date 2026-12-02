import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  ListPlus,
  PlayCircle,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type {
  NormalizedLesson,
  NormalizedSyllabusTopic,
  NormalizedVideo,
  StudyCollection,
} from '../types/database';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { QuickTaskModal } from '../components/QuickTaskModal';
import { formatViewCount } from '../data/youtube';

type PanelTab = 'videos' | 'lessons' | 'details';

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
    toggleBookmark,
    isBookmarked,
    recordRecentView,
  } = useLearning();

  const [activeTab, setActiveTab] = useState<PanelTab>('videos');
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

  useEffect(() => {
    setActiveTab('videos');
    window.scrollTo({ top: 0 });
  }, [itemId]);

  const selectVideo = (v: NormalizedVideo) => {
    const next = new URLSearchParams(searchParams);
    next.set('v', v.Video_ID);
    setSearchParams(next, { replace: true });
  };

  if (!db) return null;

  if (!lesson && !collection && !syllabusTopic) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Lesson not found</h1>
        <Link
          to="/courses"
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses
        </Link>
      </div>
    );
  }

  /* ============================================================================
     SYLLABUS TOPIC VIEW (Paper 2 / Paper 3 / Final Stage)
     ============================================================================ */
  if (mode === 'syllabus' && syllabusTopic) {
    const sameTrack = db.syllabusTopics.filter(
      (t) => t.Paper === syllabusTopic.Paper && t.Group === syllabusTopic.Group
    );
    const idx = sameTrack.findIndex((t) => t.ID === syllabusTopic.ID);
    const prevTopic = idx > 0 ? sameTrack[idx - 1] : null;
    const nextTopic =
      idx >= 0 && idx < sameTrack.length - 1 ? sameTrack[idx + 1] : null;

    const hasLessons = syllabusTopic.lessons.length > 0;
    const isComplete = hasLessons
      ? syllabusTopic.lessons.every((l) => completedLessonSet.has(l.Topic_ID))
      : completedTopicSet.has(syllabusTopic.ID);
    const bookmarked = isBookmarked(syllabusTopic.ID, 'syllabus');

    return (
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 lg:py-8">
        <Link
          to={`/courses?paper=${encodeURIComponent(syllabusTopic.Paper)}${
            syllabusTopic.Paper === 'Paper 3'
              ? `&group=${encodeURIComponent(syllabusTopic.Group)}`
              : ''
          }`}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {syllabusTopic.Paper}
        </Link>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs text-slate-500">{syllabusTopic.Chapter}</div>
            <h1 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              {syllabusTopic.Topic}
            </h1>
            {syllabusTopic.Subtopic && (
              <p className="text-sm font-medium text-slate-700">
                {syllabusTopic.Subtopic}
              </p>
            )}
            {syllabusTopic.hasEnglishTranslation && (
              <p className="text-sm text-slate-600">
                {syllabusTopic.English_Translation}
              </p>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
                isComplete
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              <Check className="h-4 w-4" />
              {isComplete ? 'Completed' : 'Mark Complete'}
            </button>

            {nextTopic ? (
              <Link
                to={`/learn/syllabus/${encodeURIComponent(nextTopic.ID)}`}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                Next Topic
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                to="/courses"
                className="flex min-h-[46px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Back to Courses
              </Link>
            )}
          </div>

          {/* Secondary Actions */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            {prevTopic && (
              <Link
                to={`/learn/syllabus/${encodeURIComponent(prevTopic.ID)}`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Previous
              </Link>
            )}

            <button
              type="button"
              onClick={() => toggleBookmark(syllabusTopic.ID, 'syllabus')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                bookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              {bookmarked ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              onClick={() => setTaskModalOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <ListPlus className="h-3.5 w-3.5" />
              Add Task
            </button>
          </div>

          {/* Relevant Official Details */}
          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            {syllabusTopic.Marks_Weightage && (
              <div>
                <span className="font-medium text-slate-800">Marks: </span>
                {syllabusTopic.Marks_Weightage}
              </div>
            )}
            {syllabusTopic.Official_Syllabus_Reference && (
              <div>
                <span className="font-medium text-slate-800">Source: </span>
                {syllabusTopic.Official_Syllabus_Reference}
              </div>
            )}
            {syllabusTopic.keywordAtoms.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {syllabusTopic.keywordAtoms.map((kw) => (
                  <span
                    key={kw}
                    className="rounded bg-slate-100 px-2 py-0.5 text-slate-700"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {hasLessons ? (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {syllabusTopic.lessons.map((l) => (
              <Link
                key={l.Topic_ID}
                to={`/learn/${encodeURIComponent(l.Topic_ID)}`}
                className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">
                    {l.Lesson_EN}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {l.Lesson_NE} · {l.Primary_Duration}
                  </div>
                </div>
                <PlayCircle className="h-5 w-5 shrink-0 text-blue-700" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-600">
            <span>Video lectures for {syllabusTopic.Paper} are not mapped yet.</span>
            <a
              href={
                syllabusTopic.Paper === 'Final Stage (Computer Skill Test)'
                  ? db.officialSources.exam_scheme_paper1_computer_test_pdf
                  : db.officialSources.paper2_paper3_all_groups_pdf
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              PSC PDF
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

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
     VIDEO LESSON / COLLECTION VIEW (Video-First, Mobile-First)
     ============================================================================ */
  const currentKind: 'lesson' | 'collection' = lesson ? 'lesson' : 'collection';
  const currentId = lesson ? lesson.Topic_ID : collection!.Topic_ID;
  const bookmarked = isBookmarked(currentId, currentKind);
  const lessonCompleted = lesson ? completedLessonSet.has(lesson.Topic_ID) : false;

  const prevLesson =
    lesson && lesson.orderIndex > 0 ? db.lessons[lesson.orderIndex - 1] : null;
  const nextLesson =
    lesson && lesson.orderIndex < db.lessons.length - 1
      ? db.lessons[lesson.orderIndex + 1]
      : null;

  const unitLessons = lesson ? db.lessonsByUnit.get(lesson.Unit) || [] : [];

  const renderVideoList = () => (
    <div className="divide-y divide-slate-100">
      {videoList.map((v, i) => {
        const isActive = activeVideo?.key === v.key;
        const watched = watchedVideoSet.has(v.key);
        const thumb = v.youtubeId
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
            <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-md bg-slate-900">
              {thumb ? (
                <img
                  src={thumb}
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

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span
                  className={`font-semibold ${
                    isActive ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {i === 0 && v.Priority === 'Primary'
                    ? 'Recommended'
                    : `${v.Priority} · ${v.Coverage}`}
                </span>
                {watched && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                )}
              </div>
              <div className="line-clamp-2 text-xs font-medium leading-snug text-slate-900">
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
  );

  const renderUnitLessons = () => (
    <div className="divide-y divide-slate-100">
      {unitLessons.map((u) => {
        const isCurrent = u.Topic_ID === lesson?.Topic_ID;
        const done = completedLessonSet.has(u.Topic_ID);
        return (
          <Link
            key={u.Topic_ID}
            to={`/learn/${encodeURIComponent(u.Topic_ID)}`}
            className={`flex min-h-[50px] items-center justify-between gap-2.5 px-4 py-2.5 text-sm transition-colors ${
              isCurrent
                ? 'bg-blue-50 font-semibold text-blue-900'
                : 'text-slate-800 hover:bg-slate-50'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate">{u.Lesson_EN}</div>
              <div className="truncate text-xs font-normal text-slate-500">
                {u.Lesson_NE} · {u.Primary_Duration}
              </div>
            </div>
            {done ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : isCurrent ? (
              <PlayCircle className="h-4 w-4 shrink-0 text-blue-700" />
            ) : null}
          </Link>
        );
      })}
    </div>
  );

  const renderDetails = () => (
    <div className="space-y-4 p-4 text-xs text-slate-600">
      {activeVideo && (
        <div className="space-y-2">
          <div className="font-semibold text-slate-900">
            {activeVideo.Video_Title}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500">
            <span>Channel: {activeVideo.Channel}</span>
            {activeVideo.hasExplicitTeacher && (
              <span>Teacher: {activeVideo.Teacher}</span>
            )}
            <span>Duration: {activeVideo.Duration}</span>
            <span>Published: {activeVideo.Published}</span>
            <span>Views: {formatViewCount(activeVideo.Views)}</span>
          </div>
          {(activeVideo.Outdated_Flag === 'OUTDATED' ||
            activeVideo.Outdated_Flag === 'CHECK') &&
            state.preferences.showOutdatedWarnings && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  Published {activeVideo.Published} ({activeVideo.Outdated_Flag}).
                  Double-check recent facts or figures.
                </span>
              </div>
            )}
          {activeVideo.Notes && <p>{activeVideo.Notes}</p>}
        </div>
      )}

      {lesson?.gapInfo && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 space-y-1">
          <div className="font-semibold">Study Note</div>
          <p>{lesson.gapInfo.Suggested_next_step}</p>
        </div>
      )}

      {syllabusTopic && (
        <div className="space-y-1 border-t border-slate-100 pt-3">
          <div className="font-semibold text-slate-800">Official Syllabus</div>
          <p className="text-slate-700">{syllabusTopic.Topic}</p>
          {syllabusTopic.hasEnglishTranslation && (
            <p className="text-slate-500">{syllabusTopic.English_Translation}</p>
          )}
          <p className="text-[11px] text-slate-400">
            {syllabusTopic.Official_Syllabus_Reference}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:py-6">
      {/* Compact Top Back Bar */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          to="/courses?paper=Paper%201"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="truncate">
            {lesson ? lesson.Unit : collection!.Unit}
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleBookmark(currentId, currentKind)}
            aria-label={bookmarked ? 'Remove bookmark' : 'Save lesson'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              bookmarked
                ? 'border-amber-300 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            aria-label="Add to study planner"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
          >
            <ListPlus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Layout: 1-col on mobile, clean 12-col on desktop */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {/* Edge-to-edge on mobile, framed on sm+ */}
          {activeVideo ? (
            <div className="-mx-4 sm:mx-0">
              <YouTubePlayer video={activeVideo} />
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No video available for this lesson.
            </div>
          )}

          {/* Lesson Title + Primary Actions */}
          <div className="space-y-4">
            <div>
              <h1 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                {lesson ? lesson.Lesson_EN : collection!.title}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                {lesson ? lesson.Lesson_NE : collection!.subtitle}
              </p>
            </div>

            {/* Obvious Primary Actions: Mark Complete + Next Lesson */}
            {lesson && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(lesson.Topic_ID)}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
                    lessonCompleted
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  {lessonCompleted ? 'Completed' : 'Mark Complete'}
                </button>

                {nextLesson ? (
                  <Link
                    to={`/learn/${encodeURIComponent(nextLesson.Topic_ID)}`}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 active:bg-slate-100"
                  >
                    Next Lesson
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    to="/courses?paper=Paper%201"
                    className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    All Lessons
                  </Link>
                )}
              </div>
            )}

            {/* Quiet Previous Lesson Link */}
            {prevLesson && (
              <div>
                <Link
                  to={`/learn/${encodeURIComponent(prevLesson.Topic_ID)}`}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous: {prevLesson.Lesson_EN}
                </Link>
              </div>
            )}
          </div>

          {/* Desktop Details Card (cleanly under player) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
            {renderDetails()}
          </div>
        </div>

        {/* Companion Panel (Tabs on mobile & desktop so nothing overwhelms) */}
        <aside className="lg:col-span-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 lg:grid-cols-2">
              <button
                type="button"
                onClick={() => setActiveTab('videos')}
                className={`min-h-[44px] px-3 text-xs font-semibold transition-colors ${
                  activeTab === 'videos'
                    ? 'border-b-2 border-blue-700 bg-white text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Videos ({videoList.length})
              </button>

              {lesson && (
                <button
                  type="button"
                  onClick={() => setActiveTab('lessons')}
                  className={`min-h-[44px] px-3 text-xs font-semibold transition-colors ${
                    activeTab === 'lessons'
                      ? 'border-b-2 border-blue-700 bg-white text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Unit ({unitLessons.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`min-h-[44px] px-3 text-xs font-semibold transition-colors lg:hidden ${
                  activeTab === 'details'
                    ? 'border-b-2 border-blue-700 bg-white text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Details
              </button>
            </div>

            <div className="max-h-[480px] overflow-y-auto lg:max-h-[600px]">
              {activeTab === 'videos' && renderVideoList()}
              {activeTab === 'lessons' && lesson && renderUnitLessons()}
              {activeTab === 'details' && renderDetails()}
            </div>
          </div>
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
