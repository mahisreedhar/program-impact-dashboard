import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PermissionGuard, usePermissions } from '../auth';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { SurveyQuestion } from '../domain';
import { useProjects } from '../projects';
import { QuestionFormDialog } from './QuestionFormDialog';
import { DEFAULT_SURVEY_SECTION, groupQuestionsBySection } from './surveyRules';
import { QUESTION_TYPE_LABELS, formatVisibilityRuleSummary } from './surveyUtils';
import { SurveyPreviewPanel } from './SurveyPreviewPanel';
import { useProjectSurveyBuilder } from './useProjectSurveyBuilder';

type BuilderDialogState =
  | { kind: 'create' }
  | { kind: 'edit'; question: SurveyQuestion }
  | { kind: 'delete'; question: SurveyQuestion }
  | null;

/**
 * Project-scoped survey builder with section grouping, reordering, prefill/visibility rules,
 * and interactive preview.
 */
export function SurveyBuilderTab() {
  const { projects, activeProject, loading: projectsLoading, error: projectsError } = useProjects();
  const { hasProjectPermission } = usePermissions();
  const {
    questions,
    loading,
    error,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    reorderQuestion,
  } = useProjectSurveyBuilder();
  const [dialog, setDialog] = useState<BuilderDialogState>(null);

  const canManage = activeProject
    ? hasProjectPermission(activeProject.id, 'manage_questions')
    : false;

  const sections = useMemo(() => groupQuestionsBySection(questions), [questions]);
  const existingSections = useMemo(
    () =>
      Array.from(
        new Set([
          DEFAULT_SURVEY_SECTION,
          ...questions.map((q) => q.section?.trim() || DEFAULT_SURVEY_SECTION),
        ]),
      ),
    [questions],
  );

  if (projectsLoading || loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading project survey…
      </div>
    );
  }

  if (projectsError || error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        Unable to load project survey: {projectsError ?? error}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">No accessible projects</p>
        <p className="mt-1 text-sm text-stone-600">Your current role cannot view any projects.</p>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">Select a project to configure its survey</p>
        <p className="mt-1 text-sm text-stone-600">
          Choose a project on the{' '}
          <Link to="/projects" className="font-medium text-emerald-800 underline">
            Projects page
          </Link>{' '}
          or use the switcher above.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            {activeProject.name} — Survey Builder
          </h2>
          <p className="text-sm text-stone-600">
            Organize sections, reorder project questions, and configure conditional visibility and
            baseline-to-endline prefill rules.
          </p>
        </div>

        <PermissionGuard projectId={activeProject.id} projectPermission="manage_questions">
          <button
            type="button"
            onClick={() => setDialog({ kind: 'create' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Project Question
          </button>
        </PermissionGuard>
      </div>

      {!canManage && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Read-only mode: you need <code className="font-mono">manage_questions</code> on{' '}
          {activeProject.name} to modify project questions, ordering, or rules.
        </div>
      )}

      {sections.length === 0 ? (
        <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
          <p className="font-medium text-stone-900">No survey questions configured</p>
          <p className="mt-1 text-sm text-stone-600">
            Add a project question to start building this survey.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((group) => {
            const movableInSection = group.questions.filter(
              (q) => q.projectId === activeProject.id,
            );

            return (
              <section
                key={group.section}
                aria-label={`Section ${group.section}`}
                className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-700">
                  {group.section} ({group.questions.length})
                </h3>

                <ul className="divide-y divide-stone-100">
                  {group.questions.map((q) => {
                    const isProjectQuestion = q.projectId === activeProject.id;
                    const movableIdx = movableInSection.findIndex((m) => m.id === q.id);

                    return (
                      <li
                        key={q.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                isProjectQuestion
                                  ? 'bg-emerald-50 text-emerald-900'
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {isProjectQuestion ? 'Project' : 'Global Bank'}
                            </span>
                            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-700">
                              {QUESTION_TYPE_LABELS[q.type]}
                            </span>
                            {q.required && (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                                Required
                              </span>
                            )}
                            {q.prefillFromBaseline && (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                Prefill from Baseline
                              </span>
                            )}
                            {q.visibilityRule && (
                              <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">
                                {formatVisibilityRuleSummary(q.visibilityRule, questions)}
                              </span>
                            )}
                          </div>

                          <p className="text-sm font-medium text-stone-900">{q.prompt}</p>
                        </div>

                        {isProjectQuestion && (
                          <PermissionGuard
                            projectId={activeProject.id}
                            projectPermission="manage_questions"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Move "${q.prompt}" up`}
                                disabled={movableIdx <= 0}
                                onClick={() => void reorderQuestion(group.questions, q.id, 'up')}
                                className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-1.5 text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Move "${q.prompt}" down`}
                                disabled={
                                  movableIdx === -1 || movableIdx >= movableInSection.length - 1
                                }
                                onClick={() => void reorderQuestion(group.questions, q.id, 'down')}
                                className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-1.5 text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Toggle baseline prefill for "${q.prompt}"`}
                                onClick={() =>
                                  void updateQuestion(q.id, {
                                    prefillFromBaseline: !q.prefillFromBaseline,
                                  })
                                }
                                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                              >
                                {q.prefillFromBaseline ? 'Disable Prefill' : 'Enable Prefill'}
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit "${q.prompt}"`}
                                onClick={() => setDialog({ kind: 'edit', question: q })}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete "${q.prompt}"`}
                                onClick={() => setDialog({ kind: 'delete', question: q })}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                Delete
                              </button>
                            </div>
                          </PermissionGuard>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <SurveyPreviewPanel questions={questions} />

      {dialog?.kind === 'create' && (
        <QuestionFormDialog
          mode="project"
          existingSections={existingSections}
          availableParentQuestions={questions}
          onSubmit={createQuestion}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && (
        <QuestionFormDialog
          mode="project"
          question={dialog.question}
          existingSections={existingSections}
          availableParentQuestions={questions}
          onSubmit={(input) => updateQuestion(dialog.question.id, input)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete "${dialog.question.prompt}"?`}
          description="This permanently removes the question and its recorded answers for this project."
          confirmLabel="Delete question"
          onConfirm={() => deleteQuestion(dialog.question.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
