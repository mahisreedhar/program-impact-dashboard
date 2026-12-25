import { describe, expect, it } from 'vitest';
import type { SurveyQuestion } from '../domain';
import {
  DEFAULT_SURVEY_SECTION,
  computeReorderedOrders,
  getVisibleQuestions,
  groupQuestionsBySection,
  isEmptyAnswerValue,
  isQuestionVisible,
  prefillEndlineAnswers,
  type SurveyAnswerMap,
} from './surveyRules';

function makeQuestion(overrides: Partial<SurveyQuestion> & { id: string }): SurveyQuestion {
  return {
    projectId: 'proj-north',
    prompt: `Question ${overrides.id}`,
    type: 'text',
    required: false,
    order: 1,
    active: true,
    ...overrides,
  };
}

describe('isQuestionVisible & getVisibleQuestions', () => {
  const parentBool = makeQuestion({ id: 'q-bool', type: 'boolean', order: 1 });
  const childBool = makeQuestion({
    id: 'q-child-bool',
    type: 'text',
    order: 2,
    visibilityRule: { dependsOnQuestionId: 'q-bool', equalsValue: false },
  });
  const parentChoice = makeQuestion({
    id: 'q-choice',
    type: 'single_choice',
    options: ['Consistent', 'Limited'],
    order: 3,
  });
  const childChoice = makeQuestion({
    id: 'q-child-choice',
    type: 'text',
    order: 4,
    visibilityRule: { dependsOnQuestionId: 'q-choice', equalsValue: 'Limited' },
  });
  const parentMulti = makeQuestion({
    id: 'q-multi',
    type: 'multi_choice',
    options: ['Grains', 'Vegetables', 'Dairy'],
    order: 5,
  });
  const childMulti = makeQuestion({
    id: 'q-child-multi',
    type: 'number',
    order: 6,
    visibilityRule: { dependsOnQuestionId: 'q-multi', equalsValue: 'Dairy' },
  });

  it('returns true when there is no visibilityRule', () => {
    expect(isQuestionVisible(parentBool, {})).toBe(true);
  });

  it('returns false when parent answer is missing and true/false when matching/mismatched', () => {
    expect(isQuestionVisible(childBool, {})).toBe(false);
    expect(isQuestionVisible(childBool, { 'q-bool': true })).toBe(false);
    expect(isQuestionVisible(childBool, { 'q-bool': false })).toBe(true);

    expect(isQuestionVisible(childChoice, { 'q-choice': 'Consistent' })).toBe(false);
    expect(isQuestionVisible(childChoice, { 'q-choice': 'Limited' })).toBe(true);

    expect(isQuestionVisible(childMulti, { 'q-multi': ['Grains'] })).toBe(false);
    expect(isQuestionVisible(childMulti, { 'q-multi': ['Grains', 'Dairy'] })).toBe(true);
  });

  it('respects chained visibility rules and guards against cycles', () => {
    const grandChild = makeQuestion({
      id: 'q-grandchild',
      order: 7,
      visibilityRule: { dependsOnQuestionId: 'q-child-bool', equalsValue: 'Yes' },
    });
    const byId = new Map([
      [parentBool.id, parentBool],
      [childBool.id, childBool],
      [grandChild.id, grandChild],
    ]);

    expect(isQuestionVisible(grandChild, { 'q-bool': true, 'q-child-bool': 'Yes' }, byId)).toBe(
      false,
    );
    expect(isQuestionVisible(grandChild, { 'q-bool': false, 'q-child-bool': 'Yes' }, byId)).toBe(
      true,
    );

    const cycleA = makeQuestion({
      id: 'cycle-a',
      visibilityRule: { dependsOnQuestionId: 'cycle-b', equalsValue: 'x' },
    });
    const cycleB = makeQuestion({
      id: 'cycle-b',
      visibilityRule: { dependsOnQuestionId: 'cycle-a', equalsValue: 'x' },
    });
    const cycleMap = new Map([
      [cycleA.id, cycleA],
      [cycleB.id, cycleB],
    ]);
    expect(isQuestionVisible(cycleA, { 'cycle-a': 'x', 'cycle-b': 'x' }, cycleMap)).toBe(false);
  });

  it('filters inactive and hidden questions and sorts by order', () => {
    const inactive = makeQuestion({ id: 'q-inactive', order: 0, active: false });
    const visible = getVisibleQuestions(
      [childBool, inactive, parentBool, childChoice, parentChoice, parentMulti, childMulti],
      { 'q-bool': false, 'q-choice': 'Consistent', 'q-multi': ['Grains', 'Dairy'] },
    );
    expect(visible.map((q) => q.id)).toEqual([
      'q-bool',
      'q-child-bool',
      'q-choice',
      'q-multi',
      'q-child-multi',
    ]);
  });
});

