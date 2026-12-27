import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'react-hot-toast';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute, type AuthContextValue } from '../auth';
import { AuthContext } from '../auth/authContextDef';
import { getSeedPrincipals } from '../data';
import { ForbiddenError } from '../domain';
import { clearStoredActiveProjectId } from '../projects';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import * as csvExport from '../utils/csvExport';
import { ParticipantsPage } from './ParticipantsPage';

const superuser = getSeedPrincipals()[0]!;

describe('ParticipantsPage', () => {
  beforeEach(() => {
    clearStoredActiveProjectId();
  });

  afterEach(() => {
    clearStoredActiveProjectId();
    vi.restoreAllMocks();
  });

  it('blocks Multi-Site Viewer (view_analytics only, no view_data) via ProtectedRoute', () => {
    const multiSiteViewer = getSeedPrincipals().find((p) => p.id === 'staff-08')!;
    const authValue: AuthContextValue = {
      principal: multiSiteViewer,
      principals: [multiSiteViewer],
      demoRolePrincipals: [multiSiteViewer],
      selectPrincipal: () => {},
      signOut: () => {},
    };

    render(
      <MemoryRouter initialEntries={['/participants']}>
        <AuthContext.Provider value={authValue}>
          <ProtectedRoute anyProjectPermission="view_data" resourceName="Participants">
            <ParticipantsPage />
          </ProtectedRoute>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
    expect(screen.getByText(/view_data/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /^participants$/i })).not.toBeInTheDocument();
  });

  it('renders Select a project prompt when no project is active and scopes to the chosen project', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ParticipantsPage />, { principalId: 'staff-01' });

    expect(await screen.findByText(/^select a project$/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /projects page/i })).toHaveAttribute(
      'href',
      '/projects',
    );
    expect(
      screen.queryByRole('table', { name: /participants directory/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/viewing participants across all accessible projects/i),
    ).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside north/i }));

    const table = await screen.findByRole('table', { name: /participants directory/i });
    // Lakeside North has 44 seeded participants (default page size 15 -> 3 pages)
    expect(screen.getByText(/showing 1–15 of 44/i)).toBeInTheDocument();
    expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(15);

    const firstRowCells = within(within(table).getAllByRole('row')[1]!).getAllByRole('cell');
    expect(firstRowCells[0]).toHaveTextContent('Participant 101');
    expect(firstRowCells[1]).toHaveTextContent('Caregiver 101');

    // Pagination Next -> Page 2
    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(screen.getByText(/showing 16–30 of 44/i)).toBeInTheDocument();
    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument();

    // Sort by Age (mo)
    await user.click(screen.getByRole('button', { name: /age \(mo\)/i }));
    expect(screen.getByText(/page 1 of 3/i)).toBeInTheDocument();
    const ageHeader = screen.getByRole('columnheader', { name: /age \(mo\)/i });
    expect(ageHeader).toHaveAttribute('aria-sort', 'ascending');
  });

  it('filters by search, sex, status, and phase without a Project dropdown, and exports filtered CSV', async () => {
    const user = userEvent.setup();
    const downloadSpy = vi.spyOn(csvExport, 'downloadCsv').mockImplementation(() => {});

    renderWithProviders(
      <>
        <Toaster />
        <ParticipantsPage />
      </>,
      { principalId: 'staff-01' },
    );

    await screen.findByText(/^select a project$/i);
    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside north/i }));

    await screen.findByRole('table', { name: /participants directory/i });
    expect(screen.queryByLabelText(/^project$/i)).not.toBeInTheDocument();
    expect(screen.getByText(/showing 1–15 of 44/i)).toBeInTheDocument();

    await user.click(screen.getByLabelText(/^sex$/i));
    await user.click(screen.getByRole('option', { name: /^female$/i }));

    await user.click(screen.getByLabelText(/^phase$/i));
    await user.click(screen.getByRole('option', { name: /both \(baseline & endline\)/i }));

    await user.type(screen.getByLabelText(/search alias or site/i), 'SITE-A1');

    const exportBtn = screen.getByRole('button', { name: /export csv/i });
    expect(exportBtn).toBeEnabled();
    await user.click(exportBtn);

    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const [filename, csvContent] = downloadSpy.mock.calls[0]!;
    expect(filename).toBe('lcp-north-participants.csv');
    expect(csvContent).toContain('Participant Alias,Caregiver Alias,Project,Site Code');
    expect(csvContent).toContain('SITE-A1');
    expect(csvContent).toContain('female');

    // Search with no matches renders empty-filter state
    await user.type(screen.getByLabelText(/search alias or site/i), '-NO-MATCH');
    expect(screen.getByText(/no participants match the current filters/i)).toBeInTheDocument();

    // Clear filters restores project count
    await user.click(screen.getAllByRole('button', { name: /clear filters/i })[0]!);
    expect(screen.getByText(/showing 1–15 of 44/i)).toBeInTheDocument();

    // Multi-select Status: Severe + Moderate
    const statusTrigger = screen.getByLabelText(/^status$/i);
    await user.click(statusTrigger);
    await user.click(screen.getByRole('checkbox', { name: 'Severe' }));
    await user.click(screen.getByRole('checkbox', { name: 'Moderate' }));
    expect(statusTrigger).toHaveTextContent('2 statuses');

    // Escape closes the Status popover
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const table = screen.getByRole('table', { name: /participants directory/i });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const cells = within(row).getAllByRole('cell');
      const statusText = cells[7]?.textContent ?? '';
      expect(['Severe', 'Moderate']).toContain(statusText);
    }

    // Export CSV reflects multi-status filter
    await user.click(screen.getByRole('button', { name: /export csv/i }));
    expect(downloadSpy).toHaveBeenCalledTimes(2);
    const [, multiStatusCsv] = downloadSpy.mock.calls[1]!;
    expect(multiStatusCsv).toMatch(/,(Severe|Moderate)\r?\n/);

    // Clicking outside closes the Status popover and Clear filters resets checkboxes
    await user.click(statusTrigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('heading', { name: /^participants$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(statusTrigger).toHaveTextContent('All statuses');
    expect(screen.getByText(/showing 1–15 of 44/i)).toBeInTheDocument();
  });

  it('navigates to /participants/:participantId when clicking a participant row', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();

    renderWithProviders(
      <Routes>
        <Route path="/participants" element={<ParticipantsPage />} />
        <Route path="/participants/:participantId" element={<div>Detail View</div>} />
      </Routes>,
      { principalId: 'staff-03', repository, route: '/participants' },
    );

    const table = await screen.findByRole('table', { name: /participants directory/i });
    const row = within(table).getAllByRole('row')[1]!;
    await user.click(row);

    expect(await screen.findByText('Detail View')).toBeInTheDocument();
  });

  it('renders empty and error states cleanly', async () => {
    const emptyRepo = createTestRepository();
    for (const p of await emptyRepo.listParticipants(superuser, 'proj-north')) {
      await emptyRepo.deleteParticipant(superuser, 'proj-north', p.id);
    }

    renderWithProviders(<ParticipantsPage />, { principalId: 'staff-03', repository: emptyRepo });
    expect(await screen.findByText(/no participants enrolled yet/i)).toBeInTheDocument();

    const errorRepo = createTestRepository();
    errorRepo.listParticipants = () => Promise.reject(new ForbiddenError('participants forbidden'));
    renderWithProviders(<ParticipantsPage />, { principalId: 'staff-03', repository: errorRepo });
    expect(await screen.findByRole('alert')).toHaveTextContent(/participants forbidden/i);
  });
});
