import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from 'react-hot-toast';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute, type AuthContextValue } from '../auth';
import { AuthContext } from '../auth/authContextDef';
import { CHART_TOOLTIP_PROPS } from '../components/chartTooltipProps';
import { getSeedPrincipals } from '../data';
import type { Principal } from '../domain';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import * as csvExport from '../utils/csvExport';
import { ILLUSTRATIVE_DATA_DISCLAIMER } from '../utils/growthReferenceTables';
import { AnalyticsPage } from './AnalyticsPage';

const superuser = getSeedPrincipals()[0]!;

describe('AnalyticsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks access via ProtectedRoute when the principal lacks view_analytics permission', () => {
    const restrictedPrincipal: Principal = {
      id: 'staff-no-analytics',
      name: 'Restricted Viewer',
      email: 'restricted@lakeside.example',
      role: 'viewer',
      isSuperuser: false,
      globalPermissions: [],
      projectPermissions: {
        'proj-north': ['view'],
      },
    };
    const authValue: AuthContextValue = {
      principal: restrictedPrincipal,
      principals: [restrictedPrincipal],
      demoRolePrincipals: [restrictedPrincipal],
      selectPrincipal: () => {},
      signOut: () => {},
    };

    render(
      <MemoryRouter initialEntries={['/analytics']}>
        <AuthContext.Provider value={authValue}>
          <ProtectedRoute anyProjectPermission="view_analytics" resourceName="Analytics">
            <AnalyticsPage />
          </ProtectedRoute>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
    expect(screen.getByText(/view_analytics/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /growth & impact analytics/i }),
    ).not.toBeInTheDocument();
  });

  it('shows the illustrative disclaimer, KPI cards, chart, and alias-only drilldown table', async () => {
    const repository = createTestRepository();
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-03', repository });

    expect(screen.getByRole('status')).toHaveTextContent(/loading analytics/i);
    expect(screen.getByRole('note', { name: /reference data disclaimer/i })).toHaveTextContent(
      ILLUSTRATIVE_DATA_DISCLAIMER,
    );

    const kpiList = await screen.findByRole('list', { name: /analytics key metrics/i });
    const kpiButtons = within(kpiList).getAllByRole('button');
    expect(kpiButtons).toHaveLength(5);

    expect(screen.getByRole('button', { name: /total assessed/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /stunted/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /underweight/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /wasted/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /acute malnutrition \(muac\)/i }),
    ).toBeInTheDocument();

    expect(screen.getByRole('img', { name: /stunted: baseline/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /paired outcome shift/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /z-score distribution/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /demographic & site breakdown/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /status composition/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /session attendance vs\. outcomes/i }),
    ).toBeInTheDocument();

    const table = screen.getByRole('table', { name: /participant growth drilldown/i });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(44);
    for (const row of rows.slice(0, 5)) {
      const cells = within(row).getAllByRole('cell');
      expect(cells[0]).toHaveTextContent(/^Participant \d+$/);
      expect(cells[1]).toHaveTextContent(/^SITE-/);
    }
  });

  it('filters the drilldown table when clicking a KPI card and clears with Clear filter', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-03' });

    await screen.findByRole('list', { name: /analytics key metrics/i });

    const stuntedBtn = screen.getByRole('button', { name: /^stunted/i });
    expect(stuntedBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(stuntedBtn);
    expect(stuntedBtn).toHaveAttribute('aria-pressed', 'true');

    const table = screen.getByRole('table', { name: /participant growth drilldown/i });
    const filteredRows = within(table).getAllByRole('row').slice(1);
    expect(filteredRows.length).toBeGreaterThan(0);
    expect(filteredRows.length).toBeLessThan(44);
    for (const row of filteredRows) {
      expect(within(row).getByText('Stunted')).toBeInTheDocument();
    }

    const clearBtn = screen.getByRole('button', { name: /clear filter/i });
    await user.click(clearBtn);

    expect(stuntedBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: /clear filter/i })).not.toBeInTheDocument();
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(44);
  });

  it('triggers safe CSV export for the currently filtered cohort', async () => {
    const user = userEvent.setup();
    const downloadSpy = vi.spyOn(csvExport, 'downloadCsv').mockImplementation(() => {});

    renderWithProviders(
      <>
        <Toaster />
        <AnalyticsPage />
      </>,
      { principalId: 'staff-03' },
    );

    await screen.findByRole('list', { name: /analytics key metrics/i });

    await user.click(screen.getByRole('button', { name: /^stunted/i }));
    await user.click(screen.getByRole('button', { name: /download csv/i }));

    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const [filename, csvContent] = downloadSpy.mock.calls[0]!;
    expect(filename).toBe('lcp-north-analytics-stunted.csv');
    expect(csvContent).toContain('Participant Alias,Site Code,Sex,Age (Months)');
    expect(csvContent).toContain('Participant ');
  });

  it('allows Multi-Site Viewer (view_analytics without view_data) to view analytics', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-08' });

    expect(await screen.findByText(/select a project/i, { selector: 'p' })).toBeInTheDocument();
    await user.click(screen.getByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside north/i }));

    expect(await screen.findByRole('list', { name: /analytics key metrics/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /paired outcome shift/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /z-score distribution/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /demographic & site breakdown/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /status composition/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /session attendance vs\. outcomes/i }),
    ).toBeInTheDocument();
  });

  it('switches Z-score histogram metrics and demographic breakdown dimensions cleanly', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-03' });

    await screen.findByRole('list', { name: /analytics key metrics/i });

    const metricGroup = screen.getByRole('group', { name: /z-score metric/i });
    const hazBtn = within(metricGroup).getByRole('button', { name: 'HAZ' });
    const wazBtn = within(metricGroup).getByRole('button', { name: 'WAZ' });
    const whzBtn = within(metricGroup).getByRole('button', { name: 'WHZ' });

    expect(hazBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/latest haz \(n=44\)/i)).toBeInTheDocument();

    await user.click(wazBtn);
    expect(wazBtn).toHaveAttribute('aria-pressed', 'true');
    expect(hazBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/latest waz \(n=44\)/i)).toBeInTheDocument();

    await user.click(whzBtn);
    expect(whzBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/latest whz \(n=44\)/i)).toBeInTheDocument();

    const dimGroup = screen.getByRole('group', { name: /breakdown dimension/i });
    const siteBtn = within(dimGroup).getByRole('button', { name: 'By Site' });
    const ageBtn = within(dimGroup).getByRole('button', { name: 'By Age' });
    const sexBtn = within(dimGroup).getByRole('button', { name: 'By Sex' });

    expect(siteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: /site-a1/i })).toBeInTheDocument();

    await user.click(ageBtn);
    expect(ageBtn).toHaveAttribute('aria-pressed', 'true');
    expect(siteBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('img', { name: /0–11m/i })).toBeInTheDocument();

    await user.click(sexBtn);
    expect(sexBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: /female \(n=/i })).toBeInTheDocument();
  });

  it('shows empty and error states cleanly', async () => {
    const emptyRepo = createTestRepository();
    await emptyRepo.createProject(superuser, {
      id: 'proj-empty',
      name: 'Empty Project',
      code: 'LCP-EMPTY',
      description: 'No participants',
      siteCodes: ['SITE-Z1'],
      startDate: '2026-03-01',
    });

    const user = userEvent.setup();
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-01', repository: emptyRepo });
    await user.click(await screen.findByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /empty project/i }));
    expect(await screen.findByText(/no analytics data yet/i)).toBeInTheDocument();

    const errorRepo = createTestRepository();
    errorRepo.getProjectAnalyticsSnapshot = () =>
      Promise.reject(new Error('analytics snapshot forbidden'));
    renderWithProviders(<AnalyticsPage />, { principalId: 'staff-03', repository: errorRepo });
    expect(await screen.findByRole('alert')).toHaveTextContent(/analytics snapshot forbidden/i);
  });

  it('layers shared Recharts tooltip props above donut center overlay', () => {
    expect(CHART_TOOLTIP_PROPS.separator).toBe(': ');
    expect(CHART_TOOLTIP_PROPS.wrapperStyle).toMatchObject({ zIndex: 20 });
  });
});
