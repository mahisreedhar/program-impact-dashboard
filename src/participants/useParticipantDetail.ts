import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth, usePermissions } from '../auth';
import {
  ForbiddenError,
  NotFoundError,
  type Measurement,
  type Participant,
  type Project,
  type SurveyAnswer,
  type SurveyAnswerValue,
  type SurveyQuestion,
  type Visit,
} from '../domain';
import { useProjects } from '../projects';
import { buildParticipantPhaseDetail, type PhaseVisitDetail } from './participantUtils';

export type ParticipantDetailErrorKind = 'not_found' | 'forbidden' | 'error';

interface DetailBundle {
  key: string;
  project: Project;
  participant: Participant;
  visits: Visit[];
  measurements: Measurement[];
  questions: SurveyQuestion[];
  answers: SurveyAnswer[];
}

interface DetailFailure {
  key: string;
  kind: ParticipantDetailErrorKind;
  message: string;
}

export interface UseParticipantDetailResult {
  loading: boolean;
  errorKind: ParticipantDetailErrorKind | null;
  errorMessage: string | null;
  project: Project | null;
  participant: Participant | null;
  visits: readonly Visit[];
  baseline: PhaseVisitDetail | null;
  endline: PhaseVisitDetail | null;
  overallStatus: PhaseVisitDetail['scores']['status'] | null;
  questions: readonly SurveyQuestion[];
  answers: readonly SurveyAnswer[];
  saveSurveyAnswer: (input: {
    visitId: string;
    questionId: string;
    value: SurveyAnswerValue;
  }) => Promise<SurveyAnswer>;
}

/**
 * Loads a single participant's profile, visits, measurements, and survey Q&A
 * exclusively via Repository, surfacing NotFoundError and ForbiddenError states cleanly.
 */
