import { useMemo } from 'react';
import { CustomSelect } from '../components/CustomSelect';
import { useProjects } from './useProjects';

/**
 * Dropdown for switching the active project; renders nothing unless several projects are visible.
 */
export function ProjectSwitcher() {
  const { projects, activeProjectId, setActiveProject } = useProjects();

  const options = useMemo(() => projects.map((p) => ({ value: p.id, label: p.name })), [projects]);

  if (projects.length < 2) {
    return null;
  }

  return (
    <CustomSelect
      label="Switch project"
      labelLayout="inline"
      value={activeProjectId ?? ''}
      options={options}
      placeholder="Select a project…"
      onChange={(value) => setActiveProject(value || null)}
      buttonClassName="flex h-10 w-56 items-center justify-between gap-2 rounded-lg border border-stone-300 bg-white px-3 text-left text-sm text-stone-900 transition-colors hover:border-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
      menuAlign="right"
    />
  );
}
