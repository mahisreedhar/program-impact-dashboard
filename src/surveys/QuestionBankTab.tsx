import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PermissionGuard } from '../auth';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { SurveyQuestion } from '../domain';
import { NotAuthorizedPage } from '../pages/NotAuthorizedPage';
import { QuestionFormDialog } from './QuestionFormDialog';
import { DEFAULT_SURVEY_SECTION } from './surveyRules';
import { QUESTION_TYPE_LABELS } from './surveyUtils';
import { useQuestionBank } from './useQuestionBank';

type BankDialogState =
  | { kind: 'create' }
  | { kind: 'edit'; question: SurveyQuestion }
  | { kind: 'delete'; question: SurveyQuestion }
  | null;

/**
 * Global Question Bank manager gated by the `manage_question_bank` global permission.
 */
export function QuestionBankTab() {
  const { questions, loading, error, createQuestion, updateQuestion, deleteQuestion } =
    useQuestionBank();
  const [dialog, setDialog] = useState<BankDialogState>(null);

  const existingSections = useMemo(
    () => Array.from(new Set(questions.map((q) => q.section?.trim() || DEFAULT_SURVEY_SECTION))),
    [questions],
  );

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading question bank…
      </div>
    );
  } else if (error) {
    body = (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        Unable to load question bank: {error}
      </div>
    );
  } else if (questions.length === 0) {
    body = (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">No questions in the bank yet</p>
        <p className="mt-1 text-sm text-stone-600">
          Add reusable questions to make them available across all projects.
        </p>
      </div>
    );
  } else {
    body = (
      <ul aria-label="Global question bank" className="space-y-3">
        {questions.map((q) => (
          <li
            key={q.id}
            className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                  {q.section?.trim() || DEFAULT_SURVEY_SECTION}
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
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
              </div>

              <p className="text-sm font-medium text-stone-900">{q.prompt}</p>

              {q.options && q.options.length > 0 && (
                <p className="text-xs text-stone-500">Options: {q.options.join(' · ')}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Edit question ${q.prompt}`}
                onClick={() => setDialog({ kind: 'edit', question: q })}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                aria-label={`Delete question ${q.prompt}`}
                onClick={() => setDialog({ kind: 'delete', question: q })}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <PermissionGuard
      globalPermission="manage_question_bank"
      fallback={
        <NotAuthorizedPage
          requiredPermission="manage_question_bank"
          resourceName="Global Question Bank"
        />
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Reusable Question Bank</h2>
            <p className="text-sm text-stone-600">
              Global questions included automatically in every project survey ({questions.length}{' '}
              total).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'create' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Question
          </button>
        </div>

        {body}

        {dialog?.kind === 'create' && (
          <QuestionFormDialog
            mode="global"
            existingSections={existingSections}
            onSubmit={createQuestion}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog?.kind === 'edit' && (
          <QuestionFormDialog
            mode="global"
            question={dialog.question}
            existingSections={existingSections}
            onSubmit={(input) => updateQuestion(dialog.question.id, input)}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog?.kind === 'delete' && (
          <ConfirmDialog
            title={`Delete "${dialog.question.prompt}"?`}
            description="This removes the question from the global bank and clears any stored answers for it."
            confirmLabel="Delete question"
            onConfirm={() => deleteQuestion(dialog.question.id)}
            onClose={() => setDialog(null)}
          />
        )}
      </div>
    </PermissionGuard>
  );
}
