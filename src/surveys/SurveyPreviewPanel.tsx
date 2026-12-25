import { useMemo, useState } from 'react';
import { CustomSelect } from '../components/CustomSelect';
import type { SurveyAnswerValue, SurveyQuestion } from '../domain';
import {
  groupQuestionsBySection,
  isEmptyAnswerValue,
  isQuestionVisible,
  prefillEndlineAnswers,
} from './surveyRules';
import {
  BOOLEAN_SELECT_OPTIONS,
  buildSampleBaselineAnswers,
  formatPreviewAnswer,
  formatVisibilityRuleSummary,
} from './surveyUtils';

interface SurveyPreviewPanelProps {
  questions: readonly SurveyQuestion[];
}

function PreviewAnswerControl({
  question,
  value,
  onChange,
  labelPrefix = '',
}: {
  question: SurveyQuestion;
  value: SurveyAnswerValue | undefined;
  onChange: (next: SurveyAnswerValue | undefined) => void;
  labelPrefix?: string;
}) {
  const ariaLabel = `${labelPrefix}${question.prompt}`;

  switch (question.type) {
    case 'boolean': {
      const strValue = value === true ? 'true' : value === false ? 'false' : '';
      return (
        <CustomSelect
          label={ariaLabel}
          value={strValue}
          placeholder="Select Yes or No…"
          options={BOOLEAN_SELECT_OPTIONS}
          onChange={(next) => onChange(next === 'true')}
          labelClassName="sr-only"
        />
      );
    }
    case 'single_choice':
      return (
        <CustomSelect
          label={ariaLabel}
          value={typeof value === 'string' ? value : ''}
          placeholder="Select an option…"
          options={(question.options ?? []).map((opt) => ({ value: opt, label: opt }))}
          onChange={(next) => onChange(next)}
          labelClassName="sr-only"
        />
      );
    case 'multi_choice': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <fieldset aria-label={ariaLabel} className="flex flex-wrap gap-2.5">
          {(question.options ?? []).map((opt) => {
            const checked = selected.includes(opt);
            return (
              <label key={opt} className="inline-flex items-center gap-1.5 text-xs text-stone-700">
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
    case 'number':
      return (
        <input
          type="number"
          aria-label={ariaLabel}
          value={typeof value === 'number' ? String(value) : ''}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') {
              onChange(undefined);
            } else {
              const num = Number(raw);
              if (Number.isFinite(num)) onChange(num);
            }
          }}
          className="h-9 w-40 rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      );
    case 'text':
      return (
        <input
          type="text"
          aria-label={ariaLabel}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter response…"
          className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
      );
  }
}

/**
 * Interactive live preview for conditional visibility rules and baseline-to-endline prefill.
 */
export function SurveyPreviewPanel({ questions }: SurveyPreviewPanelProps) {
  const [mode, setMode] = useState<'visibility' | 'prefill'>('visibility');
  const [visibilityAnswers, setVisibilityAnswers] = useState<
    Record<string, SurveyAnswerValue | undefined>
  >({});

  const activeQuestions = useMemo(
    () =>
      [...questions]
        .filter((q) => q.active)
        .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
    [questions],
  );
  const questionsById = useMemo(
    () => new Map(activeQuestions.map((q) => [q.id, q])),
    [activeQuestions],
  );
  const sections = useMemo(() => groupQuestionsBySection(activeQuestions), [activeQuestions]);

  const hiddenConditionalQuestions = useMemo(
    () =>
      activeQuestions.filter(
        (q) => q.visibilityRule && !isQuestionVisible(q, visibilityAnswers, questionsById),
      ),
    [activeQuestions, visibilityAnswers, questionsById],
  );

  const sampleBaseline = useMemo(
    () => buildSampleBaselineAnswers(activeQuestions),
    [activeQuestions],
  );
  const [baselineOverrides, setBaselineOverrides] = useState<
    Record<string, SurveyAnswerValue | undefined>
  >({});
  const [endlineAnswers, setEndlineAnswers] = useState<
    Record<string, SurveyAnswerValue | undefined>
  >({});
  const [prefillSummary, setPrefillSummary] = useState<string | null>(null);

  const effectiveBaseline = useMemo(
    () => ({ ...sampleBaseline, ...baselineOverrides }),
    [sampleBaseline, baselineOverrides],
  );

  const handleApplyPrefill = () => {
    const nextEndline = prefillEndlineAnswers(activeQuestions, effectiveBaseline, endlineAnswers);
    let prefilledCount = 0;
    let preservedCount = 0;
    for (const q of activeQuestions) {
      if (!q.prefillFromBaseline) continue;
      if (!isEmptyAnswerValue(endlineAnswers[q.id])) {
        preservedCount++;
      } else if (!isEmptyAnswerValue(nextEndline[q.id])) {
        prefilledCount++;
      }
    }
    setEndlineAnswers(nextEndline);
    setPrefillSummary(
      `Applied baseline prefill: ${prefilledCount} field(s) prefilled, ${preservedCount} existing endline value(s) preserved.`,
    );
  };

  return (
    <section
      aria-labelledby="survey-preview-heading"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="survey-preview-heading" className="text-base font-semibold text-stone-900">
            Interactive Rule Preview
          </h3>
          <p className="text-xs text-stone-600">
            Test conditional visibility and baseline-to-endline prefill without modifying stored
            participant records.
          </p>
        </div>
        <div role="tablist" aria-label="Preview mode" className="flex rounded-lg bg-stone-100 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'visibility'}
            onClick={() => setMode('visibility')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'visibility'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Conditional Visibility
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'prefill'}
            onClick={() => setMode('prefill')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'prefill'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Baseline-to-Endline Prefill
          </button>
        </div>
      </div>

      {activeQuestions.length === 0 ? (
        <p className="text-sm text-stone-600">No active questions available to preview.</p>
      ) : mode === 'visibility' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-600">
              Change parent answers below to watch dependent conditional questions appear or hide.
            </p>
            <button
              type="button"
              onClick={() => setVisibilityAnswers({})}
              className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              Clear Preview Answers
            </button>
          </div>

          {hiddenConditionalQuestions.length > 0 && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              <span className="font-medium">
                Hidden conditional questions ({hiddenConditionalQuestions.length}):{' '}
              </span>
              {hiddenConditionalQuestions
                .map(
                  (q) =>
                    `"${q.prompt}" (${formatVisibilityRuleSummary(q.visibilityRule!, activeQuestions)})`,
                )
                .join(' · ')}
            </div>
          )}

          <div className="space-y-4">
            {sections.map((group) => {
              const visibleInSection = group.questions.filter((q) =>
                isQuestionVisible(q, visibilityAnswers, questionsById),
              );
              if (visibleInSection.length === 0) return null;
              return (
                <div
                  key={group.section}
                  className="space-y-2 rounded-lg border border-stone-200 p-3"
                >
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    {group.section}
                  </h4>
                  <ul className="space-y-3">
                    {visibleInSection.map((q) => (
                      <li key={q.id} className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-stone-900">{q.prompt}</span>
                          {q.visibilityRule && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800">
                              Conditional
                            </span>
                          )}
                        </div>
                        <PreviewAnswerControl
                          question={q}
                          value={visibilityAnswers[q.id]}
                          onChange={(next) =>
                            setVisibilityAnswers((prev) => ({ ...prev, [q.id]: next }))
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-600">
              Questions marked <strong>Prefill enabled</strong> copy baseline answers into empty
              endline fields without overwriting existing endline edits.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyPrefill}
                className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900"
              >
                Apply Baseline Prefill
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndlineAnswers({});
                  setPrefillSummary(null);
                }}
                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Reset Endline
              </button>
            </div>
          </div>

          {prefillSummary && (
            <p
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              {prefillSummary}
            </p>
          )}

          <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
            {activeQuestions.map((q) => (
              <li key={q.id} className="grid gap-3 p-3 md:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-stone-900">{q.prompt}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                        q.prefillFromBaseline
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {q.prefillFromBaseline ? 'Prefill enabled' : 'Not prefilled'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500">
                    Baseline sample: {formatPreviewAnswer(effectiveBaseline[q.id])}
                  </p>
                  <PreviewAnswerControl
                    question={q}
                    value={effectiveBaseline[q.id]}
                    labelPrefix="Baseline sample for "
                    onChange={(next) => setBaselineOverrides((prev) => ({ ...prev, [q.id]: next }))}
                  />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-stone-700">Endline response</span>
                  <PreviewAnswerControl
                    question={q}
                    value={endlineAnswers[q.id]}
                    labelPrefix="Endline preview for "
                    onChange={(next) => setEndlineAnswers((prev) => ({ ...prev, [q.id]: next }))}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
