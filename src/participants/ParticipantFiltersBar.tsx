import { Download, Search, X } from 'lucide-react';
import { useId } from 'react';
import { SelectField } from '../components/SelectField';
import type { Project, Sex } from '../domain';
import type { GrowthStatus } from '../utils/growthScore';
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

const STATUS_OPTIONS: readonly GrowthStatus[] = [
  'Severe',
  'Moderate',
  'At Risk',
  'Normal',
  'Pending',
];

const PHASE_OPTIONS: ReadonlyArray<{ value: ParticipantPhaseStatus; label: string }> = [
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

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor={searchId} className="mb-1.5 block text-xs font-medium text-slate-700">
            Search alias or site
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Participant 101 or SITE-A1"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <SelectField
          id={projectId}
          label="Project"
          value={filters.projectId}
          onChange={(e) => onChangeFilters({ ...filters, projectId: e.target.value })}
        >
          {accessibleProjects.length > 1 && <option value="all">All accessible projects</option>}
          {accessibleProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={sexId}
          label="Sex"
          value={filters.sex}
          onChange={(e) => onChangeFilters({ ...filters, sex: e.target.value as 'all' | Sex })}
        >
          <option value="all">All</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </SelectField>

        <SelectField
          id={statusId}
          label="Status"
          value={filters.status}
          onChange={(e) =>
            onChangeFilters({ ...filters, status: e.target.value as 'all' | GrowthStatus })
          }
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={phaseId}
          label="Phase"
          value={filters.phase}
          onChange={(e) =>
            onChangeFilters({
              ...filters,
              phase: e.target.value as 'all' | ParticipantPhaseStatus,
            })
          }
        >
          <option value="all">All phases</option>
          {PHASE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <p className="text-xs text-slate-600">
          Showing <span className="font-medium text-slate-900">{filteredCount}</span> of{' '}
          <span className="font-medium text-slate-900">{totalCount}</span> participants
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filters
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={filteredCount === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-indigo-600 bg-indigo-600 px-3 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