describe('isEmptyAnswerValue & prefillEndlineAnswers', () => {
  it('detects empty vs non-empty values including falsy 0 and false', () => {
    expect(isEmptyAnswerValue(undefined)).toBe(true);
    expect(isEmptyAnswerValue('')).toBe(true);
    expect(isEmptyAnswerValue('   ')).toBe(true);
    expect(isEmptyAnswerValue([])).toBe(true);
    expect(isEmptyAnswerValue(Number.NaN)).toBe(true);

    expect(isEmptyAnswerValue(0)).toBe(false);
    expect(isEmptyAnswerValue(false)).toBe(false);
    expect(isEmptyAnswerValue('Consistent')).toBe(false);
    expect(isEmptyAnswerValue(['Grains'])).toBe(false);
  });

  it('prefills eligible empty endline fields, preserves existing endline edits, and skips non-prefillable questions', () => {
    const questions: SurveyQuestion[] = [
      makeQuestion({ id: 'q-water', type: 'single_choice', prefillFromBaseline: true }),
      makeQuestion({ id: 'q-window', type: 'single_choice', prefillFromBaseline: true }),
      makeQuestion({ id: 'q-meals', type: 'number', prefillFromBaseline: false }),
      makeQuestion({ id: 'q-groups', type: 'multi_choice', prefillFromBaseline: true }),
      makeQuestion({ id: 'q-flag', type: 'boolean', prefillFromBaseline: true }),
      makeQuestion({ id: 'q-empty-base', type: 'text', prefillFromBaseline: true }),
    ];

    const baseline: SurveyAnswerMap = {
      'q-water': 'Consistent',
      'q-window': 'Morning',
      'q-meals': 3,
      'q-groups': ['Grains', 'Fruit'],
      'q-flag': false,
      'q-empty-base': '   ',
    };

    const currentEndline: SurveyAnswerMap = {
      'q-window': 'Afternoon', // already entered -> must be preserved
      'q-empty-base': '',
    };

    const prefilled = prefillEndlineAnswers(questions, baseline, currentEndline);

    expect(prefilled).toEqual({
      'q-water': 'Consistent',
      'q-window': 'Afternoon',
      'q-groups': ['Grains', 'Fruit'],
      'q-flag': false,
      'q-empty-base': '',
    });
    expect(prefilled['q-meals']).toBeUndefined();

    // Preserves 0 and false in currentEndline
    const withZero = prefillEndlineAnswers(
      [makeQuestion({ id: 'q-num', type: 'number', prefillFromBaseline: true })],
      { 'q-num': 5 },
      { 'q-num': 0 },
    );
    expect(withZero['q-num']).toBe(0);

    // Mutating returned array does not mutate baseline
    (prefilled['q-groups'] as string[]).push('Dairy');
    expect(baseline['q-groups']).toEqual(['Grains', 'Fruit']);
  });
});

describe('groupQuestionsBySection & computeReorderedOrders', () => {
  it('groups by section in first-seen order and defaults missing section to General', () => {
    const questions = [
      makeQuestion({ id: 'q2', order: 2, section: 'Nutrition' }),
      makeQuestion({ id: 'q1', order: 1 }),
      makeQuestion({ id: 'q3', order: 3, section: 'Nutrition' }),
      makeQuestion({ id: 'q4', order: 4, section: '  ' }),
    ];

    const groups = groupQuestionsBySection(questions);
    expect(groups.map((g) => g.section)).toEqual([DEFAULT_SURVEY_SECTION, 'Nutrition']);
    expect(groups[0]!.questions.map((q) => q.id)).toEqual(['q1', 'q4']);
    expect(groups[1]!.questions.map((q) => q.id)).toEqual(['q2', 'q3']);
  });

  it('computes order swaps for movable questions and handles boundaries and ties', () => {
    const globalQ = makeQuestion({ id: 'g1', projectId: null, order: 1 });
    const projQ1 = makeQuestion({ id: 'p1', projectId: 'proj-north', order: 2 });
    const projQ2 = makeQuestion({ id: 'p2', projectId: 'proj-north', order: 5 });
    const section = [globalQ, projQ1, projQ2];
    const onlyProject = (q: SurveyQuestion) => q.projectId === 'proj-north';

    expect(computeReorderedOrders(section, 'p1', 'up', onlyProject)).toBeNull();
    expect(computeReorderedOrders(section, 'p2', 'down', onlyProject)).toBeNull();
    expect(computeReorderedOrders(section, 'g1', 'down', onlyProject)).toBeNull();

    expect(computeReorderedOrders(section, 'p2', 'up', onlyProject)).toEqual([
      { id: 'p2', order: 2 },
      { id: 'p1', order: 5 },
    ]);

    const tied = [
      makeQuestion({ id: 'a', order: 3 }),
      makeQuestion({ id: 'b', order: 3 }),
      makeQuestion({ id: 'c', order: 3 }),
    ];
    expect(computeReorderedOrders(tied, 'b', 'down')).toEqual([
      { id: 'a', order: 3 },
      { id: 'c', order: 4 },
      { id: 'b', order: 5 },
    ]);
  });
});
