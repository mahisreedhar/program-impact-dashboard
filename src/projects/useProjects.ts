import { useContext } from 'react';
import { ProjectContext, type ProjectContextValue } from './projectContextDef';

/**
 * Returns the project context or throws if used outside ProjectProvider.
 */
export function useProjects(): ProjectContextValue {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error('useProjects must be used within a ProjectProvider.');
  }
  return ctx;
}
