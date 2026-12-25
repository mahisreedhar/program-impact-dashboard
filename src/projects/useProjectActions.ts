import { useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../auth';
import { ForbiddenError } from '../domain';
import type { CreateProjectInput, UpdateProjectInput } from '../repositories';
import { useProjects } from './useProjects';

function reportError(err: unknown, action: string): void {
  if (err instanceof ForbiddenError) {
    toast.error(`Permission denied: you cannot ${action} with your current role.`);
    return;
  }
  toast.error(err instanceof Error ? err.message : `Unable to ${action}.`);
}

export interface ProjectActions {
  createProject: (input: CreateProjectInput) => Promise<boolean>;
  updateProject: (projectId: string, input: UpdateProjectInput) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<boolean>;
}

/**
 * Project mutations through the repository as the active principal. Repository errors
 * (including ForbiddenError) surface as toasts; each action resolves to true on success.
 */
export function useProjectActions(): ProjectActions {
  const { principal } = useAuth();
  const { repository, refreshProjects } = useProjects();

  const run = useCallback(
    async (action: string, success: string, fn: () => Promise<unknown>): Promise<boolean> => {
      if (!principal) {
        return false;
      }
      try {
        await fn();
        toast.success(success);
        refreshProjects();
        return true;
      } catch (err) {
        reportError(err, action);
        return false;
      }
    },
    [principal, refreshProjects],
  );

  const createProject = useCallback(
    (input: CreateProjectInput) =>
      run('create projects', 'Project created.', () => repository.createProject(principal!, input)),
    [run, repository, principal],
  );
  const updateProject = useCallback(
    (projectId: string, input: UpdateProjectInput) =>
      run('edit this project', 'Project updated.', () =>
        repository.updateProject(principal!, projectId, input),
      ),
    [run, repository, principal],
  );
  const deleteProject = useCallback(
    (projectId: string) =>
      run('delete this project', 'Project deleted.', () =>
        repository.deleteProject(principal!, projectId),
      ),
    [run, repository, principal],
  );

  return { createProject, updateProject, deleteProject };
}
