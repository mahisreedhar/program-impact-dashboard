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
 * Loads participants, visits, and measurements for all projects the active principal can read
 * with `view_data`, exclusively through the Repository interface.
 */
export function useParticipantsData(): UseParticipantsDataResult {
  const { principal } = useAuth();
  const { hasProjectPermission } = usePermissions();
  const { repository, projects, loading: projectsLoading, error: projectsError } = useProjects();
  const [state, setState] = useState<LoadedParticipantsState | null>(null);

  const accessibleProjects = useMemo(() => {
    if (!principal) {
      return [] as Project[];
    }
    return projects.filter((p) => hasProjectPermission(p.id, 'view_data'));
  }, [principal, projects, hasProjectPermission]);

  const projectIdsKey = accessibleProjects.map((p) => p.id).join(',');
  const loadKey =
    principal && !projectsLoading && !projectsError ? `${principal.id}:${projectIdsKey}` : null;

  useEffect(() => {
    if (!principal || loadKey === null) {
      return;
    }

    if (accessibleProjects.length === 0) {
      return;
    }

    let cancelled = false;
    Promise.all(
      accessibleProjects.map(async (project) => {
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
  }, [repository, principal, accessibleProjects, loadKey]);

  const emptyProjects = loadKey !== null && accessibleProjects.length === 0;
  const loaded = loadKey !== null && state?.key === loadKey ? state : null;
  const loading = projectsLoading || (loadKey !== null && !emptyProjects && loaded === null);
  const error = projectsError ?? loaded?.error ?? null;

  const rows = useMemo(() => {
    if (!loaded || error) {
      return [] as ParticipantSummaryRow[];
    }
    return buildParticipantRows(
      accessibleProjects,
      loaded.participants,
      loaded.visits,
      loaded.measurements,
    );
  }, [accessibleProjects, loaded, error]);

  return {
    accessibleProjects,
    rows,
    loading,
    error,
  };
}
