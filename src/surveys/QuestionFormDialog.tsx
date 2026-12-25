import { useId, useMemo, useState, type FormEvent } from 'react';
import { CustomSelect } from '../components/CustomSelect';
import type { SurveyQuestion, SurveyQuestionType, SurveyVisibilityRule } from '../domain';
import type { CreateSurveyQuestionInput, UpdateSurveyQuestionInput } from '../repositories';
import { BOOLEAN_SELECT_OPTIONS, QUESTION_TYPE_OPTIONS } from './surveyUtils';

interface QuestionFormDialogProps {
  mode: 'global' | 'project';
  question?: SurveyQuestion;
  existingSections: readonly string[];
  availableParentQuestions?: readonly SurveyQuestion[];
  onSubmit: (input: CreateSurveyQuestionInput & UpdateSurveyQuestionInput) => Promise<boolean>;
  onClose: () => void;
}

function parseOptionsText(raw: string): string[] {
  const items = raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(items));
}

function toInitialRuleValue(
  parent: SurveyQuestion | undefined,
  rule: SurveyVisibilityRule | undefined,
): string {
  if (rule) {
    return String(rule.equalsValue);
  }
  if (!parent) {
    return '';
  }
  if (parent.type === 'boolean') {
    return 'true';
  }
  if ((parent.type === 'single_choice' || parent.type === 'multi_choice') && parent.options?.[0]) {
    return parent.options[0];
  }
  return '';
}

/**
 * Modal form dialog for creating or editing a global bank or project survey question.
 */
