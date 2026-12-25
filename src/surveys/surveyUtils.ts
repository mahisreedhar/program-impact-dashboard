import type { CustomSelectOption } from '../components/CustomSelect';
import type {
  SurveyAnswerValue,
  SurveyQuestion,
  SurveyQuestionType,
  SurveyVisibilityRule,
} from '../domain';

export const QUESTION_TYPE_LABELS: Readonly<Record<SurveyQuestionType, string>> = {
  text: 'Text',
  number: 'Number',
  single_choice: 'Single select',
  multi_choice: 'Multi select',
  boolean: 'Yes / No',
};

export const QUESTION_TYPE_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'single_choice', label: 'Single select' },
  { value: 'multi_choice', label: 'Multi select' },
  { value: 'boolean', label: 'Yes / No' },
];

export const BOOLEAN_SELECT_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

/**
 * Formats a rule's expected value for human-readable badges.
 */
export function formatRuleExpectedValue(value: SurveyVisibilityRule['equalsValue']): string {
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  return String(value);
}

/**
 * Formats a SurveyVisibilityRule against the question list for display.
 */
export function formatVisibilityRuleSummary(
  rule: SurveyVisibilityRule,
  questions: readonly SurveyQuestion[],
): string {
  const parent = questions.find((q) => q.id === rule.dependsOnQuestionId);
  const parentLabel = parent ? `"${parent.prompt}"` : rule.dependsOnQuestionId;
  return `Show when ${parentLabel} = ${formatRuleExpectedValue(rule.equalsValue)}`;
}

/**
 * Generates deterministic illustrative baseline answers so reviewers can immediately test
 * baseline-to-endline prefill in the live preview panel.
 */
export function buildSampleBaselineAnswers(
  questions: readonly SurveyQuestion[],
): Record<string, SurveyAnswerValue> {
  const sample: Record<string, SurveyAnswerValue> = {};
  for (const question of questions) {
    switch (question.type) {
      case 'number':
        sample[question.id] = 3;
        break;
      case 'boolean':
        sample[question.id] = true;
        break;
      case 'single_choice':
        if (question.options?.[0]) {
          sample[question.id] = question.options[0];
        }
        break;
      case 'multi_choice':
        if (question.options && question.options.length > 0) {
          sample[question.id] = question.options.slice(0, 2);
        }
        break;
      case 'text':
        sample[question.id] = 'Baseline caregiver note';
        break;
    }
  }
  return sample;
}

/**
 * Formats an answer value cleanly for read-only display.
 */
export function formatPreviewAnswer(value: SurveyAnswerValue | undefined): string {
  if (value === undefined) {
    return 'Not answered';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : 'None selected';
  }
  return String(value);
}