export function useParticipantDetail(
  participantId: string | undefined,
): UseParticipantDetailResult {
  const { principal } = useAuth();
  const { hasProjectPermission } = usePermissions();
  const {
    repository,
    projects,
    activeProjectId,
    loading: projectsLoading,
    error: projectsError,
  } = useProjects();

  const [bundle, setBundle] = useState<DetailBundle | null>(null);
  const [failure, setFailure] = useState<DetailFailure | null>(null);

  const orderedCandidates = useMemo(() => {
    if (!principal) {
      return [] as Project[];
    }
    const permitted = projects.filter((p) => hasProjectPermission(p.id, 'view_data'));
    if (!activeProjectId) {
      return permitted;
    }
    return [...permitted].sort((a, b) =>
      a.id === activeProjectId ? -1 : b.id === activeProjectId ? 1 : 0,
    );
  }, [principal, projects, activeProjectId, hasProjectPermission]);

  const candidateKey = orderedCandidates.map((p) => p.id).join(',');
  const loadKey =
    principal && participantId && !projectsLoading && !projectsError
      ? `${principal.id}:${participantId}:${candidateKey}`
      : null;

  useEffect(() => {
    if (!principal || !participantId || loadKey === null) {
      return;
    }

    let cancelled = false;

    async function load() {
      if (!principal || !participantId || loadKey === null) {
        return;
      }

      if (orderedCandidates.length === 0) {
        if (!cancelled) {
          setFailure({
            key: loadKey,
            kind: 'forbidden',
            message: 'Your active role does not have view_data permission on any project.',
          });
        }
        return;
      }

      let forbiddenError: ForbiddenError | null = null;

      for (const project of orderedCandidates) {
        try {
          const participant = await repository.getParticipant(principal, project.id, participantId);
          const [visits, measurements, questions, answers] = await Promise.all([
            repository.listVisits(principal, project.id, { participantId }),
            repository.listMeasurements(principal, project.id, { participantId }),
            repository.listProjectSurveyQuestions(principal, project.id),
            repository.listSurveyAnswers(principal, project.id, { participantId }),
          ]);

          if (!cancelled) {
            setFailure(null);
            setBundle({
              key: loadKey,
              project,
              participant,
              visits,
              measurements,
              questions,
              answers,
            });
          }
          return;
        } catch (err: unknown) {
          if (err instanceof NotFoundError) {
            continue;
          }
          if (err instanceof ForbiddenError) {
            forbiddenError = err;
            continue;
          }
          if (!cancelled) {
            setBundle(null);
            setFailure({
              key: loadKey,
              kind: 'error',
              message: err instanceof Error ? err.message : 'Unable to load participant.',
            });
          }
          return;
        }
      }

      if (!cancelled) {
        setBundle(null);
        if (forbiddenError) {
          setFailure({
            key: loadKey,
            kind: 'forbidden',
            message: forbiddenError.message,
          });
        } else {
          setFailure({
            key: loadKey,
            kind: 'not_found',
            message: `Participant '${participantId}' was not found in your accessible projects.`,
          });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [repository, principal, participantId, orderedCandidates, loadKey]);

  const activeBundle = loadKey !== null && bundle?.key === loadKey ? bundle : null;
  const activeFailure = loadKey !== null && failure?.key === loadKey ? failure : null;

  const missingId = !projectsLoading && !projectsError && !participantId;
  const loading =
    projectsLoading || (loadKey !== null && activeBundle === null && activeFailure === null);

  const errorKind: ParticipantDetailErrorKind | null = projectsError
    ? 'error'
    : missingId
      ? 'not_found'
      : (activeFailure?.kind ?? null);

  const errorMessage: string | null = projectsError
    ? projectsError
    : missingId
      ? 'Participant identifier is missing.'
      : (activeFailure?.message ?? null);

  const baseline = useMemo(() => {
    if (!activeBundle) {
      return null;
    }
    return buildParticipantPhaseDetail(
      activeBundle.participant,
      activeBundle.visits,
      activeBundle.measurements,
      'baseline',
    );
  }, [activeBundle]);

  const endline = useMemo(() => {
    if (!activeBundle) {
      return null;
    }
    return buildParticipantPhaseDetail(
      activeBundle.participant,
      activeBundle.visits,
      activeBundle.measurements,
      'endline',
    );
  }, [activeBundle]);

  const overallStatus = useMemo(() => {
    if (!baseline || !endline) {
      return null;
    }
    if (endline.measurement) {
      return endline.scores.status;
    }
    if (baseline.measurement) {
      return baseline.scores.status;
    }
    return 'Pending';
  }, [baseline, endline]);

  const saveSurveyAnswer = useCallback(
    async (input: { visitId: string; questionId: string; value: SurveyAnswerValue }) => {
      if (!principal || !activeBundle) {
        throw new Error('Participant context is not loaded.');
      }
      const saved = await repository.saveSurveyAnswer(principal, activeBundle.project.id, {
        visitId: input.visitId,
        participantId: activeBundle.participant.id,
        questionId: input.questionId,
        value: input.value,
      });

      setBundle((prev) => {
        if (!prev || prev.key !== loadKey) {
          return prev;
        }
        const existingIndex = prev.answers.findIndex(
          (a) => a.visitId === saved.visitId && a.questionId === saved.questionId,
        );
        const nextAnswers = [...prev.answers];
        if (existingIndex !== -1) {
          nextAnswers[existingIndex] = saved;
        } else {
          nextAnswers.push(saved);
        }
        return { ...prev, answers: nextAnswers };
      });

      return saved;
    },
    [principal, activeBundle, repository, loadKey],
  );

  return {
    loading,
    errorKind,
    errorMessage,
    project: activeBundle?.project ?? null,
    participant: activeBundle?.participant ?? null,
    visits: activeBundle?.visits ?? [],
    baseline,
    endline,
    overallStatus,
    questions: activeBundle?.questions ?? [],
    answers: activeBundle?.answers ?? [],
    saveSurveyAnswer,
  };
}
