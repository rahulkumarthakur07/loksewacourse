import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LearningProvider, useLearning } from './context/LearningContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';

const CoursesPage = lazy(() =>
  import('./pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const LearnPage = lazy(() =>
  import('./pages/LearnPage').then((m) => ({ default: m.LearnPage }))
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);
const PlannerPage = lazy(() =>
  import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);

const PageFallback: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-4 px-4 py-8 sm:px-6">
    <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
    <div className="h-28 animate-pulse rounded-xl bg-slate-200/70" />
    <div className="h-20 animate-pulse rounded-xl bg-slate-200/60" />
  </div>
);

const AppRoutes: React.FC = () => {
  const { loading, error } = useLearning();

  if (loading) {
    return <PageFallback />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-lg font-semibold text-rose-700">
          Could not load course data
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
      </div>
    );
  }

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route
          path="/learn/syllabus/:syllabusId"
          element={<LearnPage mode="syllabus" />}
        />
        <Route path="/learn/:itemId" element={<LearnPage mode="lesson" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <LearningProvider>
        <Layout>
          <AppRoutes />
        </Layout>
      </LearningProvider>
    </BrowserRouter>
  );
}

export default App;
