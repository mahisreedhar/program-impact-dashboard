import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getSeedPrincipals } from '../data';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import { OverviewPage } from './OverviewPage';

const superuser = getSeedPrincipals()[0]!;

function kpi(label: string) {
  const card = screen.getByText(label).closest('li')!;
  return within(card);
}

describe('OverviewPage', () => {
  it('renders KPIs, completion rate, chart summary, and alias-only recent visits', async () => {
    const repository = createTestRepository();
    const manager = getSeedPrincipals().find((p) => p.id === 'staff-03')!;
    const participants = await repository.listParticipants(manager, 'proj-north');
    const visits = await repository.listVisits(manager, 'proj-north');
    const baseline = new Set(
      visits.filter((v) => v.phase === 'baseline').map((v) => v.participantId),
    );

    renderWithProviders(<OverviewPage />, { principalId: 'staff-03', repository });

    expect(screen.getByRole('status')).toHaveTextContent(/loading overview/i);
    expect(await screen.findByRole('list', { name: /key metrics/i })).toBeInTheDocument();

    expect(screen.getByText(/Lakeside North Community Center/)).toBeInTheDocument();
    expect(kpi('Total participants').getByText(String(participants.length))).toBeInTheDocument();
    expect(kpi('Baseline completed').getByText(String(baseline.size))).toBeInTheDocument();
    expect(
      kpi('Baseline completed').getByText(
        `${Math.round((baseline.size / participants.length) * 100)}% completion rate`,
      ),
    ).toBeInTheDocument();
    expect(kpi('Endline completed')).toBeDefined();
    expect(kpi('Group sessions held')).toBeDefined();

    expect(
      screen.getByRole('img', {
        name: new RegExp(`Baseline: ${baseline.size} of ${participants.length}`),
      }),
    ).toBeInTheDocument();

    const table = screen.getByRole('table', { name: /most recent participant visits/i });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(within(row).getAllByRole('cell')[0]).toHaveTextContent(/^Participant \d+$/);
      expect(within(row).getAllByRole('cell')[1]).toHaveTextContent(/^(baseline|endline)$/i);
      expect(within(row).getAllByRole('cell')[3]).toHaveTextContent(/^SITE-/);
    }
  });

  it('prompts a superuser to select a project, then updates metrics when switching', async () => {
    const user = userEvent.setup();
    renderWithProviders(<OverviewPage />, { principalId: 'staff-01' });

    expect(await screen.findByText(/select a project/i, { selector: 'p' })).toBeInTheDocument();

    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside south/i }));
    expect(await screen.findByRole('list', { name: /key metrics/i })).toBeInTheDocument();
    expect(screen.getByText(/LCP-SOUTH/)).toBeInTheDocument();
    expect(kpi('Total participants').getByText('36')).toBeInTheDocument();

    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside central/i }));
    await waitFor(() => expect(screen.getByText(/LCP-CENTRAL/)).toBeInTheDocument());
    expect(kpi('Total participants').getByText('40')).toBeInTheDocument();
  });

  it('shows an empty state when the role has no accessible projects', async () => {
    const repository = createTestRepository();
    for (const id of ['proj-north', 'proj-central', 'proj-south']) {
      await repository.deleteProject(superuser, id);
    }
    renderWithProviders(<OverviewPage />, { principalId: 'staff-01', repository });
    expect(await screen.findByText(/no accessible projects/i)).toBeInTheDocument();
  });

  it('shows an empty state for a project without participants', async () => {
    const repository = createTestRepository();
    await repository.createProject(superuser, {
      id: 'proj-empty',
      name: 'Empty Project',
      code: 'LCP-EMPTY',
      description: 'No data',
      siteCodes: ['SITE-Z1'],
      startDate: '2026-03-01',
    });
    const user = userEvent.setup();
    renderWithProviders(<OverviewPage />, { principalId: 'staff-01', repository });
    await user.click(await screen.findByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /empty project/i }));
    expect(await screen.findByText(/no participants yet/i)).toBeInTheDocument();
  });

  it('shows an error state when projects fail to load', async () => {
    const repository = createTestRepository();
    repository.listProjects = () => Promise.reject(new Error('storage offline'));
    renderWithProviders(<OverviewPage />, { principalId: 'staff-01', repository });
    expect(await screen.findByRole('alert')).toHaveTextContent(/storage offline/i);
  });

  it('shows an error state when project data cannot be read', async () => {
    const repository = createTestRepository();
    repository.listVisits = () => Promise.reject(new Error('visits unavailable'));
    renderWithProviders(<OverviewPage />, { principalId: 'staff-03', repository });
    expect(await screen.findByRole('alert')).toHaveTextContent(/visits unavailable/i);
  });
});
