import { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import type { Repository } from '../repositories';
import { buildProjectAnalytics, type ProjectAnalyticsSummary } from './analyticsMetrics';

interface LoadedAnalytics {
  key: string;
  analytics: ProjectAnalyticsSummary | null;
  error: string | null;
}

export interface ProjectAnalyticsState {
  loading: boolean;
  analytics: ProjectAnalyticsSummary | null;
  error: string | null;
}

/**
 * Loads the active project's analytics snapshot via Repository as the active principal
 * and computes pure cohort metrics.
 */
export function useProjectAnalytics(
  repository: Repository,
  projectId: string | null,
): ProjectAnalyticsState {
  const { principal } = useAuth();
  const [loaded, setLoaded] = useState<LoadedAnalytics | null>(null);
  const key = principal && projectId ? `${principal.id}|${projectId}` : null;

  useEffect(() => {
    if (!principal || !projectId || key === null) {
      return;
    }
    let cancelled = false;

    repository
      .getProjectAnalyticsSnapshot(principal, projectId)
      .then((snapshot) => {
        if (!cancelled) {
          setLoaded({
            key,
            analytics: buildProjectAnalytics(snapshot),
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unable to load analytics data.';
          setLoaded({ key, analytics: null, error: message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [repository, principal, projectId, key]);

  if (key === null) {
    return { loading: false, analytics: null, error: null };
  }
  if (loaded?.key !== key) {
    return { loading: true, analytics: null, error: null };
  }
  return { loading: false, analytics: loaded.analytics, error: loaded.error };
}
