import type { SurveyAnswerValue, SurveyQuestion } from '../domain';

export const DEFAULT_SURVEY_SECTION = 'General';

export type SurveyAnswerMap = Readonly<Record<string, SurveyAnswerValue | undefined>>;

export interface SurveySectionGroup {
  section: string;
  questions: SurveyQuestion[];
}

export interface ReorderUpdate {
  id: string;
  order: number;
}

/**
 * Evaluates whether a survey question should be visible given the current answer map.
 * Supports recursive parent checks with cycle protection when a lookup map is provided.
 */
export function isQuestionVisible(
  question: SurveyQuestion,
  answers: SurveyAnswerMap,
  questionsById?: ReadonlyMap<string, SurveyQuestion>,
  visited: ReadonlySet<string> = new Set(),
): boolean {
  if (!question.visibilityRule) {
    return true;
  }
  if (visited.has(question.id)) {
    return false;
  }

  const { dependsOnQuestionId, equalsValue } = question.visibilityRule;
  if (questionsById) {
    const parent = questionsById.get(dependsOnQuestionId);
    if (parent) {
      const nextVisited = new Set(visited);
      nextVisited.add(question.id);
      if (!isQuestionVisible(parent, answers, questionsById, nextVisited)) {
        return false;
      }
    }
  }

  const parentAnswer = answers[dependsOnQuestionId];
  if (parentAnswer === undefined) {
    return false;
  }
  if (Array.isArray(parentAnswer)) {
    return parentAnswer.includes(String(equalsValue));
  }
  return parentAnswer === equalsValue;
}

/**
 * Returns active, visible survey questions sorted by ascending order.
 */
export function getVisibleQuestions(
  questions: readonly SurveyQuestion[],
  answers: SurveyAnswerMap,
): SurveyQuestion[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  return [...questions]
    .filter((q) => q.active && isQuestionVisible(q, answers, byId))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/**
 * Returns true when an answer value is considered empty/unanswered (preserving 0 and false).
 */
export function isEmptyAnswerValue(value: SurveyAnswerValue | undefined): boolean {
  if (value === undefined) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim() === '';
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  if (typeof value === 'number') {
    return !Number.isFinite(value);
  }
  return false;
}

function cloneAnswerValue(value: SurveyAnswerValue): SurveyAnswerValue {
  return Array.isArray(value) ? [...value] : value;
}

/**
 * Pre-populates eligible endline answers from baseline answers without overwriting
 * already-entered endline values.
 */
export function prefillEndlineAnswers(
  questions: readonly SurveyQuestion[],
  baselineAnswers: SurveyAnswerMap,
  currentEndlineAnswers: SurveyAnswerMap = {},
): Record<string, SurveyAnswerValue> {
  const result: Record<string, SurveyAnswerValue> = {};

  for (const [questionId, value] of Object.entries(currentEndlineAnswers)) {
    if (value !== undefined) {
      result[questionId] = cloneAnswerValue(value);
    }
  }

  for (const question of questions) {
    if (!question.prefillFromBaseline) {
      continue;
    }
    const existingEndline = currentEndlineAnswers[question.id];
    const baselineValue = baselineAnswers[question.id];
    if (
      isEmptyAnswerValue(existingEndline) &&
      baselineValue !== undefined &&
      !isEmptyAnswerValue(baselineValue)
    ) {
      result[question.id] = cloneAnswerValue(baselineValue);
    }
  }

  return result;
}

/**
 * Groups questions by section in first-seen section order, sorting items within each
 * section by ascending order.
 */
export function groupQuestionsBySection(
  questions: readonly SurveyQuestion[],
): SurveySectionGroup[] {
  const sorted = [...questions].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const buckets = new Map<string, SurveyQuestion[]>();

  for (const question of sorted) {
    const sectionName = question.section?.trim() || DEFAULT_SURVEY_SECTION;
    const list = buckets.get(sectionName);
    if (list) {
      list.push(question);
    } else {
      buckets.set(sectionName, [question]);
    }
  }

  return Array.from(buckets.entries(), ([section, items]) => ({
    section,
    questions: items,
  }));
}

/**
 * Computes order updates for moving a question up or down among movable questions in a section.
 * Returns null if the move is out of bounds or the question is not movable.
 */
export function computeReorderedOrders(
  questionsInSection: readonly SurveyQuestion[],
  questionId: string,
  direction: 'up' | 'down',
  canMove?: (question: SurveyQuestion) => boolean,
): ReorderUpdate[] | null {
  const movable = [...questionsInSection]
    .filter((q) => (canMove ? canMove(q) : true))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  const index = movable.findIndex((q) => q.id === questionId);
  if (index === -1) {
    return null;
  }

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= movable.length) {
    return null;
  }

  const current = movable[index]!;
  const target = movable[targetIndex]!;

  if (current.order !== target.order) {
    return [
      { id: current.id, order: target.order },
      { id: target.id, order: current.order },
    ];
  }

  // Assign distinct sequential orders starting from the lowest current order when tied
  const baseOrder = movable[0]!.order;
  const reordered = [...movable];
  reordered[index] = target;
  reordered[targetIndex] = current;

  return reordered.map((q, idx) => ({
    id: q.id,
    order: baseOrder + idx,
  }));
}
