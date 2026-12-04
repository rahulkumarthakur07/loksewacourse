import type {
  ChannelRecord,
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
  RawPaper2Lesson,
  RawPaper3GALesson,
  RawPaper3OtherLesson,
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
  // Paper 2/3 rows use `Chapter` instead of `Unit` and `Medium` instead of
  // `Language`, and their `Topic_ID` is the parent syllabus ID. The lesson
  // ID lives in `Lesson_ID` — use it so `video.Topic_ID === lesson.Topic_ID`
  // keeps holding for every paper (paper-wide collection rows have no
  // `Lesson_ID` and correctly keep their `Topic_ID`).
  const lessonId = raw.Lesson_ID || raw.Topic_ID;
  const unit = raw.Unit || raw.Chapter || '';
  const language = raw.Language || raw.Medium || '';

  return {
    key: `${lessonId}::${raw.Video_ID || youtubeId || raw.URL}::${raw.Priority}`,
    Topic_ID: lessonId,
    Paper: raw.Paper,
    Unit: unit,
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
    Language: language,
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

function extractFirstUrl(text: string | undefined): string {
  if (!text) return '';
  const m = text.match(/https?:\/\/[^\s|]+/);
  return m ? m[0] : '';
}

function primaryDisplayFromVideo(primaryVideo: NormalizedVideo | null) {
  return {
    Primary_Title: primaryVideo?.Video_Title || '',
    Primary_URL: primaryVideo?.URL || '',
    Primary_Channel: primaryVideo?.Channel || '',
    Primary_Channel_URL: primaryVideo?.Channel_URL || '',
    Primary_Teacher: primaryVideo?.Teacher || '',
    Primary_Duration: primaryVideo?.Duration || '',
    Primary_Published: primaryVideo?.Published || '',
    Primary_Verification:
      primaryVideo?.Verification_Method || primaryVideo?.Verification_Status || '',
    Primary_Outdated_Flag: primaryVideo?.Outdated_Flag || 'OK',
  };
}

function normalizePaper2Lesson(
  raw: RawPaper2Lesson,
  gapMap: Map<string, MissingTopicEntry>,
  orderIndex: number
): NormalizedLesson {
  const videos = (raw.Videos || raw.videos || []).map(normalizeVideo);
  const primaryVideo =
    videos.find((v) => v.Priority === 'Primary') ?? videos[0] ?? null;

  return {
    Topic_ID: raw.Lesson_ID,
    Paper: raw.Paper || 'Paper 2',
    Unit: raw.Chapter || '',
    Parent_Topic_ID: raw.Topic_ID,
    Parent_Syllabus_Topic: raw.Syllabus_Topic || '',
    Parent_English: '',
    Lesson_EN: raw.Lesson_EN,
    Lesson_NE: raw.Lesson_NE,
    Status: raw.Nepali_Status || '',
    Quality: raw.English_Strength || raw.Medium_Availability || '',
    Status_Reason: raw.English_Status || '',
    ...primaryDisplayFromVideo(primaryVideo),
    Flags: raw.Flags || '',
    Notes: '',
    Search_Queries_Tried: [raw.Queries_Tried_Nepali, raw.Queries_Tried_English]
      .filter(Boolean)
      .join(' | '),
    videos,
    primaryVideo,
    gapInfo: gapMap.get(raw.Lesson_ID) ?? null,
    orderIndex,
  };
}

function normalizePaper3GALesson(
  raw: RawPaper3GALesson,
  gapMap: Map<string, MissingTopicEntry>,
  orderIndex: number
): NormalizedLesson {
  const videos = (raw.videos || []).map(normalizeVideo);
  const primaryVideo =
    videos.find((v) => v.Priority === 'Primary') ?? videos[0] ?? null;

  return {
    Topic_ID: raw.Lesson_ID,
    Paper: 'Paper 3',
    Unit: raw.Chapter || '',
    Parent_Topic_ID: raw.Parent_Topic_ID,
    Parent_Syllabus_Topic: raw.Syllabus?.Nepali || '',
    Parent_English: raw.Syllabus?.English || '',
    Lesson_EN: raw.Lesson_EN,
    Lesson_NE: raw.Lesson_NE,
    Status: raw.Status_Nepali || '',
    Quality: raw.Status_English || raw.Medium_Availability || '',
    Status_Reason: raw.Medium_Availability || '',
    ...primaryDisplayFromVideo(primaryVideo),
    Flags: '',
    Notes: '',
    Search_Queries_Tried: raw.Queries_Tried || '',
    videos,
    primaryVideo,
    gapInfo: gapMap.get(raw.Lesson_ID) ?? null,
    orderIndex,
  };
}

function normalizePaper3OtherLesson(
  raw: RawPaper3OtherLesson,
  gapMap: Map<string, MissingTopicEntry>,
  orderIndex: number
): NormalizedLesson {
  const videos = (raw.videos || []).map(normalizeVideo);
  const primaryVideo =
    videos.find((v) => v.Priority === 'Primary') ?? videos[0] ?? null;

  return {
    Topic_ID: raw.Lesson_ID,
    Paper: raw.Paper || 'Paper 3',
    Unit: raw.Chapter || '',
    Parent_Topic_ID: raw.Parent_Topic_ID,
    Parent_Syllabus_Topic: raw.Parent_Syllabus_Topic_NE || '',
    Parent_English: '',
    Lesson_EN: raw.Lesson_EN,
    Lesson_NE: raw.Lesson_NE,
    Status: raw.Status_Nepali || '',
    Quality: raw.Status_English || raw.Medium_Availability || '',
    Status_Reason: raw.Medium_Availability || '',
    ...primaryDisplayFromVideo(primaryVideo),
    Flags: raw.Outdated_Flags || '',
    Notes: '',
    Search_Queries_Tried: [
      raw.Search_Queries_Tried_Nepali,
      raw.Search_Queries_Tried_English,
    ]
      .filter(Boolean)
      .join(' | '),
    videos,
    primaryVideo,
    gapInfo: gapMap.get(raw.Lesson_ID) ?? null,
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
  const paper1Section = raw.paper1 ?? raw.paper1_stage2;

  const gapMap = new Map<string, MissingTopicEntry>();
  for (const m of paper1Section?.missing_topics || []) {
    gapMap.set(m.Topic_ID, m);
  }
  for (const m of raw.paper2?.missing_topics || []) {
    gapMap.set(m.Lesson_ID, {
      Topic_ID: m.Lesson_ID,
      Unit: m.Chapter,
      Lesson_EN: m.Lesson,
      Lesson_NE: '',
      Status: m.Status || '',
      Quality: m.Medium || '',
      Why: m.Medium ? `${m.Medium} medium not found` : '',
      Best_available_video: m.Available_Alternatives || '',
      Best_available_URL: extractFirstUrl(m.Available_Alternatives),
      Channel: '',
      Published: '',
      Suggested_next_step: '',
      Search_Queries_Tried: m.Search_Queries || '',
    });
  }
  for (const m of raw.paper3_general_administration?.missing_topics || []) {
    gapMap.set(m.Lesson_ID, {
      Topic_ID: m.Lesson_ID,
      Unit: m.Chapter,
      Lesson_EN: m.Lesson,
      Lesson_NE: '',
      Status: m.Status || '',
      Quality: m.Medium || '',
      Why: m.Issue || '',
      Best_available_video: m.Best_Available || '',
      Best_available_URL: extractFirstUrl(m.Best_Available),
      Channel: '',
      Published: '',
      Suggested_next_step: m.Fallback_Advice || '',
      Search_Queries_Tried: m.Search_Attempts || '',
    });
  }
  for (const m of raw.paper3_other_groups?.missing_topics || []) {
    gapMap.set(m.Lesson_ID, {
      Topic_ID: m.Lesson_ID,
      Unit: m.Chapter,
      Lesson_EN: m.Lesson_EN,
      Lesson_NE: m.Lesson_NE,
      Status: m.Status || '',
      Quality: m.Medium_Missing || '',
      Why: m.Weak_Primary_If_Any || '',
      Best_available_video:
        m.Available_Alternatives_Other_Medium || m.Weak_Primary_If_Any || '',
      Best_available_URL: extractFirstUrl(
        m.Available_Alternatives_Other_Medium || m.Weak_Primary_If_Any
      ),
      Channel: '',
      Published: '',
      Suggested_next_step: '',
      Search_Queries_Tried: m.Search_Queries_Tried || '',
    });
  }

  const lessons: NormalizedLesson[] = [];
  let orderIndex = 0;
  for (const l of paper1Section?.lessons_with_videos || []) {
    lessons.push(normalizeLesson(l, gapMap, orderIndex++));
  }
  for (const l of raw.paper2?.lessons || []) {
    lessons.push(normalizePaper2Lesson(l, gapMap, orderIndex++));
  }
  for (const l of raw.paper3_general_administration?.lessons || []) {
    lessons.push(normalizePaper3GALesson(l, gapMap, orderIndex++));
  }
  for (const l of raw.paper3_other_groups?.lessons || []) {
    lessons.push(normalizePaper3OtherLesson(l, gapMap, orderIndex++));
  }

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

  // Normalize every paper's video_library rows (Paper 1: 522, Paper 2: 545,
  // Paper 3 GA: 495, Paper 3 other groups: 1,545) and build paper-wide
  // PYQ/Practice/Revision collections (P1-GK-ALL, P1-GMAT-ALL)
  const allVideos = [
    ...(paper1Section?.video_library || []),
    ...(raw.paper2?.video_library || []),
    ...(raw.paper3_general_administration?.video_library || []),
    ...(raw.paper3_other_groups?.video_library || []),
  ].map(normalizeVideo);

  // Build channel lookup for enriching video entries that lack a channel URL
  const channels: ChannelRecord[] =
    raw.channels_unified?.map((ch) => ({
      channel_name: ch.channel_name,
      channel_id: ch.channel_id,
      channel_url: ch.channel_url,
      channel_handle_url: null,
      video_ids: [],
      video_count:
        ch.total_unique_video_rows_sections ??
        Object.values(ch.videos_by_section || {}).reduce((s, n) => s + n, 0),
      videos_by_section: ch.videos_by_section,
      total_unique_video_rows_sections: ch.total_unique_video_rows_sections,
    })) ||
    raw.channels ||
    [];
  const sortedChannels = [...channels].sort(
    (a, b) => b.video_count - a.video_count
  );
  const channelUrlByName = new Map<string, string>();
  for (const ch of sortedChannels) {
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

  const p1LibRaw = paper1Section?.video_library || [];
  const p1UniqueVideos = new Set(
    p1LibRaw.map((v) => v.Video_ID || v.URL).filter(Boolean)
  ).size;
  const counts = {
    syllabus_rows: raw.counts?.syllabus_rows ?? syllabusTopics.length,
    paper1_lessons: paper1Section?.lessons_with_videos?.length ?? 0,
    paper1_video_library_rows: p1LibRaw.length,
    paper1_unique_videos: p1UniqueVideos,
    channels: sortedChannels.length,
    ...(raw.counts?.lessons ? { lessons: raw.counts.lessons } : {}),
    ...(raw.counts?.video_library_rows
      ? { video_library_rows: raw.counts.video_library_rows }
      : {}),
    ...(raw.counts?.unique_videos_overall !== undefined
      ? { unique_videos_overall: raw.counts.unique_videos_overall }
      : {}),
    ...(raw.counts?.unique_channels_overall !== undefined
      ? { unique_channels_overall: raw.counts.unique_channels_overall }
      : {}),
    ...(raw.counts?.video_rows_missing_channel_url !== undefined
      ? {
          video_rows_missing_channel_url:
            raw.counts.video_rows_missing_channel_url,
        }
      : {}),
  };

  return {
    raw,
    project: raw.project,
    generated: raw.generated,
    officialSources: raw.official_sources,
    examStructure: raw.exam_structure || [],
    pendingStages: raw.pending_stages || [],
    counts,
    papers,
    paper3Groups,
    syllabusTopics,
    syllabusById,
    lessons,
    lessonById,
    collections,
    collectionById,
    allVideos,
    channels: sortedChannels,
    playlists,
    coverageSummary: paper1Section?.coverage_summary || [],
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
    cachedPromise = import('../../nasu_complete_all_papers.json').then((mod) => {
      const rawData = (mod.default ?? mod) as unknown as RawNasuDatabase;
      return normalizeDatabase(rawData);
    });
  }
  return cachedPromise;
}
