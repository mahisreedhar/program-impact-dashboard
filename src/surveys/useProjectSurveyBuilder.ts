import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../auth';
import { ForbiddenError, type SurveyQuestion } from '../domain';
import { useProjects } from '../projects';
import type { CreateSurveyQuestionInput, UpdateSurveyQuestionInput } from '../repositories';
import { computeReorderedOrders } from './surveyRules';

function reportSurveyError(err: unknown, action: string): void {
  if (err instanceof ForbiddenError) {
    toast.error(`Permission denied: you cannot ${action} with your current role.`);
    return;
  }
  toast.error(err instanceof Error ? err.message : `Unable to ${action}.`);
}

export interface ProjectSurveyBuilderState {
  questions: SurveyQuestion[];
  loading: boolean;
  error: string | null;
  reload: () => void;
  createQuestion: (input: CreateSurveyQuestionInput) => Promise<boolean>;
  updateQuestion: (questionId: string, input: UpdateSurveyQuestionInput) => Promise<boolean>;
  deleteQuestion: (questionId: string) => Promise<boolean>;
  reorderQuestion: (
    sectionQuestions: readonly SurveyQuestion[],
    questionId: string,
    direction: 'up' | 'down',
  ) => Promise<boolean>;
}

/**
 * Loads and mutates survey questions for the active project via the Repository.
 */
export function useProjectSurveyBuilder(): ProjectSurveyBuilderState {
  const { principal } = useAuth();
  const { repository, activeProjectId } = useProjects();

  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<{
    key: string;
    questions: SurveyQuestion[];
    error: string | null;
  } | null>(null);

  const key =
    principal && activeProjectId ? `${principal.id}:${activeProjectId}:${reloadToken}` : null;

  useEffect(() => {
    if (!principal || !activeProjectId || key === null) {
      return;
    }
    let cancelled = false;
    repository
      .listProjectSurveyQuestions(principal, activeProjectId)
      .then((items) => {
        if (!cancelled) {
          const sorted = [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
          setState({ key, questions: sorted, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unable to load project survey.';
          setState({ key, questions: [], error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository, principal, activeProjectId, key]);

  const loaded = key !== null && state?.key === key ? state : null;
  const loading = key !== null && loaded === null;
  const questions = loaded?.questions ?? [];
  const error = loaded?.error ?? null;

  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  const runMutation = useCallback(
    async (action: string, success: string, fn: () => Promise<unknown>): Promise<boolean> => {
      if (!principal || !activeProjectId) {
        return false;
      }
      try {
        await fn();
        toast.success(success);
        reload();
        return true;
      } catch (err) {
        reportSurveyError(err, action);
        return false;
      }
    },
    [principal, activeProjectId, reload],
  );

  const createQuestion = useCallback(
    (input: CreateSurveyQuestionInput) =>
      runMutation('add survey questions', 'Project question added.', () =>
        repository.createProjectSurveyQuestion(principal!, activeProjectId!, input),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  const updateQuestion = useCallback(
    (questionId: string, input: UpdateSurveyQuestionInput) =>
      runMutation('update survey questions', 'Project question updated.', () =>
        repository.updateProjectSurveyQuestion(principal!, activeProjectId!, questionId, input),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  const deleteQuestion = useCallback(
    (questionId: string) =>
      runMutation('delete survey questions', 'Project question deleted.', () =>
        repository.deleteProjectSurveyQuestion(principal!, activeProjectId!, questionId),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  const reorderQuestion = useCallback(
    async (
      sectionQuestions: readonly SurveyQuestion[],
      questionId: string,
      direction: 'up' | 'down',
    ): Promise<boolean> => {
      if (!principal || !activeProjectId) {
        return false;
      }
      const updates = computeReorderedOrders(
        sectionQuestions,
        questionId,
        direction,
        (q) => q.projectId === activeProjectId,
      );
      if (!updates) {
        return false;
      }
      return runMutation('reorder survey questions', 'Question order updated.', async () => {
        for (const item of updates) {
          await repository.updateProjectSurveyQuestion(principal, activeProjectId, item.id, {
            order: item.order,
          });
        }
      });
    },
    [principal, activeProjectId, repository, runMutation],
  );

  return {
    questions,
    loading,
    error,
    reload,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    reorderQuestion,
  };
}
