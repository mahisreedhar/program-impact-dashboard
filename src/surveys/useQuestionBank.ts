import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth, usePermissions } from '../auth';
import { ForbiddenError, type SurveyQuestion } from '../domain';
import { useProjects } from '../projects';
import type { CreateSurveyQuestionInput, UpdateSurveyQuestionInput } from '../repositories';

function reportBankError(err: unknown, action: string): void {
  if (err instanceof ForbiddenError) {
    toast.error(`Permission denied: you cannot ${action} with your current role.`);
    return;
  }
  toast.error(err instanceof Error ? err.message : `Unable to ${action}.`);
}

export interface QuestionBankState {
  canManageBank: boolean;
  questions: SurveyQuestion[];
  loading: boolean;
  error: string | null;
  reload: () => void;
  createQuestion: (input: CreateSurveyQuestionInput) => Promise<boolean>;
  updateQuestion: (questionId: string, input: UpdateSurveyQuestionInput) => Promise<boolean>;
  deleteQuestion: (questionId: string) => Promise<boolean>;
}

/**
 * Manages global reusable Question Bank entries through the Repository interface.
 */
export function useQuestionBank(): QuestionBankState {
  const { principal } = useAuth();
  const { hasGlobalPermission } = usePermissions();
  const { repository } = useProjects();
  const canManageBank = hasGlobalPermission('manage_question_bank');

  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<{
    key: string;
    questions: SurveyQuestion[];
    error: string | null;
  } | null>(null);

  const key = principal && canManageBank ? `${principal.id}:${reloadToken}` : null;

  useEffect(() => {
    if (!principal || !canManageBank || key === null) {
      return;
    }
    let cancelled = false;
    repository
      .listGlobalSurveyQuestions(principal)
      .then((items) => {
        if (!cancelled) {
          const sorted = [...items].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
          setState({ key, questions: sorted, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Unable to load global question bank.';
          setState({ key, questions: [], error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository, principal, canManageBank, key]);

  const loaded = key !== null && state?.key === key ? state : null;
  const loading = key !== null && loaded === null;
  const questions = loaded?.questions ?? [];
  const error = loaded?.error ?? null;

  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  const runMutation = useCallback(
    async (action: string, success: string, fn: () => Promise<unknown>): Promise<boolean> => {
      if (!principal) {
        return false;
      }
      try {
        await fn();
        toast.success(success);
        reload();
        return true;
      } catch (err) {
        reportBankError(err, action);
        return false;
      }
    },
    [principal, reload],
  );

  const createQuestion = useCallback(
    (input: CreateSurveyQuestionInput) =>
      runMutation('add question bank items', 'Question added to bank.', () =>
        repository.createGlobalSurveyQuestion(principal!, input),
      ),
    [runMutation, repository, principal],
  );

  const updateQuestion = useCallback(
    (questionId: string, input: UpdateSurveyQuestionInput) =>
      runMutation('edit question bank items', 'Question updated.', () =>
        repository.updateGlobalSurveyQuestion(principal!, questionId, input),
      ),
    [runMutation, repository, principal],
  );

  const deleteQuestion = useCallback(
    (questionId: string) =>
      runMutation('delete question bank items', 'Question deleted.', () =>
        repository.deleteGlobalSurveyQuestion(principal!, questionId),
      ),
    [runMutation, repository, principal],
  );

  return {
    canManageBank,
    questions,
    loading,
    error,
    reload,
    createQuestion,
    updateQuestion,
    deleteQuestion,
  };
}
