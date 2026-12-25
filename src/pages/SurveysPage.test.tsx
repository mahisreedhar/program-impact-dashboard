import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast, { Toaster } from 'react-hot-toast';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { getSeedPrincipals } from '../data';
import { ForbiddenError } from '../domain';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import { SurveysPage } from './SurveysPage';

const superuser = getSeedPrincipals()[0]!;

function renderSurveys(
  principalId: string,
  route = '/surveys',
  repository = createTestRepository(),
) {
  return renderWithProviders(
    <>
      <Toaster />
      <Routes>
        <Route path="/surveys/*" element={<SurveysPage />} />
      </Routes>
    </>,
    { principalId, route, repository },
  );
}

describe('SurveysPage', () => {
  afterEach(() => {
    toast.remove();
  });

  it('allows Global Admin to list, add, edit, and delete Question Bank items', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    renderSurveys('staff-02', '/surveys/question-bank', repository);

    expect(
      await screen.findByText(/how many meals did the participant have yesterday\?/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add question/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/question prompt/i),
      'Primary water treatment method',
    );
    await user.click(within(dialog).getByLabelText(/answer type/i));
    await user.click(within(dialog).getByRole('option', { name: 'Single select' }));
    await user.type(within(dialog).getByLabelText(/options/i), 'Boiled, Filtered, Untreated');
    await user.click(within(dialog).getByLabelText(/prefill endline answer from baseline/i));
    await user.click(within(dialog).getByRole('button', { name: /add question/i }));

    expect(await screen.findByText('Primary water treatment method')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /edit question primary water treatment method/i }),
    );
    const editDialog = screen.getByRole('dialog');
    const promptInput = within(editDialog).getByLabelText(/question prompt/i);
    await user.clear(promptInput);
    await user.type(promptInput, 'Household water treatment method');
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Household water treatment method')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /delete question household water treatment method/i }),
    );
    const alertDialog = screen.getByRole('alertdialog');
    await user.click(within(alertDialog).getByRole('button', { name: /delete question/i }));

    await waitFor(() => {
      expect(screen.queryByText('Household water treatment method')).not.toBeInTheDocument();
    });
  });

  it('gates Question Bank to manage_question_bank and defaults Project Manager to Survey Builder', async () => {
    renderSurveys('staff-03', '/surveys');
    expect(
      await screen.findByRole('heading', {
        name: /lakeside north community center — survey builder/i,
      }),
    ).toBeInTheDocument();

    const bankRender = renderSurveys('staff-03', '/surveys/question-bank');
    expect(
      await within(bankRender.container).findByRole('heading', { name: /no access/i }),
    ).toBeInTheDocument();
    expect(within(bankRender.container).getByText(/manage_question_bank/i)).toBeInTheDocument();
  });

  it('shows read-only Survey Builder for Global Admin without manage_questions', async () => {
    const user = userEvent.setup();
    renderSurveys('staff-02', '/surveys/builder');

    await user.click(await screen.findByLabelText(/switch project/i));
    await user.click(screen.getByRole('option', { name: /lakeside north/i }));

    expect(await screen.findByText(/read-only mode/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add project question/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /move .* up/i })).not.toBeInTheDocument();
  });

  it('reorders project questions within a section and persists order to Repository', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    renderSurveys('staff-03', '/surveys/builder', repository);

    await screen.findByRole('region', { name: /section project follow-up/i });

    // Move the second project question up in the Project Follow-up section
    await user.click(
      screen.getByRole('button', {
        name: /move "caregiver requested follow-up home support note" up/i,
      }),
    );

    expect(await screen.findByText(/question order updated/i)).toBeInTheDocument();

    const updated = await repository.listProjectSurveyQuestions(superuser, 'proj-north');
    const first = updated.find((q) => q.id === 'q-proj-north-1')!;
    const second = updated.find((q) => q.id === 'q-proj-north-2')!;
    expect(second.order).toBeLessThan(first.order);
  });

  it('allows Project Manager to add a conditional project question and toggle prefill', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    renderSurveys('staff-03', '/surveys/builder', repository);

    await screen.findByRole('button', { name: /add project question/i });
    await user.click(screen.getByRole('button', { name: /add project question/i }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/question prompt/i), 'Water filter follow-up');
    await user.click(
      within(dialog).getByLabelText(/show conditionally based on another question/i),
    );
    await user.click(within(dialog).getByLabelText(/parent question/i));
    await user.click(
      within(dialog).getByRole('option', {
        name: /household access to clean drinking water/i,
      }),
    );
    await user.click(within(dialog).getByLabelText(/show when parent answer/i));
    await user.click(within(dialog).getByRole('option', { name: 'Limited' }));
    await user.click(within(dialog).getByRole('button', { name: /add question/i }));

    expect(await screen.findByText(/project question added/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /toggle baseline prefill for "water filter follow-up"/i }),
    );
    expect(await screen.findByText(/project question updated/i)).toBeInTheDocument();

    const questions = await repository.listProjectSurveyQuestions(superuser, 'proj-north');
    const added = questions.find((q) => q.prompt === 'Water filter follow-up');
    expect(added?.visibilityRule).toEqual({
      dependsOnQuestionId: 'q-global-3',
      equalsValue: 'Limited',
    });
    expect(added?.prefillFromBaseline).toBe(true);
  });

  it('evaluates conditional visibility and baseline-to-endline prefill in the live preview panel', async () => {
    const user = userEvent.setup();
    renderSurveys('staff-03', '/surveys/builder');

    await screen.findByRole('heading', { name: /interactive rule preview/i });

    // Seeded conditional question q-proj-north-2 depends on q-global-2 === false
    expect(screen.getByText(/hidden conditional questions \(1\)/i)).toBeInTheDocument();

    const workshopSelect = screen.getByLabelText(
      /primary caregiver attended a community workshop in the past 30 days\?/i,
    );
    await user.click(workshopSelect);
    await user.click(screen.getByRole('option', { name: 'No' }));

    await waitFor(() => {
      expect(screen.queryByText(/hidden conditional questions/i)).not.toBeInTheDocument();
    });

    await user.click(workshopSelect);
    await user.click(screen.getByRole('option', { name: 'Yes' }));

    expect(await screen.findByText(/hidden conditional questions \(1\)/i)).toBeInTheDocument();

    // Switch to Baseline-to-Endline Prefill preview tab
    await user.click(screen.getByRole('tab', { name: /baseline-to-endline prefill/i }));

    // Enter a custom Endline response on q-proj-north-1 (prefill-enabled) before clicking prefill
    const windowEndline = screen.getByLabelText(/endline preview for preferred check-in window/i);
    await user.click(windowEndline);
    await user.click(screen.getByRole('option', { name: 'Afternoon' }));

    await user.click(screen.getByRole('button', { name: /apply baseline prefill/i }));

    expect(
      await screen.findByText(/1 field\(s\) prefilled, 1 existing endline value\(s\) preserved/i),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/endline preview for household access to clean drinking water/i),
    ).toHaveTextContent('Consistent');
    expect(windowEndline).toHaveTextContent('Afternoon');
  });

  it('shows toast feedback when repository throws ForbiddenError on question mutation', async () => {
    const user = userEvent.setup();
    const repository = createTestRepository();
    repository.createGlobalSurveyQuestion = () =>
      Promise.reject(new ForbiddenError('Denied by repository'));

    renderSurveys('staff-02', '/surveys/question-bank', repository);
    await screen.findByText(/reusable question bank/i);

    await user.click(screen.getByRole('button', { name: /add question/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/question prompt/i), 'Blocked question');
    await user.click(within(dialog).getByRole('button', { name: /add question/i }));

    expect(await screen.findByText(/permission denied/i)).toBeInTheDocument();
  });
});
