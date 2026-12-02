import type {
  ChapterNode,
  GroupNode,
  MissingTopicEntry,
  NormalizedDatabase,
  NormalizedLesson,
  NormalizedSyllabusTopic,
  NormalizedVideo,
  PaperNode,
  PlaylistInfo,
  RawLessonWithVideos,
  RawNasuDatabase,
  RawSyllabusRow,
  RawVideoMapping,
  SectionNode,
  StudyCollection,
  SubjectNode,
} from '../types/database';
import {
  extractSuggestedTimestamp,
  extractYouTubeVideoId,
  parseDurationToSeconds,
} from './youtube';

function parseViews(raw: string | number | undefined): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (typeof raw === 'string') {
    const num = Number(raw.replace(/,/g, '').trim());
    return Number.isFinite(num) ? num : 0;
  }
  return 0;
}

function getShortGroupName(fullGroup: string): string {
  const idx = fullGroup.indexOf('(');
  if (idx > 0) return fullGroup.slice(0, idx).trim();
  return fullGroup;
}

function normalizeVideo(raw: RawVideoMapping): NormalizedVideo {
  const youtubeId = extractYouTubeVideoId(raw.URL, raw.Video_ID);
  const { seconds, label } = extractSuggestedTimestamp(raw.Notes);
  const teacher = (raw.Teacher || '').trim();
  const hasExplicitTeacher =
    Boolean(teacher) && !teacher.toLowerCase().startsWith('not stated');

  return {
    key: `${raw.Topic_ID}::${raw.Video_ID || youtubeId || raw.URL}::${raw.Priority}`,
    Topic_ID: raw.Topic_ID,
    Paper: raw.Paper,
    Unit: raw.Unit,
    Lesson: raw.Lesson,
    Video_Title: raw.Video_Title,
    URL: raw.URL,
    Video_ID: raw.Video_ID,
    youtubeId,
    Channel: (raw.Channel || '').trim(),
    Channel_ID: raw.Channel_ID,
    Channel_URL: raw.Channel_URL,
    Teacher: teacher,
    hasExplicitTeacher,
    Duration: raw.Duration,
    durationSeconds: parseDurationToSeconds(raw.Duration),
    Published: raw.Published,
    Playlist_URL: raw.Playlist_URL || '',
    Playlist_Title: raw.Playlist_Title || '',
    Language: raw.Language,
    Coverage: raw.Coverage,
    Priority: raw.Priority,
    Free_Public: raw.Free_Public,
    Verification_Status: raw.Verification_Status,
    Verification_Method: raw.Verification_Method,
    isCaptionVerified: (raw.Verification_Method || '').toLowerCase().includes('caption keyword check'),
    Outdated_Flag: raw.Outdated_Flag || 'OK',
    Syllabus_Era: raw.Syllabus_Era || '',
    Views: parseViews(raw.Views),
    Notes: raw.Notes || '',
    isUnlisted: (raw.Notes || '').toLowerCase().includes('unlisted'),
    suggestedStartSeconds: seconds,
    suggestedStartLabel: label,
  };
}

function normalizeLesson(
  raw: RawLessonWithVideos,
  gapMap: Map<string, MissingTopicEntry>,
  orderIndex: number
): NormalizedLesson {
  const videos = (raw.videos || []).map(normalizeVideo);
  const primaryVideo =
    videos.find((v) => v.Priority === 'Primary') ?? videos[0] ?? null;

  return {
    Topic_ID: raw.Topic_ID,
    Paper: raw.Paper,
    Unit: raw.Unit,
    Parent_Topic_ID: raw.Parent_Topic_ID,
    Parent_Syllabus_Topic: raw.Parent_Syllabus_Topic,
    Parent_English: raw.Parent_English,
    Lesson_EN: raw.Lesson_EN,
    Lesson_NE: raw.Lesson_NE,
    Status: raw.Status,
    Quality: raw.Quality,
    Status_Reason: raw.Status_Reason || '',
    Primary_Title: raw.Primary_Title,
    Primary_URL: raw.Primary_URL,
    Primary_Channel: raw.Primary_Channel,
    Primary_Channel_URL: raw.Primary_Channel_URL,
    Primary_Teacher: raw.Primary_Teacher,
    Primary_Duration: raw.Primary_Duration,
    Primary_Published: raw.Primary_Published,
    Primary_Verification: raw.Primary_Verification,
    Primary_Outdated_Flag: raw.Primary_Outdated_Flag,
    Flags: raw.Flags || '',
    Notes: raw.Notes || '',
    Search_Queries_Tried: raw.Search_Queries_Tried || '',
    videos,
    primaryVideo,
    gapInfo: gapMap.get(raw.Topic_ID) ?? null,
    orderIndex,
  };
}

