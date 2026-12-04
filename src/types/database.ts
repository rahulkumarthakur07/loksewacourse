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
  Unit?: string;
  Chapter?: string;
  Group?: string;
  Topic_ID: string;
  Lesson_ID?: string;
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
  Language?: string;
  Medium?: string;
  Medium_Basis?: string;
  Topic_Covered: string;
  Coverage: string;
  Free_Public: string;
  Verification_Status: string;
  Verification_Method: string;
  Priority: string;
  Role?: string;
  Slot?: string;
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
  channel_handle_url?: string | null;
  video_ids?: string[];
  video_count: number;
  // All-papers unified shape (`nasu_complete_all_papers.json`)
  videos_by_section?: Record<string, number>;
  total_unique_video_rows_sections?: number;
}

export interface RawUnifiedChannel {
  channel_name: string;
  channel_id: string;
  channel_url: string;
  videos_by_section?: Record<string, number>;
  total_unique_video_rows_sections?: number;
}

export interface DatabaseCounts {
  syllabus_rows: number;
  paper1_lessons: number;
  paper1_video_library_rows: number;
  paper1_unique_videos: number;
  channels: number;
  // All-papers shape (new file) — optional for backward compatibility
  lessons?: {
    paper1: number;
    paper2: number;
    paper3_general_administration: number;
    paper3_other_groups: number;
  };
  video_library_rows?: {
    paper1: number;
    paper2: number;
    paper3_general_administration: number;
    paper3_other_groups: number;
  };
  unique_videos_overall?: number;
  unique_channels_overall?: number;
  video_rows_missing_channel_url?: number;
}

export interface Paper1Section {
  lessons_with_videos: RawLessonWithVideos[];
  video_library: RawVideoMapping[];
  missing_topics: MissingTopicEntry[];
  practice_and_revision: RawVideoMapping[];
  coverage_summary: CoverageSummaryRow[];
}

export interface RawPaper2Lesson {
  Lesson_ID: string;
  Paper: string;
  Chapter: string;
  Topic_ID: string;
  Syllabus_Topic?: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Nepali_Status?: string;
  English_Status?: string;
  English_Strength?: string;
  Medium_Availability?: string;
  Primary_Nepali?: string;
  Primary_Nepali_Verification?: string;
  Primary_Nepali_Outdated?: string;
  Primary_English?: string;
  Alt1?: string;
  Alt2?: string;
  Alt3?: string;
  Practice?: string;
  Flags?: string;
  Queries_Tried_Nepali?: string;
  Queries_Tried_English?: string;
  Videos?: RawVideoMapping[];
  videos?: RawVideoMapping[];
}

export interface RawPaper2Missing {
  Paper?: string;
  Chapter: string;
  Lesson_ID: string;
  Lesson: string;
  Medium?: string;
  Status?: string;
  Search_Queries?: string;
  Available_Alternatives?: string;
}

export interface RawPaper2Section {
  meta?: Record<string, unknown>;
  lessons: RawPaper2Lesson[];
  video_library: RawVideoMapping[];
  missing_topics?: RawPaper2Missing[];
  practice_revision?: RawVideoMapping[];
  coverage_summary?: CoverageSummaryRow[];
  channels?: unknown[];
}

export interface RawPaper3GALesson {
  Lesson_ID: string;
  Parent_Topic_ID: string;
  Chapter: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Syllabus?: {
    Official_No?: string;
    Nepali?: string;
    English?: string;
  };
  Medium_Availability?: string;
  Status_Nepali?: string;
  Status_English?: string;
  Primary_Nepali?: RawVideoMapping | null;
  Primary_English?: RawVideoMapping | null;
  Alternatives?: RawVideoMapping[];
  Practice_PYQ?: RawVideoMapping[];
  Queries_Tried?: string;
  videos?: RawVideoMapping[];
}

export interface RawPaper3GAMissing {
  Lesson_ID: string;
  Chapter: string;
  Lesson: string;
  Medium?: string;
  Status?: string;
  Issue?: string;
  Best_Available?: string;
  Search_Attempts?: string;
  Fallback_Advice?: string;
}

export interface RawPaper3GASection {
  meta?: Record<string, unknown>;
  lessons: RawPaper3GALesson[];
  video_library: RawVideoMapping[];
  topic_map?: unknown;
  missing_topics?: RawPaper3GAMissing[];
  practice_and_revision?: RawVideoMapping[];
  coverage_summary?: CoverageSummaryRow[];
  topic_coverage?: unknown;
  channels?: unknown[];
}

export interface RawPaper3OtherLesson {
  Lesson_ID: string;
  Paper?: string;
  Group?: string;
  Chapter: string;
  Parent_Topic_ID: string;
  Parent_Syllabus_Topic_NE?: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Medium_Availability?: string;
  Status_Nepali?: string;
  Status_English?: string;
  Primary_Nepali_Title?: string;
  Primary_Nepali_URL?: string;
  Primary_Nepali_Channel?: string;
  Primary_Nepali_Duration?: string;
  Primary_Nepali_Published?: string;
  Primary_English_Title?: string;
  Primary_English_URL?: string;
  Primary_English_Channel?: string;
  Primary_English_Duration?: string;
  Primary_English_Published?: string;
  Alt1?: string;
  Alt2?: string;
  Alt3?: string;
  Practice_PYQ_Optional?: string;
  Outdated_Flags?: string;
  Search_Queries_Tried_Nepali?: string;
  Search_Queries_Tried_English?: string;
  videos?: RawVideoMapping[];
}

export interface RawPaper3OtherMissing {
  Group?: string;
  Chapter: string;
  Lesson_ID: string;
  Lesson_EN: string;
  Lesson_NE: string;
  Medium_Missing?: string;
  Status?: string;
  Weak_Primary_If_Any?: string;
  Available_Alternatives_Other_Medium?: string;
  Search_Queries_Tried?: string;
}

export interface RawPaper3OtherSection {
  meta?: Record<string, unknown>;
  lessons: RawPaper3OtherLesson[];
  video_library: RawVideoMapping[];
  missing_topics?: RawPaper3OtherMissing[];
  practice_pyq?: RawVideoMapping[];
  coverage_summary?: CoverageSummaryRow[];
  channels?: unknown[];
}

export interface RawNasuDatabase {
  project: string;
  generated: string;
  notes?: Record<string, unknown>;
  official_sources: OfficialSources;
  exam_structure: ExamStructureRow[];
  syllabus: {
    flat: RawSyllabusRow[];
    hierarchy_paper_group_subject_section_chapter?: Record<
      string,
      Record<string, Record<string, Record<string, Record<string, RawSyllabusRow[]>>>>
    >;
    per_sheet_views?: Record<string, RawSyllabusRow[]>;
  };
  // Current file (`nasu_complete_all_papers.json`)
  paper1?: Paper1Section;
  paper2?: RawPaper2Section;
  paper3_general_administration?: RawPaper3GASection;
  paper3_other_groups?: RawPaper3OtherSection;
  channels_unified?: RawUnifiedChannel[];
  // Legacy file (`nasu_complete_database.json`) — kept for backward compatibility
  paper1_stage2?: Paper1Section;
  channels?: ChannelRecord[];
  reports?: {
    stage1_verification_report_md?: string;
    stage2_paper1_report_md?: string;
    stage2_paper2_report_md?: string;
    stage2_paper3_ga_report_md?: string;
    stage2_paper3_other_report_md?: string;
  };
  pending_stages?: string[];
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