export function QuestionFormDialog({
  mode,
  question,
  existingSections,
  availableParentQuestions = [],
  onSubmit,
  onClose,
}: QuestionFormDialogProps) {
  const titleId = useId();
  const promptId = useId();
  const sectionId = useId();
  const optionsId = useId();
  const equalsInputId = useId();

  const [prompt, setPrompt] = useState(question?.prompt ?? '');
  const [section, setSection] = useState(question?.section ?? existingSections[0] ?? 'General');
  const [type, setType] = useState<SurveyQuestionType>(question?.type ?? 'text');
  const [optionsText, setOptionsText] = useState(question?.options?.join(', ') ?? '');
  const [required, setRequired] = useState(question?.required ?? false);
  const [prefillFromBaseline, setPrefillFromBaseline] = useState(
    question?.prefillFromBaseline ?? false,
  );

  const eligibleParents = useMemo(
    () => availableParentQuestions.filter((q) => q.id !== question?.id),
    [availableParentQuestions, question?.id],
  );
  const initialParentId =
    question?.visibilityRule?.dependsOnQuestionId ?? eligibleParents[0]?.id ?? '';
  const initialParent = eligibleParents.find((q) => q.id === initialParentId);

  const [hasVisibilityRule, setHasVisibilityRule] = useState(Boolean(question?.visibilityRule));
  const [parentQuestionId, setParentQuestionId] = useState(initialParentId);
  const [equalsRaw, setEqualsRaw] = useState(
    toInitialRuleValue(initialParent, question?.visibilityRule),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedParent = eligibleParents.find((q) => q.id === parentQuestionId);
  const needsOptions = type === 'single_choice' || type === 'multi_choice';

  const parentSelectOptions = useMemo(
    () => eligibleParents.map((q) => ({ value: q.id, label: q.prompt })),
    [eligibleParents],
  );

  const handleParentChange = (nextParentId: string) => {
    setParentQuestionId(nextParentId);
    const nextParent = eligibleParents.find((q) => q.id === nextParentId);
    setEqualsRaw(toInitialRuleValue(nextParent, undefined));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setError('Question prompt is required.');
      return;
    }

    const parsedOptions = needsOptions ? parseOptionsText(optionsText) : undefined;
    if (needsOptions && (!parsedOptions || parsedOptions.length < 2)) {
      setError('Select questions must include at least two distinct options.');
      return;
    }

    let visibilityRule: SurveyVisibilityRule | null | undefined;
    if (mode === 'project') {
      if (hasVisibilityRule) {
        if (!selectedParent) {
          setError('Choose a parent question for the conditional rule.');
          return;
        }
        let equalsValue: SurveyVisibilityRule['equalsValue'];
        if (selectedParent.type === 'boolean') {
          equalsValue = equalsRaw === 'true';
        } else if (selectedParent.type === 'number') {
          const parsed = Number(equalsRaw.trim());
          if (!equalsRaw.trim() || !Number.isFinite(parsed)) {
            setError('Enter a valid numeric match value for the conditional rule.');
            return;
          }
          equalsValue = parsed;
        } else {
          const trimmed = equalsRaw.trim();
          if (!trimmed) {
            setError('Enter or select a match value for the conditional rule.');
            return;
          }
          equalsValue = trimmed;
        }
        visibilityRule = {
          dependsOnQuestionId: selectedParent.id,
          equalsValue,
        };
      } else if (question?.visibilityRule) {
        visibilityRule = null;
      }
    }

    setError(null);
    setBusy(true);
    const ok = await onSubmit({
      prompt: trimmedPrompt,
      section: section.trim() || undefined,
      type,
      options: parsedOptions,
      required,
      prefillFromBaseline,
      visibilityRule,
    });
    setBusy(false);
    if (ok) {
      onClose();
    }
  };

  const dialogTitle = question
    ? mode === 'global'
      ? 'Edit Bank Question'
      : 'Edit Project Question'
    : mode === 'global'
      ? 'Add Bank Question'
      : 'Add Project Question';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/40 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(e) => void handleSubmit(e)}
        onKeyDown={(e) => e.key === 'Escape' && !busy && onClose()}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold text-stone-900">
          {dialogTitle}
        </h2>

        <div>
          <label htmlFor={promptId} className="mb-1.5 block text-xs font-medium text-stone-700">
            Question prompt
          </label>
          <input
            id={promptId}
            type="text"
            autoFocus
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Caregiver completed weekly check-in?"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={sectionId} className="mb-1.5 block text-xs font-medium text-stone-700">
              Section
            </label>
            <input
              id={sectionId}
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="General"
              className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <CustomSelect
            label="Answer type"
            value={type}
            options={QUESTION_TYPE_OPTIONS}
            onChange={(val) => setType(val as SurveyQuestionType)}
          />
        </div>

        {needsOptions && (
          <div>
            <label htmlFor={optionsId} className="mb-1.5 block text-xs font-medium text-stone-700">
              Options (comma or newline separated)
            </label>
            <textarea
              id={optionsId}
              rows={2}
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder="Morning, Midday, Afternoon"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>
        )}

        <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
          <label className="flex items-center gap-2 text-sm text-stone-800">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>Required question</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-800">
            <input
              type="checkbox"
              checked={prefillFromBaseline}
              onChange={(e) => setPrefillFromBaseline(e.target.checked)}
              className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>Prefill endline answer from baseline</span>
          </label>
        </div>

        {mode === 'project' && eligibleParents.length > 0 && (
          <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
              <input
                type="checkbox"
                checked={hasVisibilityRule}
                onChange={(e) => setHasVisibilityRule(e.target.checked)}
                className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Show conditionally based on another question</span>
            </label>

            {hasVisibilityRule && (
              <div className="space-y-3 pt-1">
                <CustomSelect
                  label="Parent question"
                  value={parentQuestionId}
                  options={parentSelectOptions}
                  onChange={handleParentChange}
                />

                {selectedParent?.type === 'boolean' ? (
                  <CustomSelect
                    label="Show when parent answer equals"
                    value={equalsRaw === 'false' ? 'false' : 'true'}
                    options={BOOLEAN_SELECT_OPTIONS}
                    onChange={setEqualsRaw}
                  />
                ) : (selectedParent?.type === 'single_choice' ||
                    selectedParent?.type === 'multi_choice') &&
                  selectedParent.options &&
                  selectedParent.options.length > 0 ? (
                  <CustomSelect
                    label="Show when parent answer includes / equals"
                    value={equalsRaw}
                    options={selectedParent.options.map((opt) => ({ value: opt, label: opt }))}
                    onChange={setEqualsRaw}
                  />
                ) : (
                  <div>
                    <label
                      htmlFor={equalsInputId}
                      className="mb-1.5 block text-xs font-medium text-stone-700"
                    >
                      Show when parent answer equals
                    </label>
                    <input
                      id={equalsInputId}
                      type={selectedParent?.type === 'number' ? 'number' : 'text'}
                      value={equalsRaw}
                      onChange={(e) => setEqualsRaw(e.target.value)}
                      className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {question ? 'Save changes' : 'Add question'}
          </button>
        </div>
      </form>
    </div>
  );
}
