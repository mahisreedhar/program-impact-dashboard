import { Check, Pencil, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { PermissionGuard } from '../auth';
import type { SurveyAnswer, SurveyAnswerValue, SurveyQuestion, Visit } from '../domain';

interface SurveyResponsesPanelProps {
  projectId: string;
  visits: readonly Visit[];
  questions: readonly SurveyQuestion[];
  answers: readonly SurveyAnswer[];
  onSaveAnswer: (input: {
    visitId: string;
    questionId: string;
    value: SurveyAnswerValue;
  }) => Promise<SurveyAnswer>;
}

interface EditingState {
  visitId: string;
  questionId: string;
  draft: string | string[] | boolean;
}

function formatAnswerValue(value: SurveyAnswerValue | undefined): string {
  if (value === undefined) {
    return 'No response recorded';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : 'None selected';
  }
  return String(value);
}

function toInitialDraft(
  question: SurveyQuestion,
  existing: SurveyAnswer | undefined,
): string | string[] | boolean {
  if (existing !== undefined) {
    if (question.type === 'boolean') {
      return Boolean(existing.value);
    }
    if (question.type === 'multi_choice') {
      return Array.isArray(existing.value) ? [...existing.value] : [];
    }
    return String(existing.value);
  }
  switch (question.type) {
    case 'boolean':
      return false;
    case 'multi_choice':
      return [];
    case 'single_choice':
      return question.options?.[0] ?? '';
    case 'number':
    case 'text':
      return '';
  }
}

function parseDraftValue(
  question: SurveyQuestion,
  draft: string | string[] | boolean,
): { ok: true; value: SurveyAnswerValue } | { ok: false; error: string } {
  switch (question.type) {
    case 'number': {
      const text = String(draft).trim();
      const parsed = Number(text);
      if (text === '' || !Number.isFinite(parsed)) {
        return { ok: false, error: 'Please enter a valid number.' };
      }
      return { ok: true, value: parsed };
    }
    case 'boolean':
      return { ok: true, value: Boolean(draft) };
    case 'multi_choice': {
      const list = Array.isArray(draft) ? draft : [];
      if (question.required && list.length === 0) {
        return { ok: false, error: 'Please select at least one option.' };
      }
      return { ok: true, value: list };
    }
    case 'single_choice': {
      const text = String(draft).trim();
      if (!text) {
        return { ok: false, error: 'Please select an option.' };
      }
      return { ok: true, value: text };
    }
    case 'text': {
      const text = String(draft).trim();
      if (question.required && !text) {
        return { ok: false, error: 'Response cannot be empty.' };
      }
      return { ok: true, value: text };
    }
  }
}

function AnswerEditorField({
  question,
  draft,
  onChange,
}: {
  question: SurveyQuestion;
  draft: string | string[] | boolean;
  onChange: (next: string | string[] | boolean) => void;
}) {
  const inputLabel = `Response for ${question.prompt}`;

  switch (question.type) {
    case 'number':
      return (
        <input
          type="number"
          aria-label={inputLabel}
          value={String(draft)}
          onChange={(e) => onChange(e.target.value)}
          className="w-36 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      );
    case 'boolean':
      return (
        <select
          aria-label={inputLabel}
          value={draft ? 'true' : 'false'}
          onChange={(e) => onChange(e.target.value === 'true')}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      );
    case 'single_choice':
      return (
        <select
          aria-label={inputLabel}
          value={String(draft)}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          {(question.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    case 'multi_choice': {
      const selected = Array.isArray(draft) ? draft : [];
      return (
        <fieldset aria-label={inputLabel} className="flex flex-wrap gap-3">
          {(question.options ?? []).map((opt) => {
            const checked = selected.includes(opt);
            return (
              <label key={opt} className="inline-flex items-center gap-1.5 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = checked
                      ? selected.filter((item) => item !== opt)
                      : [...selected, opt];
                    onChange(next);
                  }}
                  className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>{opt}</span>
              </label>
            );
          })}
        </fieldset>
      );
    }
    case 'text':
      return (
        <input
          type="text"
          aria-label={inputLabel}
          value={String(draft)}
          onChange={(e) => onChange(e.target.value)}
          className="w-full max-w-md rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      );
  }
}

/**
 * Displays recorded survey responses per visit phase with PermissionGuard-gated inline editing.
 */
export function SurveyResponsesPanel({
  projectId,
  visits,
  questions,
  answers,
  onSaveAnswer,
}: SurveyResponsesPanelProps) {
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [saving, setSaving] = useState(false);

  const sortedVisits = [...visits].sort((a, b) => {
    if (a.phase !== b.phase) {
      return a.phase === 'baseline' ? -1 : 1;
    }
    return a.date.localeCompare(b.date);
  });

  const sortedQuestions = [...questions].filter((q) => q.active).sort((a, b) => a.order - b.order);

  const answerLookup = new Map<string, SurveyAnswer>(
    answers.map((a) => [`${a.visitId}:${a.questionId}`, a]),
  );

  const handleSave = async (question: SurveyQuestion) => {
    if (!editing) {
      return;
    }
    const parsed = parseDraftValue(question, editing.draft);
    if (!parsed.ok) {
      toast.error(parsed.error);
      return;
    }

    setSaving(true);
    try {
      await onSaveAnswer({
        visitId: editing.visitId,
        questionId: editing.questionId,
        value: parsed.value,
      });
      toast.success('Survey response saved.');
      setEditing(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to save survey response.';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="survey-responses-heading"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h2 id="survey-responses-heading" className="text-lg font-semibold text-stone-900">
          Survey Responses
        </h2>
        <p className="mt-0.5 text-xs text-stone-600">
          Recorded caregiver and household survey answers across participant visits.
        </p>
      </div>

      {sortedVisits.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No visits recorded yet, so there are no survey responses to display.
        </p>
      ) : sortedQuestions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No active survey questions configured for this project.
        </p>
      ) : (
        <div className="space-y-5">
          {sortedVisits.map((visit) => {
            const phaseLabel = visit.phase === 'baseline' ? 'Baseline' : 'Endline';
            return (
              <div key={visit.id} className="space-y-2">
                <h3 className="text-sm font-semibold text-stone-800">
                  {phaseLabel} Survey · <span className="font-mono text-xs">{visit.date}</span>
                </h3>
                <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
                  {sortedQuestions.map((question) => {
                    const answer = answerLookup.get(`${visit.id}:${question.id}`);
                    const isEditing =
                      editing?.visitId === visit.id && editing?.questionId === question.id;

                    return (
                      <li
                        key={question.id}
                        className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="text-sm font-medium text-stone-900">
                            {question.prompt}
                            {question.required && (
                              <span className="ml-1.5 text-xs font-normal text-stone-500">
                                (Required)
                              </span>
                            )}
                          </p>

                          {isEditing ? (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <AnswerEditorField
                                question={question}
                                draft={editing.draft}
                                onChange={(draft) => setEditing({ ...editing, draft })}
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleSave(question)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Save
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => setEditing(null)}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <p
                              className={`text-sm ${
                                answer ? 'text-stone-700' : 'italic text-stone-400'
                              }`}
                            >
                              {formatAnswerValue(answer?.value)}
                            </p>
                          )}
                        </div>

                        {!isEditing && (
                          <PermissionGuard projectId={projectId} projectPermission="edit_data">
                            <button
                              type="button"
                              aria-label={`Edit ${phaseLabel.toLowerCase()} response for ${question.prompt}`}
                              onClick={() =>
                                setEditing({
                                  visitId: visit.id,
                                  questionId: question.id,
                                  draft: toInitialDraft(question, answer),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              Edit
                            </button>
                          </PermissionGuard>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
