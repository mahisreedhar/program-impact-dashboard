import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth';
import type { Project } from '../domain';
import { LocalStorageRepository, type Repository } from '../repositories';
import { ProjectContext, type ProjectContextValue } from './projectContextDef';
import {
  clearStoredActiveProjectId,
  readStoredActiveProjectId,
  writeStoredActiveProjectId,
} from './projectStorage';

export interface ProjectProviderProps {
  children: ReactNode;
  /** Optional repository override (used by tests); defaults to a LocalStorageRepository. */
  repository?: Repository;
}

interface LoadResult {
  key: string;
  projects: Project[];
  error: string | null;
}

interface Selection {
  principalId: string;
  projectId: string | null;
}

const NO_PROJECTS: readonly Project[] = [];

/**
 * Shares the repository and the projects visible to the active principal, and tracks the
 * active project. Reloads whenever the principal changes; selections are scoped to the
 * principal that made them, so switching roles resets an inaccessible selection.
 */
export function ProjectProvider({
  children,
  repository: repositoryOverride,
}: ProjectProviderProps) {
  const { principal } = useAuth();
  const [repository] = useState<Repository>(
    () => repositoryOverride ?? new LocalStorageRepository(),
  );
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [selection, setSelection] = useState<Selection | null>(() => {
    if (!principal) {
      return null;
    }
    const storedProjectId = readStoredActiveProjectId();
    return storedProjectId ? { principalId: principal.id, projectId: storedProjectId } : null;
  });

  // Drop selections made under a different principal (adjusting state during render).
  if (selection && selection.principalId !== principal?.id) {
    setSelection(null);
  }

  const key = principal ? `${principal.id}:${reloadToken}` : null;

  useEffect(() => {
    if (!principal || key === null) {
      clearStoredActiveProjectId();
      return;
    }
    let cancelled = false;
    repository
      .listProjects(principal)
      .then((projects) => {
        if (!cancelled) {
          setResult({ key, projects, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unable to load projects.';
          setResult({ key, projects: [], error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository, principal, key]);

  const loaded = key !== null && result?.key === key ? result : null;
  const loading = principal !== null && loaded === null;
  const projects = loaded?.projects ?? NO_PROJECTS;
  const error = loaded?.error ?? null;

  const selectedId =
    selection && selection.principalId === principal?.id ? selection.projectId : null;
  const activeProject =
    projects.find((p) => p.id === selectedId) ?? (projects.length === 1 ? projects[0]! : null);
  const activeProjectId = activeProject?.id ?? null;

  useEffect(() => {
    if (!principal || loading) {
      return;
    }
    if (selectedId && !projects.some((p) => p.id === selectedId)) {
      clearStoredActiveProjectId();
    } else if (selection && selection.principalId === principal.id) {
      writeStoredActiveProjectId(selection.projectId);
    } else if (selection === null) {
      clearStoredActiveProjectId();
    }
  }, [principal, loading, projects, selectedId, selection]);

  const setActiveProject = useCallback(
    (projectId: string | null) => {
      if (principal) {
        setSelection({ principalId: principal.id, projectId });
        writeStoredActiveProjectId(projectId);
      }
    },
    [principal],
  );

  const refreshProjects = useCallback(() => setReloadToken((t) => t + 1), []);

  const value = useMemo<ProjectContextValue>(
    () => ({
      repository,
      projects,
      activeProjectId,
      activeProject,
      loading,
      error,
      setActiveProject,
      refreshProjects,
    }),
    [
      repository,
      projects,
      activeProjectId,
      activeProject,
      loading,
      error,
      setActiveProject,
      refreshProjects,
    ],
  );

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}
