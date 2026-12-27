import { Suspense, lazy, type ReactNode } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider, ProtectedRoute } from './auth';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectProvider } from './projects';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })),
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const ParticipantsPage = lazy(() =>
  import('./pages/ParticipantsPage').then((m) => ({ default: m.ParticipantsPage })),
);
const ParticipantDetailPage = lazy(() =>
  import('./pages/ParticipantDetailPage').then((m) => ({ default: m.ParticipantDetailPage })),
);
const GroupSessionsPage = lazy(() =>
  import('./pages/GroupSessionsPage').then((m) => ({ default: m.GroupSessionsPage })),
);
const SurveysPage = lazy(() =>
  import('./pages/SurveysPage').then((m) => ({ default: m.SurveysPage })),
);
const RolesPermissionsPage = lazy(() =>
  import('./pages/RolesPermissionsPage').then((m) => ({ default: m.RolesPermissionsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
    >
      Loading page…
    </div>
  );
}

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>;
}

/**
 * Root application component wiring ErrorBoundary, AuthProvider, Router, and toast notifications.
 */
export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ProjectProvider>
          <BrowserRouter>
            <Toaster position="bottom-right" />
            <Routes>
              <Route element={<AppShell />}>
                <Route
                  index
                  element={
                    <LazyPage>
                      <ProjectsPage />
                    </LazyPage>
                  }
                />
                <Route
                  path="overview"
                  element={
                    <LazyPage>
                      <OverviewPage />
                    </LazyPage>
                  }
                />
                <Route
                  path="projects"
                  element={
                    <LazyPage>
                      <ProjectsPage />
                    </LazyPage>
                  }
                />
                <Route
                  path="analytics"
                  element={
                    <ProtectedRoute anyProjectPermission="view_analytics" resourceName="Analytics">
                      <LazyPage>
                        <AnalyticsPage />
                      </LazyPage>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="participants"
                  element={
                    <ProtectedRoute anyProjectPermission="view_data" resourceName="Participants">
                      <LazyPage>
                        <ParticipantsPage />
                      </LazyPage>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="participants/:participantId"
                  element={
                    <ProtectedRoute
                      anyProjectPermission="view_data"
                      resourceName="Participant Detail"
                    >
                      <LazyPage>
                        <ParticipantDetailPage />
                      </LazyPage>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="sessions"
                  element={
                    <ProtectedRoute anyProjectPermission="view_data" resourceName="Group Sessions">
                      <LazyPage>
                        <GroupSessionsPage />
                      </LazyPage>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="surveys/*"
                  element={
                    <ProtectedRoute
                      globalPermission="manage_question_bank"
                      anyProjectPermission="manage_questions"
                      requireAny
                      resourceName="Surveys"
                    >
                      <LazyPage>
                        <SurveysPage />
                      </LazyPage>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="roles"
                  element={
                    <LazyPage>
                      <RolesPermissionsPage />
                    </LazyPage>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ProjectProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
