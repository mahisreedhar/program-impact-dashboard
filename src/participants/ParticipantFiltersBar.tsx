import { Download, Search, X } from 'lucide-react';
import { useId, useMemo } from 'react';
import { CustomSelect, type CustomSelectOption } from '../components/CustomSelect';
import { StatusMultiSelect } from '../components/StatusMultiSelect';
import type { Project, Sex } from '../domain';
import type { ParticipantFilterCriteria, ParticipantPhaseStatus } from './participantUtils';

interface ParticipantFiltersBarProps {
  filters: ParticipantFilterCriteria;
  accessibleProjects: readonly Project[];
  filteredCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onChangeFilters: (next: ParticipantFilterCriteria) => void;
  onResetFilters: () => void;
  onExportCsv: () => void;
}

const SEX_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'all', label: 'All' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

const PHASE_OPTIONS: readonly CustomSelectOption[] = [
  { value: 'all', label: 'All phases' },
  { value: 'both', label: 'Both (Baseline & Endline)' },
  { value: 'baseline', label: 'Baseline only' },
  { value: 'endline', label: 'Endline only' },
  { value: 'pending', label: 'Pending' },
];

/**
 * Search, multi-facet filter bar, and CSV export action for the Participants directory.
 */
export function ParticipantFiltersBar({
  filters,
  accessibleProjects,
  filteredCount,
  totalCount,
  hasActiveFilters,
  onChangeFilters,
  onResetFilters,
  onExportCsv,
}: ParticipantFiltersBarProps) {
  const searchId = useId();
  const projectId = useId();
  const sexId = useId();
  const statusId = useId();
  const phaseId = useId();

  const projectOptions = useMemo<CustomSelectOption[]>(() => {
    const items: CustomSelectOption[] = [];
    if (accessibleProjects.length > 1) {
      items.push({ value: 'all', label: 'All accessible projects' });
    }
    for (const project of accessibleProjects) {
      items.push({ value: project.id, label: project.name });
    }
    return items;
  }, [accessibleProjects]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor={searchId} className="mb-1.5 block text-xs font-medium text-stone-700">
            Search alias or site
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Participant 101 or SITE-A1"
              className="h-10 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>
        </div>

        <CustomSelect
          id={projectId}
          label="Project"
          value={filters.projectId}
          options={projectOptions}
          onChange={(value) => onChangeFilters({ ...filters, projectId: value })}
        />

        <CustomSelect
          id={sexId}
          label="Sex"
          value={filters.sex}
          options={SEX_OPTIONS}
          onChange={(value) => onChangeFilters({ ...filters, sex: value as 'all' | Sex })}
        />

        <StatusMultiSelect
          id={statusId}
          label="Status"
          selected={filters.statuses}
          onChange={(statuses) => onChangeFilters({ ...filters, statuses })}
        />

        <CustomSelect
          id={phaseId}
          label="Phase"
          value={filters.phase}
          options={PHASE_OPTIONS}
          onChange={(value) =>
            onChangeFilters({
              ...filters,
              phase: value as 'all' | ParticipantPhaseStatus,
            })
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
        <p className="text-xs text-stone-600">
          Showing <span className="font-medium text-stone-900">{filteredCount}</span> of{' '}
          <span className="font-medium text-stone-900">{totalCount}</span> participants
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={filteredCount === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-800 bg-emerald-800 px-3 text-sm font-medium text-white hover:bg-emerald-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
