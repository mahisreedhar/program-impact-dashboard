import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { PermissionGuard } from '../auth';
import type { Project } from '../domain';
import { useProjectMetrics } from '../overview/useProjectMetrics';
import { ConfirmDeleteDialog } from '../projects/ConfirmDeleteDialog';
import { ProjectCard } from '../projects/ProjectCard';
import { ProjectFormDialog } from '../projects/ProjectFormDialog';
import { useProjectActions } from '../projects/useProjectActions';
import { useProjects } from '../projects';

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; project: Project }
  | { kind: 'delete'; project: Project }
  | null;

/**
 * Lists every project the active principal can view, with open/create/edit/delete actions.
 */
export function ProjectsPage() {
  const { repository, projects, activeProjectId, loading, error, setActiveProject } = useProjects();
  const { createProject, updateProject, deleteProject } = useProjectActions();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<DialogState>(null);

  const projectIds = useMemo(() => projects.map((p) => p.id), [projects]);
  const { entries } = useProjectMetrics(repository, projectIds);

  const close = (): void => setDialog(null);

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading projects…
      </div>
    );
  } else if (error) {
    body = (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        Unable to load projects: {error}
      </div>
    );
  } else if (projects.length === 0) {
    body = (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">No projects to show</p>
        <p className="mt-1 text-sm text-stone-600">
          Your current role has no accessible projects, or all projects have been deleted.
        </p>
      </div>
    );
  } else {
    body = (
      <ul aria-label="Projects" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            active={project.id === activeProjectId}
            entry={entries[project.id]}
            onOpen={() => {
              setActiveProject(project.id);
              navigate('/overview');
            }}
            onEdit={() => setDialog({ kind: 'edit', project })}
            onDelete={() => setDialog({ kind: 'delete', project })}
          />
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="projects-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="projects-heading" className="text-2xl font-semibold text-stone-900">
            Projects
          </h1>
          <p className="mt-1 text-sm text-stone-600">Choose the project you want to work in.</p>
        </div>
        <PermissionGuard requireSuperuser>
          <button
            type="button"
            onClick={() => setDialog({ kind: 'create' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Project
          </button>
        </PermissionGuard>
      </div>
      {body}

      {dialog?.kind === 'create' && <ProjectFormDialog onSubmit={createProject} onClose={close} />}
      {dialog?.kind === 'edit' && (
        <ProjectFormDialog
          project={dialog.project}
          onSubmit={(input) => updateProject(dialog.project.id, input)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDeleteDialog
          project={dialog.project}
          onConfirm={() => deleteProject(dialog.project.id)}
          onClose={close}
        />
      )}
    </section>
  );
}
