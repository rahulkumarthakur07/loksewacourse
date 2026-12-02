import type {
  ChapterNode,
  GroupNode,
  NormalizedDatabase,
  NormalizedLesson,
  NormalizedSyllabusTopic,
  PaperNode,
  SectionNode,
  SubjectNode,
} from '../types/database';

export interface ProgressMetric {
  completed: number;
  total: number;
  percentage: number;
}

function makeMetric(completed: number, total: number): ProgressMetric {
  if (total <= 0) return { completed: 0, total: 0, percentage: 0 };
  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
  };
}

/**
 * Progress for a single SyllabusTopic:
 * - If it has mapped sub-lessons (Paper 1), progress is derived from its lessons.
 * - Otherwise (Paper 2, Paper 3, Final Stage), progress is 0/1 or 1/1 from completedTopicIds.
 */
export function getTopicProgress(
  topic: NormalizedSyllabusTopic,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  if (topic.lessons.length > 0) {
    const done = topic.lessons.filter((l) => completedLessonSet.has(l.Topic_ID)).length;
    return makeMetric(done, topic.lessons.length);
  }
  const done = completedTopicSet.has(topic.ID) ? 1 : 0;
  return makeMetric(done, 1);
}

export function isTopicCompleted(
  topic: NormalizedSyllabusTopic,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): boolean {
  const m = getTopicProgress(topic, completedLessonSet, completedTopicSet);
  return m.total > 0 && m.completed === m.total;
}

export function getTopicsListProgress(
  topics: NormalizedSyllabusTopic[],
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  let completed = 0;
  let total = 0;
  for (const t of topics) {
    const m = getTopicProgress(t, completedLessonSet, completedTopicSet);
    completed += m.completed;
    total += m.total;
  }
  return makeMetric(completed, total);
}

export function getChapterProgress(
  chapter: ChapterNode,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  return getTopicsListProgress(chapter.topics, completedLessonSet, completedTopicSet);
}

export function getSectionProgress(
  section: SectionNode,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  const topics = section.chapters.flatMap((c) => c.topics);
  return getTopicsListProgress(topics, completedLessonSet, completedTopicSet);
}

export function getSubjectProgress(
  subject: SubjectNode,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  const topics = subject.sections.flatMap((s) => s.chapters.flatMap((c) => c.topics));
  return getTopicsListProgress(topics, completedLessonSet, completedTopicSet);
}

export function getGroupProgress(
  group: GroupNode,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>
): ProgressMetric {
  const topics = group.subjects.flatMap((sub) =>
    sub.sections.flatMap((s) => s.chapters.flatMap((c) => c.topics))
  );
  return getTopicsListProgress(topics, completedLessonSet, completedTopicSet);
}

export function getPaperProgress(
  paper: PaperNode,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>,
  targetServiceGroup?: string
): ProgressMetric {
  const relevantGroups =
    paper.name === 'Paper 3' && targetServiceGroup
      ? paper.groups.filter((g) => g.name === targetServiceGroup)
      : paper.groups;

  const topics = relevantGroups.flatMap((g) =>
    g.subjects.flatMap((sub) =>
      sub.sections.flatMap((s) => s.chapters.flatMap((c) => c.topics))
    )
  );
  return getTopicsListProgress(topics, completedLessonSet, completedTopicSet);
}

export function getUnitProgress(
  unitLessons: NormalizedLesson[],
  completedLessonSet: Set<string>
): ProgressMetric {
  const done = unitLessons.filter((l) => completedLessonSet.has(l.Topic_ID)).length;
  return makeMetric(done, unitLessons.length);
}

export function getOverallTrackProgress(
  db: NormalizedDatabase,
  completedLessonSet: Set<string>,
  completedTopicSet: Set<string>,
  targetServiceGroup?: string
): ProgressMetric {
  let completed = 0;
  let total = 0;
  for (const paper of db.papers) {
    const m = getPaperProgress(paper, completedLessonSet, completedTopicSet, targetServiceGroup);
    completed += m.completed;
    total += m.total;
  }
  return makeMetric(completed, total);
}
