import { useId } from 'react';
import { useProjects } from './useProjects';

/**
 * Dropdown for switching the active project; renders nothing unless several projects are visible.
 */
export function ProjectSwitcher() {
  const { projects, activeProjectId, setActiveProject } = useProjects();
  const selectId = useId();

  if (projects.length < 2) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={selectId} className="text-sm text-slate-600">
        Switch project
      </label>
      <select
        id={selectId}
        value={activeProjectId ?? ''}
        onChange={(e) => setActiveProject(e.target.value || null)}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900"
      >
        <option value="" disabled>
          Select a project…
        </option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