function normalizeSyllabusRow(
  row: RawSyllabusRow,
  lessonsByParent: Map<string, NormalizedLesson[]>,
  orderIndex: number
): NormalizedSyllabusTopic {
  const rawEng = (row.English_Translation || '').trim();
  const hasEnglishTranslation =
    Boolean(rawEng) && rawEng !== '(original is in English)';

  const verificationParts = (row.Verification_Status || '').split('| NOTE:');
  const verificationNote =
    verificationParts.length > 1 ? verificationParts.slice(1).join(' | ').trim() : null;

  const keywordAtoms = (row.Keyword_Atoms_Derived || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    ID: row.ID,
    Paper: row.Paper,
    Group: row.Group,
    Subject: row.Subject,
    Section: row.Section,
    Chapter: row.Chapter,
    Topic: row.Topic,
    Subtopic: (row.Subtopic || '').trim(),
    Official_Syllabus_Reference: row.Official_Syllabus_Reference,
    Marks_Weightage: row.Marks_Weightage,
    Priority: row.Priority,
    Official_No: row.Official_No,
    English_Translation: rawEng,
    hasEnglishTranslation,
    English_Source: row.English_Source,
    keywordAtoms,
    Verification_Status: row.Verification_Status,
    verificationNote,
    lessons: lessonsByParent.get(row.ID) ?? [],
    orderIndex,
  };
}

function buildHierarchy(topics: NormalizedSyllabusTopic[]): PaperNode[] {
  const paperMap = new Map<
    string,
    Map<string, Map<string, Map<string, Map<string, NormalizedSyllabusTopic[]>>>>
  >();

  for (const t of topics) {
    if (!paperMap.has(t.Paper)) paperMap.set(t.Paper, new Map());
    const groupMap = paperMap.get(t.Paper)!;

    if (!groupMap.has(t.Group)) groupMap.set(t.Group, new Map());
    const subjectMap = groupMap.get(t.Group)!;

    if (!subjectMap.has(t.Subject)) subjectMap.set(t.Subject, new Map());
    const sectionMap = subjectMap.get(t.Subject)!;

    if (!sectionMap.has(t.Section)) sectionMap.set(t.Section, new Map());
    const chapterMap = sectionMap.get(t.Section)!;

    if (!chapterMap.has(t.Chapter)) chapterMap.set(t.Chapter, []);
    chapterMap.get(t.Chapter)!.push(t);
  }

  const papers: PaperNode[] = [];
  for (const [paperName, groupMap] of paperMap.entries()) {
    let paperHasVideos = false;
    const groups: GroupNode[] = [];

    for (const [groupName, subjectMap] of groupMap.entries()) {
      const subjects: SubjectNode[] = [];
      for (const [subjectName, sectionMap] of subjectMap.entries()) {
        const sections: SectionNode[] = [];
        for (const [sectionName, chapterMap] of sectionMap.entries()) {
          const chapters: ChapterNode[] = [];
          for (const [chapterName, chapterTopics] of chapterMap.entries()) {
            if (chapterTopics.some((ct) => ct.lessons.length > 0)) {
              paperHasVideos = true;
            }
            chapters.push({ name: chapterName, topics: chapterTopics });
          }
          sections.push({ name: sectionName, chapters });
        }
        subjects.push({ name: subjectName, sections });
      }
      groups.push({
        name: groupName,
        shortName: getShortGroupName(groupName),
        subjects,
      });
    }

    papers.push({
      name: paperName,
      groups,
      hasMappedVideos: paperHasVideos,
    });
  }

  return papers;
}

