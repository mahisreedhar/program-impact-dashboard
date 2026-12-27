import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast, { Toaster } from 'react-hot-toast';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ProtectedRoute, type AuthContextValue } from '../auth';
import { AuthContext } from '../auth/authContextDef';
import { getSeedPrincipals } from '../data';
import { ForbiddenError } from '../domain';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import { ILLUSTRATIVE_DATA_DISCLAIMER } from '../utils/growthReferenceTables';
import { ParticipantDetailPage } from './ParticipantDetailPage';

const superuser = getSeedPrincipals()[0]!;

function renderDetailRoute(
  principalId: string,
  participantId: string,
  repository = createTestRepository(),
) {
  return renderWithProviders(
    <>
      <Toaster />
      <Routes>
        <Route
          path="/participants/:participantId"
          element={
            <ProtectedRoute anyProjectPermission="view_data" resourceName="Participant Detail">
              <ParticipantDetailPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>,
    {
      principalId,
      repository,
      route: `/participants/${participantId}`,
    },
  );
}

describe('ParticipantDetailPage', () => {
  afterEach(() => {
    cleanup();
    toast.remove();
  });

  it('blocks Multi-Site Viewer (no view_data) via ProtectedRoute', () => {
    const multiSiteViewer = getSeedPrincipals().find((p) => p.id === 'staff-08')!;
    const authValue: AuthContextValue = {
      principal: multiSiteViewer,
      principals: [multiSiteViewer],
      demoRolePrincipals: [multiSiteViewer],
      selectPrincipal: () => {},
      signOut: () => {},
    };

    render(
      <MemoryRouter initialEntries={['/participants/part-101']}>
        <AuthContext.Provider value={authValue}>
          <ProtectedRoute anyProjectPermission="view_data" resourceName="Participant Detail">
            <ParticipantDetailPage />
          </ProtectedRoute>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
  });

  it('renders alias-only header, side-by-side baseline vs endline (with Pending endline), and illustrative note', async () => {
    const repository = createTestRepository();
    const created = await repository.createParticipant(superuser, 'proj-north', {
      id: 'part-pending-endline',
      alias: 'Participant 901',
      caregiverAlias: 'Caregiver 901',
      sex: 'female',
      ageMonths: 24,
      birthCohort: '2024-01',
      siteCode: 'SITE-A1',
      enrolledAt: '2026-01-10',
    });
    const visit = await repository.createVisit(superuser, 'proj-north', {
      participantId: created.id,
      phase: 'baseline',
      date: '2026-01-15',
    });
    await repository.createMeasurement(superuser, 'proj-north', {
      visitId: visit.id,
      participantId: created.id,
      weightKg: 9.16,
      heightCm: 72.8,
      muacCm: 14.2,
    });

    renderDetailRoute('staff-03', created.id, repository);

    expect(await screen.findByRole('heading', { name: 'Participant 901' })).toBeInTheDocument();
    expect(screen.getByText('Caregiver 901')).toBeInTheDocument();
    expect(screen.getByText('Lakeside North Community Center')).toBeInTheDocument();
    expect(screen.getByText('SITE-A1')).toBeInTheDocument();
    expect(screen.getByText('24 months')).toBeInTheDocument();

    expect(
      screen.getByRole('note', { name: /z-score illustrative reference note/i }),
    ).toHaveTextContent(ILLUSTRATIVE_DATA_DISCLAIMER);

    const baselineArticle = screen.getByRole('article', {
      name: /baseline phase measurements and z-scores/i,
    });
    expect(within(baselineArticle).getByText('2026-01-15')).toBeInTheDocument();
    expect(within(baselineArticle).getByText('9.16 kg')).toBeInTheDocument();
    expect(within(baselineArticle).getByText('72.8 cm')).toBeInTheDocument();
    expect(within(baselineArticle).getByText('14.2 cm')).toBeInTheDocument();

    const endlineArticle = screen.getByRole('article', {
      name: /endline phase measurements and z-scores/i,
    });
    expect(within(endlineArticle).getAllByText('Pending').length).toBeGreaterThanOrEqual(2);
    expect(within(endlineArticle).getByText(/endline visit is/i)).toBeInTheDocument();
  });

  it('shows edit controls for Data Editor, Project Manager, and Superuser, and saves via Repository', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    // part-101 belongs to proj-north; staff-06 is North Data Editor
    renderDetailRoute('staff-06', 'part-101', repository);

    expect(await screen.findByRole('heading', { name: 'Participant 101' })).toBeInTheDocument();

    const editBtn = screen.getByRole('button', {
      name: /edit baseline response for how many meals did the participant have yesterday\?/i,
    });
    await user.click(editBtn);

    const numberInput = screen.getByRole('spinbutton', {
      name: /response for how many meals did the participant have yesterday\?/i,
    });
    await user.clear(numberInput);
    await user.type(numberInput, '4');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(await screen.findByText(/survey response saved/i)).toBeInTheDocument();

    const persisted = await repository.listSurveyAnswers(superuser, 'proj-north', {
      participantId: 'part-101',
      questionId: 'q-global-1',
    });
    const baselineVisit = (
      await repository.listVisits(superuser, 'proj-north', {
        participantId: 'part-101',
        phase: 'baseline',
      })
    )[0]!;
    const updated = persisted.find((a) => a.visitId === baselineVisit.id);
    expect(updated?.value).toBe(4);
  });

  it('supports editing single_choice and boolean survey questions inline', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    renderDetailRoute('staff-06', 'part-101', repository);

    await screen.findByRole('heading', { name: 'Participant 101' });

    // Edit single_choice question
    await user.click(
      screen.getByRole('button', {
        name: /edit baseline response for household access to clean drinking water/i,
      }),
    );
    const selectInput = screen.getByRole('combobox', {
      name: /response for household access to clean drinking water/i,
    });
    await user.selectOptions(selectInput, 'Consistent');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText(/survey response saved/i)).toBeInTheDocument();

    // Edit boolean question
    await user.click(
      screen.getByRole('button', {
        name: /edit baseline response for primary caregiver attended a community workshop in the past 30 days\?/i,
      }),
    );
    const boolInput = screen.getByRole('combobox', {
      name: /response for primary caregiver attended a community workshop in the past 30 days\?/i,
    });
    await user.selectOptions(boolInput, 'false');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await waitFor(() => {
      expect(
        screen.queryByRole('combobox', {
          name: /response for primary caregiver attended a community workshop in the past 30 days\?/i,
        }),
      ).not.toBeInTheDocument();
    });

    const baselineVisit = (
      await repository.listVisits(superuser, 'proj-north', {
        participantId: 'part-101',
        phase: 'baseline',
      })
    )[0]!;
    const answers = await repository.listSurveyAnswers(superuser, 'proj-north', {
      visitId: baselineVisit.id,
    });
    expect(answers.find((a) => a.questionId === 'q-global-3')?.value).toBe('Consistent');
    expect(answers.find((a) => a.questionId === 'q-global-2')?.value).toBe(false);
  });

  it('hides edit controls for Viewer while showing them for Project Manager and Superuser', async () => {
    // Central Viewer (staff-07) on proj-central participant part-145 -> read-only, no Edit buttons
    renderDetailRoute('staff-07', 'part-145');
    expect(await screen.findByRole('heading', { name: 'Participant 145' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit/i })).not.toBeInTheDocument();

    // Project Manager (staff-03) on proj-north participant part-101 -> Edit buttons present
    const pmRender = renderDetailRoute('staff-03', 'part-101');
    expect(
      await within(pmRender.container).findByRole('heading', { name: 'Participant 101' }),
    ).toBeInTheDocument();
    expect(
      within(pmRender.container).getAllByRole('button', { name: /^edit/i }).length,
    ).toBeGreaterThan(0);

    // Superuser (staff-01) on proj-central participant part-145 -> Edit buttons present
    const suRender = renderDetailRoute('staff-01', 'part-145');
    expect(
      await within(suRender.container).findByRole('heading', { name: 'Participant 145' }),
    ).toBeInTheDocument();
    expect(
      within(suRender.container).getAllByRole('button', { name: /^edit/i }).length,
    ).toBeGreaterThan(0);
  });

  it('renders NotFound state for unknown or cross-project participant IDs', async () => {
    renderDetailRoute('staff-01', 'part-does-not-exist');
    expect(
      await screen.findByRole('heading', { name: /participant not found/i }),
    ).toBeInTheDocument();

    const crossProject = renderDetailRoute('staff-06', 'part-145');
    expect(
      await within(crossProject.container).findByRole('heading', {
        name: /participant not found/i,
      }),
    ).toBeInTheDocument();
  });

  it('renders Access Denied state when repository throws ForbiddenError on load', async () => {
    const forbiddenLoadRepo = createTestRepository();
    forbiddenLoadRepo.getParticipant = () =>
      Promise.reject(new ForbiddenError('Denied at repository'));
    renderDetailRoute('staff-03', 'part-101', forbiddenLoadRepo);
    expect(await screen.findByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });

  it('shows toast feedback when repository throws ForbiddenError on survey save', async () => {
    const user = userEvent.setup();
    const forbiddenSaveRepo = createTestRepository();
    forbiddenSaveRepo.saveSurveyAnswer = () =>
      Promise.reject(new ForbiddenError('Cannot edit survey responses'));
    renderDetailRoute('staff-06', 'part-101', forbiddenSaveRepo);

    await screen.findByRole('heading', { name: 'Participant 101' });
    const editBtn = screen.getByRole('button', {
      name: /edit baseline response for how many meals did the participant have yesterday\?/i,
    });
    await user.click(editBtn);
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText(/cannot edit survey responses/i)).toBeInTheDocument();
  });
});
