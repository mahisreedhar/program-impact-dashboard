import { createContext } from 'react';
import type { Project } from '../domain';
import type { Repository } from '../repositories';

export interface ProjectContextValue {
  repository: Repository;
  projects: readonly Project[];
  activeProjectId: string | null;
  activeProject: Project | null;
  loading: boolean;
  error: string | null;
  setActiveProject: (projectId: string | null) => void;
  refreshProjects: () => void;
}

export const ProjectContext = createContext<ProjectContextValue | null>(null);
