import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast, { Toaster } from 'react-hot-toast';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ProtectedRoute, type AuthContextValue } from '../auth';
import { AuthContext } from '../auth/authContextDef';
import { getSeedPrincipals } from '../data';
import { ForbiddenError } from '../domain';
import { ProjectProvider } from '../projects';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import { GroupSessionsPage } from './GroupSessionsPage';

const superuser = getSeedPrincipals()[0]!;

function renderSessions(principalId: string, repository = createTestRepository()) {
  return renderWithProviders(
    <>
      <Toaster />
      <Routes>
        <Route
          path="/sessions"
          element={
            <ProtectedRoute anyProjectPermission="view_data" resourceName="Group Sessions">
              <GroupSessionsPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>,
    { principalId, route: '/sessions', repository },
  );
}

describe('GroupSessionsPage', () => {
  afterEach(() => {
    toast.remove();
  });

  it('lists seeded sessions with alias-only attendees and supports create, edit, and delete', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    // staff-06 is North Data Editor with edit_data on proj-north
    renderSessions('staff-06', repository);

    expect(
      await screen.findByRole('heading', { name: /lcp-north caregiver workshop 1$/i }),
    ).toBeInTheDocument();

    // All attendee text on screen uses Participant aliases
    const list = screen.getByRole('list', { name: /group sessions/i });
    expect(within(list).getAllByText(/participant \d+/i).length).toBeGreaterThan(0);

    // Create a session selecting alias-only attendees
    await user.click(screen.getByRole('button', { name: /new session/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/session title/i), 'Evening Peer Circle');
    await user.click(within(dialog).getByRole('button', { name: 'Balanced Meals' }));
    await user.click(within(dialog).getByLabelText(/participant 101/i));
    await user.click(within(dialog).getByLabelText(/participant 102/i));
    await user.click(within(dialog).getByRole('button', { name: /create session/i }));

    expect(await screen.findByText('Evening Peer Circle')).toBeInTheDocument();

    // Edit session
    await user.click(screen.getByRole('button', { name: /edit session evening peer circle/i }));
    const editDialog = screen.getByRole('dialog');
    const titleInput = within(editDialog).getByLabelText(/session title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Peer Circle');
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Updated Peer Circle')).toBeInTheDocument();

    // Delete session
    await user.click(screen.getByRole('button', { name: /delete session updated peer circle/i }));
    const alertDialog = screen.getByRole('alertdialog');
    await user.click(within(alertDialog).getByRole('button', { name: /delete session/i }));

    await waitFor(() => {
      expect(screen.queryByText('Updated Peer Circle')).not.toBeInTheDocument();
    });
  });

  it('hides mutation controls for Viewer and blocks Multi-Site Viewer without view_data', async () => {
    // staff-07 is Central Viewer (view_data on proj-central, no edit_data)
    const viewerView = renderSessions('staff-07');
    expect(
      await screen.findByRole('heading', { name: /lcp-central caregiver workshop 1$/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /new session/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit session/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete session/i })).not.toBeInTheDocument();
    viewerView.unmount();

    // staff-08 is Multi-Site Viewer (view + view_analytics only, no view_data)
    const multiViewer = getSeedPrincipals().find((p) => p.id === 'staff-08')!;
    const authValue: AuthContextValue = {
      principal: multiViewer,
      principals: [multiViewer],
      demoRolePrincipals: [multiViewer],
      selectPrincipal: () => {},
      signOut: () => {},
    };
    const repo = createTestRepository();

    const blocked = render(
      <MemoryRouter initialEntries={['/sessions']}>
        <AuthContext.Provider value={authValue}>
          <ProjectProvider repository={repo}>
            <ProtectedRoute anyProjectPermission="view_data" resourceName="Group Sessions">
              <GroupSessionsPage />
            </ProtectedRoute>
          </ProjectProvider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(
      within(blocked.container).getByRole('heading', { name: /no access/i }),
    ).toBeInTheDocument();
  });

  it('handles no-active-project, empty, error, and ForbiddenError toast states', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();

    // Pre-create an empty project with 0 sessions so ProjectSwitcher includes it
    await repository.createProject(superuser, {
      id: 'proj-empty-sess',
      name: 'Empty Sessions Pilot',
      code: 'LCP-EMPTY',
      description: 'No sessions yet',
      siteCodes: ['SITE-Z1'],
      startDate: '2026-04-01',
    });

    // Superuser sees no-active-project prompt before picking a project
    const superuserView = renderSessions('staff-01', repository);
    expect(await screen.findByText(/select a project to view group sessions/i)).toBeInTheDocument();

    // Switch to empty project
    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /empty sessions pilot/i }));
    expect(await screen.findByText(/no group sessions recorded yet/i)).toBeInTheDocument();
    superuserView.unmount();

    // ForbiddenError toast when repository rejects createGroupSession
    const forbiddenRepo = createTestRepository();
    forbiddenRepo.createGroupSession = () =>
      Promise.reject(new ForbiddenError('Denied by repository'));
    const forbiddenView = renderSessions('staff-06', forbiddenRepo);
    await screen.findByRole('button', { name: /new session/i });
    await user.click(screen.getByRole('button', { name: /new session/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/session title/i), 'Blocked Session');
    await user.click(within(dialog).getByRole('button', { name: 'Balanced Meals' }));
    await user.click(within(dialog).getByRole('button', { name: /create session/i }));
    expect(await screen.findByText(/permission denied/i)).toBeInTheDocument();
    forbiddenView.unmount();

    // Error state when repository fails to list sessions
    const errorRepo = createTestRepository();
    errorRepo.listGroupSessions = () => Promise.reject(new Error('sessions store offline'));
    renderSessions('staff-03', errorRepo);
    expect(await screen.findByRole('alert')).toHaveTextContent(/sessions store offline/i);
  });
});
