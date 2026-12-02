export interface OfficialSources {
  exam_scheme_paper1_computer_test_pdf: string;
  paper2_paper3_all_groups_pdf: string;
  syllabus_status: string;
}

export interface ExamStructureRow {
  Item: string;
  'Official wording (Nepali)': string;
  'English / explanation': string;
  'Full marks': string;
  'Pass marks': string;
  'Exam mode': string;
  'Questions × marks': string;
  Duration: string;
  'Notes / source': string;
}

export interface RawSyllabusRow {
  ID: string;
  Paper: string;
  Group: string;
  Subject: string;
  Section: string;
  Chapter: string;
  Topic: string;
  Subtopic: string;
  Official_Syllabus_Reference: string;
  Marks_Weightage: string;
  Priority: string;
  Official_No: string;
  English_Translation: string;
  English_Source: string;
  Keyword_Atoms_Derived: string;
  Verification_Status: string;
}

export interface RawVideoMapping {
  Paper: string;
  Unit: string;
  Topic_ID: string;
  Lesson: string;
  Video_Title: string;
  URL: string;
  Video_ID: string;
  Channel: string;
  Teacher: string;
  Duration: string;
  Published: string;
  Playlist_URL: string;
  Playlist_Title: string;
  Language: string;
  Topic_Covered: string;
  Coverage: string;
  Free_Public: string;
  Verification_Status: string;
  Verification_Method: string;
  Priority: string;
  Outdated_Flag: string;
  Syllabus_Era: string;
  Views: string | number;
  Notes: string;
  Channel_ID?: string;
  Channel_URL?: string;
  Channel_Name_YouTube?: string;
}

export interface RawLessonWithVideos {
  Topic_ID: string;
  Paper: string;
  Unit: string;
  Parent_Topic_ID: string;
  Parent_Syllabus_Topic: string;
  Parent_English: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Status: string;
  Quality: string;
  Status_Reason: string;
  Primary_Title: string;
  Primary_URL: string;
  Primary_Channel: string;
  Primary_Teacher: string;
  Primary_Duration: string;
  Primary_Published: string;
  Primary_Verification: string;
  Primary_Outdated_Flag: string;
  Alt1: string;
  Alt2: string;
  Alt3: string;
  Practice_PYQ_Optional: string;
  Flags: string;
  Notes: string;
  Search_Queries_Tried: string;
  videos: RawVideoMapping[];
  Primary_Channel_URL: string;
}

export interface MissingTopicEntry {
  Topic_ID: string;
  Unit: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Status: string;
  Quality: string;
  Why: string;
  Best_available_video: string;
  Best_available_URL: string;
  Channel: string;
  Published: string;
  Suggested_next_step: string;
  Search_Queries_Tried: string;
}

export interface CoverageSummaryRow {
  Unit: string;
  Total_Lessons: number;
  Covered: number;
  Partial: number;
  Not_Found: number;
  Covered_pct: number;
  Covered_or_Partial_pct: number;
  Caption_confirmed_primaries: number;
  Weak_primaries: number;
}

export interface ChannelRecord {
  channel_name: string;
  channel_id: string;
  channel_url: string;
  channel_handle_url: string | null;
  video_ids: string[];
  video_count: number;
}

export interface DatabaseCounts {
  syllabus_rows: number;
  paper1_lessons: number;
  paper1_video_library_rows: number;
  paper1_unique_videos: number;
  channels: number;
}

export interface RawNasuDatabase {
  project: string;
  generated: string;
  official_sources: OfficialSources;
  exam_structure: ExamStructureRow[];
  syllabus: {
    flat: RawSyllabusRow[];
    hierarchy_paper_group_subject_section_chapter: Record<
      string,
      Record<string, Record<string, Record<string, Record<string, RawSyllabusRow[]>>>>
    >;
    per_sheet_views: Record<string, RawSyllabusRow[]>;
  };
  paper1_stage2: {
    lessons_with_videos: RawLessonWithVideos[];
    video_library: RawVideoMapping[];
    missing_topics: MissingTopicEntry[];
    practice_and_revision: RawVideoMapping[];
    coverage_summary: CoverageSummaryRow[];
  };
  channels: ChannelRecord[];
  reports: {
    stage1_verification_report_md: string;
    stage2_paper1_report_md: string;
  };
  pending_stages: string[];
  counts: DatabaseCounts;
}

/* ---------- Normalized Application Types ---------- */

