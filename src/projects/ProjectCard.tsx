import { CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { PermissionGuard } from '../auth';
import type { Project } from '../domain';
import { formatRate } from '../overview/overviewMetrics';
import type { MetricsEntry } from '../overview/useProjectMetrics';

interface ProjectCardProps {
  project: Project;
  active: boolean;
  /** undefined while loading */
  entry: MetricsEntry | undefined;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function Progress({ label, completed, rate }: { label: string; completed: number; rate: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600">
        <span>{label}</span>
        <span>
          {completed} · {formatRate(rate)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} completion`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(rate * 100)}
        className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full bg-indigo-600" style={{ width: `${Math.round(rate * 100)}%` }} />
      </div>
    </div>
  );
}

/**
 * Card summarising one project with open/edit/delete actions gated by permission.
 */
export function ProjectCard({
  project,
  active,
  entry,
  onOpen,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const metrics = entry && 'metrics' in entry ? entry.metrics : undefined;

  return (
    <li
      aria-label={project.name}
      className={`flex flex-col rounded-xl border bg-white p-4 shadow-sm ${
        active ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-slate-900">{project.name}</h2>
          <p className="text-xs text-slate-500">
            {project.code} · {project.siteCodes.join(', ') || 'No sites'}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
          {project.status}
        </span>
      </div>

      <div className="mt-4 flex-1 space-y-3">
        {metrics ? (
          <>
            <p className="text-sm text-slate-700">
              <span className="font-semibold text-slate-900">{metrics.totalParticipants}</span>{' '}
              participants
            </p>
            <Progress label="Baseline" {...metrics.baseline} />
            <Progress label="Endline" {...metrics.endline} />
          </>
        ) : entry ? (
          <p className="text-sm text-slate-500">Participant data unavailable for your role.</p>
        ) : (
          <p className="text-sm text-slate-500">Loading progress…</p>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        {active ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Open active project ${project.name}`}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Active
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Open project ${project.name}`}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Open Project
          </button>
        )}
        <PermissionGuard projectId={project.id} projectPermission="configure">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit project ${project.name}`}
            className="ml-auto rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
        </PermissionGuard>
        <PermissionGuard requireSuperuser>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete project ${project.name}`}
            className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </PermissionGuard>
      </div>
    </li>
  );
}
