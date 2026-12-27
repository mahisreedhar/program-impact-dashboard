import { useEffect, useMemo, useState } from 'react';
import { useAuth, usePermissions } from '../auth';
import type { Measurement, Participant, Project, Visit } from '../domain';
import { useProjects } from '../projects';
import { buildParticipantRows, type ParticipantSummaryRow } from './participantUtils';

interface LoadedParticipantsState {
  key: string;
  participants: Participant[];
  visits: Visit[];
  measurements: Measurement[];
  error: string | null;
}

export interface UseParticipantsDataResult {
  accessibleProjects: readonly Project[];
  rows: readonly ParticipantSummaryRow[];
  loading: boolean;
  error: string | null;
}

/**
 * Loads participants, visits, and measurements for the active project when the principal can
 * read it with `view_data`, exclusively through the Repository interface.
 */
export function useParticipantsData(): UseParticipantsDataResult {
  const { principal } = useAuth();
  const { hasProjectPermission } = usePermissions();
  const {
    repository,
    projects,
    activeProject,
    loading: projectsLoading,
    error: projectsError,
  } = useProjects();
  const [state, setState] = useState<LoadedParticipantsState | null>(null);

  const accessibleProjects = useMemo(() => {
    if (!principal) {
      return [] as Project[];
    }
    return projects.filter((p) => hasProjectPermission(p.id, 'view_data'));
  }, [principal, projects, hasProjectPermission]);

  const targetProjects = useMemo(() => {
    if (!activeProject) {
      return [] as Project[];
    }
    return accessibleProjects.filter((p) => p.id === activeProject.id);
  }, [activeProject, accessibleProjects]);

  const projectIdsKey = targetProjects.map((p) => p.id).join(',');
  const loadKey =
    principal && !projectsLoading && !projectsError ? `${principal.id}:${projectIdsKey}` : null;

  useEffect(() => {
    if (!principal || loadKey === null) {
      return;
    }

    if (targetProjects.length === 0) {
      return;
    }

    let cancelled = false;
    Promise.all(
      targetProjects.map(async (project) => {
        const [participants, visits, measurements] = await Promise.all([
          repository.listParticipants(principal, project.id),
          repository.listVisits(principal, project.id),
          repository.listMeasurements(principal, project.id),
        ]);
        return { participants, visits, measurements };
      }),
    )
      .then((bundles) => {
        if (cancelled) {
          return;
        }
        setState({
          key: loadKey,
          participants: bundles.flatMap((b) => b.participants),
          visits: bundles.flatMap((b) => b.visits),
          measurements: bundles.flatMap((b) => b.measurements),
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Unable to load participants.';
        setState({
          key: loadKey,
          participants: [],
          visits: [],
          measurements: [],
          error: message,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [repository, principal, targetProjects, loadKey]);

  const emptyProjects = loadKey !== null && targetProjects.length === 0;
  const loaded = loadKey !== null && state?.key === loadKey ? state : null;
  const loading = projectsLoading || (loadKey !== null && !emptyProjects && loaded === null);
  const error = projectsError ?? loaded?.error ?? null;

  const rows = useMemo(() => {
    if (!loaded || error) {
      return [] as ParticipantSummaryRow[];
    }
    return buildParticipantRows(
      targetProjects,
      loaded.participants,
      loaded.visits,
      loaded.measurements,
    );
  }, [targetProjects, loaded, error]);

  return {
    accessibleProjects,
    rows,
    loading,
    error,
  };
}