export interface NormalizedVideo {
  key: string; // `${Topic_ID}::${Video_ID}::${Priority}`
  Topic_ID: string;
  Paper: string;
  Unit: string;
  Lesson: string;
  Video_Title: string;
  URL: string;
  Video_ID: string;
  youtubeId: string | null;
  Channel: string;
  Channel_ID?: string;
  Channel_URL?: string;
  Teacher: string;
  hasExplicitTeacher: boolean;
  Duration: string;
  durationSeconds: number;
  Published: string;
  Playlist_URL: string;
  Playlist_Title: string;
  Language: string;
  Coverage: string;
  Priority: string;
  Free_Public: string;
  Verification_Status: string;
  Verification_Method: string;
  isCaptionVerified: boolean;
  Outdated_Flag: string;
  Syllabus_Era: string;
  Views: number;
  Notes: string;
  isUnlisted: boolean;
  suggestedStartSeconds: number | null;
  suggestedStartLabel: string | null;
}

export interface NormalizedLesson {
  Topic_ID: string;
  Paper: string;
  Unit: string;
  Parent_Topic_ID: string;
  Parent_Syllabus_Topic: string;
  Parent_English: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Status: string;
  Quality: string;
  Status_Reason: string;
  Primary_Title: string;
  Primary_URL: string;
  Primary_Channel: string;
  Primary_Channel_URL: string;
  Primary_Teacher: string;
  Primary_Duration: string;
  Primary_Published: string;
  Primary_Verification: string;
  Primary_Outdated_Flag: string;
  Flags: string;
  Notes: string;
  Search_Queries_Tried: string;
  videos: NormalizedVideo[];
  primaryVideo: NormalizedVideo | null;
  gapInfo: MissingTopicEntry | null;
  orderIndex: number;
}

export interface NormalizedSyllabusTopic {
  ID: string;
  Paper: string;
  Group: string;
  Subject: string;
  Section: string;
  Chapter: string;
  Topic: string;
  Subtopic: string;
  Official_Syllabus_Reference: string;
  Marks_Weightage: string;
  Priority: string;
  Official_No: string;
  English_Translation: string;
  hasEnglishTranslation: boolean;
  English_Source: string;
  keywordAtoms: string[];
  Verification_Status: string;
  verificationNote: string | null;
  lessons: NormalizedLesson[];
  orderIndex: number;
}

export interface ChapterNode {
  name: string;
  topics: NormalizedSyllabusTopic[];
}

export interface SectionNode {
  name: string;
  chapters: ChapterNode[];
}

export interface SubjectNode {
  name: string;
  sections: SectionNode[];
}

export interface GroupNode {
  name: string;
  shortName: string;
  subjects: SubjectNode[];
}

export interface PaperNode {
  name: string;
  groups: GroupNode[];
  hasMappedVideos: boolean;
}

export interface StudyCollection {
  Topic_ID: string; // 'P1-GK-ALL' | 'P1-GMAT-ALL'
  title: string;
  subtitle: string;
  Unit: string;
  Paper: string;
  videos: NormalizedVideo[];
}

export interface PlaylistInfo {
  url: string;
  title: string;
  channelName: string;
  channelUrl?: string;
  videoCount: number;
  videos: NormalizedVideo[];
}

export interface StudyItemRef {
  kind: 'lesson' | 'syllabus' | 'collection';
  id: string;
  title: string;
  subtitle?: string;
  paper: string;
}

export interface BookmarkItem {
  id: string;
  kind: 'lesson' | 'syllabus' | 'collection';
  savedAt: string;
}

export interface RecentItem {
  id: string;
  kind: 'lesson' | 'syllabus' | 'collection';
  videoId?: string;
  viewedAt: string;
}

export interface StudyTask {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  priority: 'High' | 'Medium' | 'Low';
  dueDate: string;
  linkedItemId: string;
  linkedItemKind: 'lesson' | 'syllabus' | 'collection' | '';
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  targetServiceGroup: string; // '' means all groups, or exact Group string
  showOutdatedWarnings: boolean;
}

export interface NormalizedDatabase {
  raw: RawNasuDatabase;
  project: string;
  generated: string;
  officialSources: OfficialSources;
  examStructure: ExamStructureRow[];
  pendingStages: string[];
  counts: DatabaseCounts;
  papers: PaperNode[];
  paper3Groups: string[];
  syllabusTopics: NormalizedSyllabusTopic[];
  syllabusById: Map<string, NormalizedSyllabusTopic>;
  lessons: NormalizedLesson[];
  lessonById: Map<string, NormalizedLesson>;
  collections: StudyCollection[];
  collectionById: Map<string, StudyCollection>;
  allVideos: NormalizedVideo[];
  channels: ChannelRecord[];
  playlists: PlaylistInfo[];
  coverageSummary: CoverageSummaryRow[];
  unitOrder: string[];
  lessonsByUnit: Map<string, NormalizedLesson[]>;
  totalPrimaryDurationSeconds: number;
  verifiedVideoCount: number;
  captionVerifiedCount: number;
  totalStudyItemsForDefaultTrack: number;
}
