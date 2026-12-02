import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LearningProvider, useLearning } from './context/LearningContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { CoursesPage } from './pages/CoursesPage';
import { LearnPage } from './pages/LearnPage';
import { PlannerPage } from './pages/PlannerPage';

const AppRoutes: React.FC = () => {
  const { loading, error } = useLearning();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center space-y-2">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-700" />
          <p className="text-sm font-medium text-slate-700">
            Loading Loksewa syllabus & lecture database...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-lg font-semibold text-rose-700">
          Failed to load course database
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/learn/syllabus/:syllabusId" element={<LearnPage mode="syllabus" />} />
      <Route path="/learn/:itemId" element={<LearnPage mode="lesson" />} />
      <Route path="/planner" element={<PlannerPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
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