export function normalizeDatabase(raw: RawNasuDatabase): NormalizedDatabase {
  const gapMap = new Map<string, MissingTopicEntry>();
  for (const m of raw.paper1_stage2.missing_topics || []) {
    gapMap.set(m.Topic_ID, m);
  }

  const lessons: NormalizedLesson[] = (raw.paper1_stage2.lessons_with_videos || []).map(
    (l, index) => normalizeLesson(l, gapMap, index)
  );
  const lessonById = new Map<string, NormalizedLesson>();
  const lessonsByParent = new Map<string, NormalizedLesson[]>();
  const lessonsByUnit = new Map<string, NormalizedLesson[]>();
  const unitOrder: string[] = [];

  for (const lesson of lessons) {
    lessonById.set(lesson.Topic_ID, lesson);

    if (!lessonsByParent.has(lesson.Parent_Topic_ID)) {
      lessonsByParent.set(lesson.Parent_Topic_ID, []);
    }
    lessonsByParent.get(lesson.Parent_Topic_ID)!.push(lesson);

    if (!lessonsByUnit.has(lesson.Unit)) {
      lessonsByUnit.set(lesson.Unit, []);
      unitOrder.push(lesson.Unit);
    }
    lessonsByUnit.get(lesson.Unit)!.push(lesson);
  }

  const syllabusTopics: NormalizedSyllabusTopic[] = (raw.syllabus.flat || []).map(
    (row, index) => normalizeSyllabusRow(row, lessonsByParent, index)
  );
  const syllabusById = new Map<string, NormalizedSyllabusTopic>();
  for (const topic of syllabusTopics) {
    syllabusById.set(topic.ID, topic);
  }

  const papers = buildHierarchy(syllabusTopics);

  const paper3Node = papers.find((p) => p.name === 'Paper 3');
  const paper3Groups = paper3Node ? paper3Node.groups.map((g) => g.name) : [];

  // Normalize all video_library rows (522) and build paper-wide PYQ/Practice/Revision collections (P1-GK-ALL, P1-GMAT-ALL)
  const allVideos = (raw.paper1_stage2.video_library || []).map(normalizeVideo);

  // Build channel lookup for enriching practice_and_revision entries if needed
  const channelUrlByName = new Map<string, string>();
  for (const ch of raw.channels || []) {
    channelUrlByName.set(ch.channel_name.trim(), ch.channel_url);
  }
  for (const v of allVideos) {
    if (!v.Channel_URL && channelUrlByName.has(v.Channel)) {
      v.Channel_URL = channelUrlByName.get(v.Channel);
    }
  }

  const collectionSpecs: Array<{
    id: string;
    title: string;
    subtitle: string;
    unit: string;
  }> = [
    {
      id: 'P1-GK-ALL',
      title: 'Paper 1 General Knowledge — Full PYQs, Model Sets & Orientation',
      subtitle: 'Past year solutions (2081, 2083), model sets, syllabus decoded & roadmap videos across all GK units',
      unit: 'Paper 1 GK (all units)',
    },
    {
      id: 'P1-GMAT-ALL',
      title: 'Paper 1 GMAT / IQ — PYQs, Orientation & Booster Sessions',
      subtitle: 'Paper-wide IQ orientation classes, NaSu & Kharidar past paper feedback, and exam booster lectures',
      unit: 'Paper 1 GMAT/IQ (all units)',
    },
  ];

  const collections: StudyCollection[] = [];
  const collectionById = new Map<string, StudyCollection>();
  for (const spec of collectionSpecs) {
    const collVideos = allVideos.filter((v) => v.Topic_ID === spec.id);
    if (collVideos.length > 0) {
      const col: StudyCollection = {
        Topic_ID: spec.id,
        title: spec.title,
        subtitle: spec.subtitle,
        Unit: spec.unit,
        Paper: 'Paper 1',
        videos: collVideos,
      };
      collections.push(col);
      collectionById.set(col.Topic_ID, col);
    }
  }

  // Extract unique playlists from allVideos
  const playlistMap = new Map<string, PlaylistInfo>();
  for (const v of allVideos) {
    if (!v.Playlist_URL) continue;
    if (!playlistMap.has(v.Playlist_URL)) {
      playlistMap.set(v.Playlist_URL, {
        url: v.Playlist_URL,
        title: v.Playlist_Title || v.Playlist_URL,
        channelName: v.Channel,
        channelUrl: v.Channel_URL,
        videoCount: 0,
        videos: [],
      });
    }
    const pl = playlistMap.get(v.Playlist_URL)!;
    if (!pl.videos.some((existing) => existing.Video_ID === v.Video_ID)) {
      pl.videos.push(v);
      pl.videoCount = pl.videos.length;
    }
  }
  const playlists = Array.from(playlistMap.values()).sort(
    (a, b) => b.videoCount - a.videoCount
  );

  // Aggregate unique video stats accurately from video_library
  const uniqueVideoVerified = new Map<string, boolean>();
  const uniqueVideoCaption = new Map<string, boolean>();
  for (const v of allVideos) {
    const uid = v.Video_ID || v.URL;
    if (!uniqueVideoVerified.has(uid)) {
      uniqueVideoVerified.set(uid, v.Verification_Status === 'VERIFIED');
    } else if (v.Verification_Status === 'VERIFIED') {
      uniqueVideoVerified.set(uid, true);
    }
    if (!uniqueVideoCaption.has(uid)) {
      uniqueVideoCaption.set(uid, v.isCaptionVerified);
    } else if (v.isCaptionVerified) {
      uniqueVideoCaption.set(uid, true);
    }
  }

  const totalPrimaryDurationSeconds = lessons.reduce(
    (acc, l) => acc + (l.primaryVideo?.durationSeconds ?? 0),
    0
  );

  const defaultGroup = paper3Groups[0] || '';
  const totalStudyItemsForDefaultTrack = syllabusTopics
    .filter((t) => t.Paper !== 'Paper 3' || !defaultGroup || t.Group === defaultGroup)
    .reduce((sum, t) => sum + (t.lessons.length > 0 ? t.lessons.length : 1), 0);

  return {
    raw,
    project: raw.project,
    generated: raw.generated,
    officialSources: raw.official_sources,
    examStructure: raw.exam_structure || [],
    pendingStages: raw.pending_stages || [],
    counts: raw.counts,
    papers,
    paper3Groups,
    syllabusTopics,
    syllabusById,
    lessons,
    lessonById,
    collections,
    collectionById,
    allVideos,
    channels: [...(raw.channels || [])].sort((a, b) => b.video_count - a.video_count),
    playlists,
    coverageSummary: raw.paper1_stage2.coverage_summary || [],
    unitOrder,
    lessonsByUnit,
    totalPrimaryDurationSeconds,
    verifiedVideoCount: Array.from(uniqueVideoVerified.values()).filter(Boolean).length,
    captionVerifiedCount: Array.from(uniqueVideoCaption.values()).filter(Boolean).length,
    totalStudyItemsForDefaultTrack,
  };
}

let cachedPromise: Promise<NormalizedDatabase> | null = null;

export function loadCourseDatabase(): Promise<NormalizedDatabase> {
  if (!cachedPromise) {
    cachedPromise = import('../../nasu_complete_database.json').then((mod) => {
      const raw = (mod.default ?? mod) as unknown as RawNasuDatabase;
      return normalizeDatabase(raw);
    });
  }
  return cachedPromise;
}
