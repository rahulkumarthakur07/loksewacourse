import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  PlayCircle,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { formatTotalHours } from '../data/youtube';
import { getPaperProgress } from '../utils/progress';
import { ProgressBar } from '../components/ProgressBar';
import { Badge } from '../components/Badge';

export const LandingPage: React.FC = () => {
  const {
    db,
    state,
    completedLessonSet,
    completedTopicSet,
    overallProgress,
    resolveItemRef,
    getItemLink,
  } = useLearning();

  if (!db) return null;

  const syllabusTitleRow = db.examStructure.find((r) =>
    r.Item.toLowerCase().includes('syllabus')
  );
  const stageRows = db.examStructure.filter(
    (r) =>
      r['Full marks'] !== '' &&
      (r.Item.startsWith('Part ') || r.Item === 'Total marks')
  );
  const ruleRows = db.examStructure.filter(
    (r) =>
      r.Item !== 'Syllabus (official title)' &&
      !r.Item.startsWith('Part ') &&
      r.Item !== 'Total marks'
  );

  const coveredLessonsCount = db.lessons.filter((l) => l.Status === 'Covered').length;
  const partialLessonsCount = db.lessons.filter((l) => l.Status === 'Partial').length;

  const recentTop = state.recentlyViewed[0];
  const recentRef = recentTop ? resolveItemRef(recentTop.kind, recentTop.id) : null;

  const totalSummary = db.coverageSummary.find((c) => c.Unit === 'TOTAL');
  const unitRows = db.coverageSummary.filter((c) => c.Unit !== 'TOTAL');

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
      {/* Hero */}
      <section className="space-y-6 border-b border-slate-200 pb-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <Badge tone="blue">Public Service Commission (PSC) Official Syllabus</Badge>
            <span className="text-slate-400">•</span>
            <span>Approved 2081/03/20 BS · FY 2081/82–2083/84 Cycle</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {db.project}
          </h1>

          {syllabusTitleRow && (
            <div className="space-y-1.5 text-slate-700">
              <p className="text-base font-medium text-slate-800">
                {syllabusTitleRow['Official wording (Nepali)']}
              </p>
              <p className="text-sm leading-relaxed text-slate-600">
                {syllabusTitleRow['English / explanation']}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 rounded-md bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800"
          >
            <BookOpen className="h-4 w-4" />
            Explore Courses & Syllabus
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to="/planner"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
          >
            Study Planner & Progress
          </Link>

          {recentTop && recentRef && (
            <Link
              to={getItemLink(recentTop.kind, recentTop.id)}
              className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-900 transition-colors hover:bg-blue-100"
            >
              <PlayCircle className="h-4 w-4 text-blue-700" />
              <span className="max-w-[260px] truncate">
                Resume: {recentRef.title}
              </span>
            </Link>
          )}
        </div>

        {/* Live Data Stats Strip */}
        <div className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Official Syllabus</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.counts.syllabus_rows}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Topics across {db.papers.length} stages & {db.paper3Groups.length} groups
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Paper 1 Lessons</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.counts.paper1_lessons}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              {coveredLessonsCount} covered · {partialLessonsCount} partial
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Free YouTube Videos</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.counts.paper1_unique_videos}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              {db.counts.paper1_video_library_rows} mappings ·{' '}
              {formatTotalHours(db.totalPrimaryDurationSeconds)} primary runtime
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs font-medium text-slate-500">Educators & Sources</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {db.counts.channels}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Channels · {db.playlists.length} playlists · {db.verifiedVideoCount} verified
            </div>
          </div>
        </div>

        {/* Official Status Callout */}
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span>{db.officialSources.syllabus_status}</span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <a
              href={db.officialSources.exam_scheme_paper1_computer_test_pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              Paper 1 & CST PDF
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={db.officialSources.paper2_paper3_all_groups_pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
            >
              Paper 2 & 3 PDF
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </section>

      {/* Papers & Course Tracks */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Exam Stages & Curriculum Structure
            </h2>
            <p className="text-sm text-slate-600">
              Built directly from the verified PSC syllabus database. Select any stage to explore its hierarchy.
            </p>
          </div>
          {overallProgress.completed > 0 && (
            <div className="text-xs text-slate-600">
              Your overall track progress:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {overallProgress.completed}/{overallProgress.total} ({overallProgress.percentage}%)
              </span>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {db.papers.map((paper) => {
            const topicCount = paper.groups.reduce(
              (sum, g) =>
                sum +
                g.subjects.reduce(
                  (s2, sub) =>
                    s2 +
                    sub.sections.reduce(
                      (s3, sec) =>
                        s3 + sec.chapters.reduce((s4, ch) => s4 + ch.topics.length, 0),
                      0
                    ),
                  0
                ),
              0
            );
            const lessonCount = paper.groups.reduce(
              (sum, g) =>
                sum +
                g.subjects.reduce(
                  (s2, sub) =>
                    s2 +
                    sub.sections.reduce(
                      (s3, sec) =>
                        s3 +
                        sec.chapters.reduce(
                          (s4, ch) =>
                            s4 + ch.topics.reduce((s5, t) => s5 + t.lessons.length, 0),
                          0
                        ),
                      0
                    ),
                  0
                ),
              0
            );
            const progress = getPaperProgress(
              paper,
              completedLessonSet,
              completedTopicSet,
              state.preferences.targetServiceGroup || undefined
            );

            return (
              <div
                key={paper.name}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {paper.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {paper.groups.length === 1
                          ? paper.groups[0].name
                          : `${paper.groups.length} Service Groups`}
                      </p>
                    </div>
                    {paper.hasMappedVideos ? (
                      <Badge tone="green">
                        <PlayCircle className="h-3 w-3" />
                        {lessonCount} Video Lessons
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Official Syllabus</Badge>
                    )}
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-mono font-medium text-slate-800">
                      {topicCount}
                    </span>{' '}
                    official syllabus points
                    {paper.name === 'Paper 1' &&
                      ` · ${db.collections.reduce((a, c) => a + c.videos.length, 0)} paper-wide PYQ & orientation videos`}
                  </div>

                  {paper.groups.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {paper.groups.map((g) => (
                        <Link
                          key={g.name}
                          to={`/courses?paper=${encodeURIComponent(paper.name)}&group=${encodeURIComponent(g.name)}`}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                        >
                          {g.shortName}
                        </Link>
                      ))}
                    </div>
                  )}

                  {!paper.hasMappedVideos &&
                    db.pendingStages.some((s) =>
                      s.toLowerCase().includes(paper.name.toLowerCase())
                    ) && (
                      <p className="text-xs text-slate-500">
                        Video mapping status: pending in source dataset ({paper.name} syllabus is verified and trackable).
                      </p>
                    )}
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-3.5">
                  <ProgressBar
                    completed={progress.completed}
                    total={progress.total}
                    showLabel
                    size="xs"
                  />
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/courses?paper=${encodeURIComponent(paper.name)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      Open {paper.name} Syllabus
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {paper.name === 'Paper 1' && (
                      <Link
                        to="/learn/P1-GK-ALL"
                        className="text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        PYQs & Orientation →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Paper 1 Unit Coverage Table */}
      {unitRows.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Paper 1 Unit Video Coverage (GK & GMAT)
              </h2>
              <p className="text-sm text-slate-600">
                {totalSummary
                  ? `${totalSummary.Covered} of ${totalSummary.Total_Lessons} lessons fully covered (${totalSummary.Covered_pct}%), ${totalSummary.Partial} partial (${totalSummary.Covered_or_Partial_pct}% with at least one video).`
                  : 'Unit-by-unit breakdown of mapped free YouTube lectures.'}
              </p>
            </div>
            <Link
              to="/courses?paper=Paper%201"
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Browse all {db.lessons.length} lessons →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-4 py-2.5 font-semibold">Unit</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Lessons</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Covered</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Partial</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Caption Verified</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Weak Primaries</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unitRows.map((row) => (
                  <tr key={row.Unit} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      <Link
                        to={`/courses?paper=Paper%201&q=${encodeURIComponent(row.Unit.split(' ')[0])}`}
                        className="hover:text-blue-700 hover:underline"
                      >
                        {row.Unit}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.Total_Lessons}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                      {row.Covered}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-700">
                      {row.Partial}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {row.Caption_confirmed_primaries}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {row.Weak_primaries}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-medium tabular-nums text-slate-900">
                      {row.Covered_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Official Exam Structure */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Official PSC Examination Scheme
          </h2>
          <p className="text-sm text-slate-600">
            Exact marks, pass criteria, negative marking, and exam progression from PSC documentation.
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <th className="px-4 py-3 font-semibold">Stage / Paper</th>
                <th className="px-3 py-3 font-semibold">Mode</th>
                <th className="px-3 py-3 font-semibold">Full (Pass)</th>
                <th className="px-3 py-3 font-semibold">Questions × Marks</th>
                <th className="px-3 py-3 font-semibold">Duration</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stageRows.map((row) => (
                <tr key={row.Item} className="align-top hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{row.Item}</div>
                    {row['Official wording (Nepali)'] && (
                      <div className="mt-0.5 text-xs text-slate-600">
                        {row['Official wording (Nepali)']}
                      </div>
                    )}
                    <div className="mt-0.5 text-xs text-slate-500">
                      {row['English / explanation']}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">
                    {row['Exam mode'] || '—'}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs tabular-nums text-slate-900">
                    {row['Full marks']}
                    {row['Pass marks'] ? (
                      <span className="block text-slate-500">
                        Pass: {row['Pass marks']}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">
                    {row['Questions × marks'] || '—'}
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-700">
                    {row.Duration || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {row['Notes / source']}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Key Official Rules */}
        <div className="grid gap-3 md:grid-cols-2">
          {ruleRows.map((row) => (
            <div
              key={row.Item}
              className="rounded-lg border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                <span>{row.Item}</span>
                {row['Notes / source'] && (
                  <span className="font-mono text-[11px] font-normal text-slate-500">
                    {row['Notes / source']}
                  </span>
                )}
              </div>
              {row['Official wording (Nepali)'] && (
                <p className="mt-1.5 text-slate-700">
                  {row['Official wording (Nepali)']}
                </p>
              )}
              <p className="mt-1 leading-relaxed text-slate-600">
                {row['English / explanation']}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Study Order (from dataset report) */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recommended Paper 1 Study Sequence
            </h2>
            <p className="text-xs text-slate-600">
              Structured sequence from the dataset curation notes (~1h IQ + 2h GK daily).
            </p>
          </div>
          <Link
            to="/learn/P1-GK-ALL"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
          >
            <Clock className="h-3.5 w-3.5" />
            Watch Orientation & Roadmap Videos
          </Link>
        </div>

        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              step: '1. Week 0 Calibration',
              detail:
                'Watch orientation, roadmap & 3-paper analysis lectures to calibrate to the 2083/84 pattern.',
            },
            {
              step: '2. Daily IQ Block',
              detail:
                'GMAT-02 Numerical → GMAT-01 Verbal → GMAT-03 Non-verbal, using quick clips for weak subtopics.',
            },
            {
              step: '3. Static GK Order',
              detail:
                'World & Nepal Geography → History → Society → Economy → Ecology → Science & International Relations.',
            },
            {
              step: '4. Week ~4 PYQs',
              detail:
                'Begin unit-level model sets and NaSu 2081 / 2083 Paper 1 past-question solution classes.',
            },
            {
              step: '5. Final 60–90 Days',
              detail:
                'Cover GK-11 Current Affairs last, refresh monthly, and complete full timed mock sets.',
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-md border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
            >
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-blue-700" />
                {item.step}
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-600">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
