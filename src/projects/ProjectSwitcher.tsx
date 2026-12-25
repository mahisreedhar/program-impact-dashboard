import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { SELECT_CONTROL_CLASSES } from '../components/SelectField';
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
      <div className="relative">
        <select
          id={selectId}
          value={activeProjectId ?? ''}
          onChange={(e) => setActiveProject(e.target.value || null)}
          className={SELECT_CONTROL_CLASSES}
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
        <ChevronDown
          className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
