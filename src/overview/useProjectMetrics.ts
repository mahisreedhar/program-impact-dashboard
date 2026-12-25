import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import type { Principal } from '../domain';
import type { Repository } from '../repositories';
import { computeOverviewMetrics, type OverviewMetrics } from './overviewMetrics';

export type MetricsEntry = { metrics: OverviewMetrics; error?: undefined } | { error: string };

interface Loaded {
  key: string;
  entries: Record<string, MetricsEntry>;
}

async function loadEntry(
  repository: Repository,
  principal: Principal,
  projectId: string,
): Promise<MetricsEntry> {
  try {
    const [participants, visits, sessions] = await Promise.all([
      repository.listParticipants(principal, projectId),
      repository.listVisits(principal, projectId),
      repository.listGroupSessions(principal, projectId),
    ]);
    return { metrics: computeOverviewMetrics(participants, visits, sessions) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to load project data.' };
  }
}

export interface ProjectMetricsState {
  loading: boolean;
  entries: Readonly<Record<string, MetricsEntry>>;
}

const NO_ENTRIES: Readonly<Record<string, MetricsEntry>> = {};

/**
 * Loads overview metrics for the given projects through the repository as the active principal.
 * Per-project failures (e.g. missing view_data permission) are captured per entry.
 */
export function useProjectMetrics(
  repository: Repository,
  projectIds: readonly string[],
): ProjectMetricsState {
  const { principal } = useAuth();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = principal && projectIds.length > 0 ? `${principal.id}|${projectIds.join(',')}` : null;

  useEffect(() => {
    if (!principal || key === null) {
      return;
    }
    let cancelled = false;
    Promise.all(
      projectIds.map(async (id) => [id, await loadEntry(repository, principal, id)] as const),
    ).then((pairs) => {
      if (!cancelled) {
        setLoaded({ key, entries: Object.fromEntries(pairs) });
      }
    });
    return () => {
      cancelled = true;
    };
    // projectIds is represented by `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository, principal, key]);

  if (key === null) {
    return { loading: false, entries: NO_ENTRIES };
  }
  const ready = loaded?.key === key;
  return { loading: !ready, entries: ready ? loaded.entries : NO_ENTRIES };
}
