import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider, ProtectedRoute } from './auth';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OverviewPage } from './pages/OverviewPage';
import { ParticipantDetailPage } from './pages/ParticipantDetailPage';
import { ParticipantsPage } from './pages/ParticipantsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectProvider } from './projects';
import { RolesPermissionsPage } from './pages/RolesPermissionsPage';

function PhasePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <section aria-labelledby="placeholder-heading" className="space-y-2">
      <h1 id="placeholder-heading" className="text-2xl font-semibold text-slate-900">
        {title}
      </h1>
      <p className="text-sm text-slate-600">
        {title} view will be implemented in {phase}.
      </p>
    </section>
  );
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
                <Route index element={<OverviewPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route
                  path="analytics"
                  element={
                    <ProtectedRoute anyProjectPermission="view_analytics" resourceName="Analytics">
                      <AnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="participants"
                  element={
                    <ProtectedRoute anyProjectPermission="view_data" resourceName="Participants">
                      <ParticipantsPage />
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
                      <ParticipantDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="surveys"
                  element={
                    <ProtectedRoute
                      globalPermission="manage_question_bank"
                      anyProjectPermission="manage_questions"
                      requireAny
                      resourceName="Surveys"
                    >
                      <PhasePlaceholder title="Surveys" phase="Phase 7" />
                    </ProtectedRoute>
                  }
                />
                <Route path="roles" element={<RolesPermissionsPage />} />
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
