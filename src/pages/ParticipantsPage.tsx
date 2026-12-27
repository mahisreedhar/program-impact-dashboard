import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth';
import { ParticipantFiltersBar } from '../participants/ParticipantFiltersBar';
import { ParticipantsTable } from '../participants/ParticipantsTable';
import {
  DEFAULT_PARTICIPANT_FILTERS,
  buildParticipantsCsv,
  filterParticipants,
  paginateItems,
  sortParticipants,
  type ParticipantFilterCriteria,
  type ParticipantSortKey,
  type SortDirection,
} from '../participants/participantUtils';
import { useParticipantsData } from '../participants/useParticipantsData';
import { useProjects } from '../projects';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';
import { downloadCsv } from '../utils/csvExport';

function StateMessage({
  title,
  children,
  role = 'status',
}: {
  title: string;
  children: React.ReactNode;
  role?: 'status' | 'alert';
}) {
  const isAlert = role === 'alert';
  return (
    <div
      role={role}
      className={`rounded-xl border p-8 text-center ${
        isAlert ? 'border-red-200 bg-red-50' : 'border-stone-200 bg-white'
      }`}
    >
      <p className={`font-medium ${isAlert ? 'text-red-900' : 'text-stone-900'}`}>{title}</p>
      <div className={`mt-1 text-sm ${isAlert ? 'text-red-800' : 'text-stone-600'}`}>
        {children}
      </div>
    </div>
  );
}

/**
 * Alias-only Participants directory with search, multi-facet filters, sorting, pagination,
 * and formula-injection-safe CSV export.
 */
export function ParticipantsPage() {
  const { principal } = useAuth();
  const { activeProjectId } = useProjects();
  const { accessibleProjects, rows, loading, error } = useParticipantsData();
  const navigate = useNavigate();

  const contextKey = `${principal?.id ?? ''}:${activeProjectId ?? 'all'}`;
  const defaultProjectFilter =
    activeProjectId && accessibleProjects.some((p) => p.id === activeProjectId)
      ? activeProjectId
      : accessibleProjects.length === 1
        ? accessibleProjects[0]!.id
        : 'all';

  const [filterState, setFilterState] = useState<{
    contextKey: string;
    filters: ParticipantFilterCriteria;
  }>({
    contextKey,
    filters: { ...DEFAULT_PARTICIPANT_FILTERS, projectId: defaultProjectFilter },
  });

  if (filterState.contextKey !== contextKey) {
    setFilterState({
      contextKey,
      filters: { ...DEFAULT_PARTICIPANT_FILTERS, projectId: defaultProjectFilter },
    });
  }

  const [sortKey, setSortKey] = useState<ParticipantSortKey>('alias');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const activeFilters = filterState.filters;

  const filteredRows = useMemo(
    () => filterParticipants(rows, activeFilters),
    [rows, activeFilters],
  );
  const sortedRows = useMemo(
    () => sortParticipants(filteredRows, sortKey, sortDirection),
    [filteredRows, sortKey, sortDirection],
  );
  const pagination = useMemo(
    () => paginateItems(sortedRows, page, pageSize),
    [sortedRows, page, pageSize],
  );

  const hasActiveFilters =
    activeFilters.search.trim() !== '' ||
    activeFilters.sex !== 'all' ||
    activeFilters.statuses.length > 0 ||
    activeFilters.phase !== 'all' ||
    (accessibleProjects.length > 1 && activeFilters.projectId !== 'all');

  const handleChangeFilters = (next: ParticipantFilterCriteria) => {
    setFilterState({ contextKey, filters: next });
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilterState({
      contextKey,
      filters: {
        ...DEFAULT_PARTICIPANT_FILTERS,
        projectId: accessibleProjects.length === 1 ? accessibleProjects[0]!.id : 'all',
      },
    });
    setPage(1);
  };

  const handleSort = (nextKey: ParticipantSortKey) => {
    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDirection(nextKey === 'status' || nextKey === 'latestVisitDate' ? 'desc' : 'asc');
    }
    setPage(1);
  };

  const handleExportCsv = () => {
    const csv = buildParticipantsCsv(sortedRows);
    const projectSlug =
      activeFilters.projectId === 'all'
        ? 'all-projects'
        : (accessibleProjects.find((p) => p.id === activeFilters.projectId)?.code.toLowerCase() ??
          activeFilters.projectId);
    const filename = `${projectSlug}-participants.csv`;
    downloadCsv(filename, csv);
    toast.success(`Exported ${sortedRows.length} participants to ${filename}`);
  };

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading participants…
      </div>
    );
  } else if (error) {
    body = (
      <StateMessage title="Unable to load participants" role="alert">
        {error}
      </StateMessage>
    );
  } else if (accessibleProjects.length === 0) {
    body = (
      <StateMessage title="No accessible participant data">
        Your current role has no projects with participant view permission.
      </StateMessage>
    );
  } else if (rows.length === 0) {
    body = (
      <StateMessage title="No participants enrolled yet">
        The accessible projects currently have no enrolled participants.
      </StateMessage>
    );
  } else {
    body = (
      <div className="space-y-4">
        {!activeProjectId && accessibleProjects.length > 1 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600"
          >
            <span>
              Viewing participants across all accessible projects. Open a project for a focused
              workspace.
            </span>
            <Link to="/projects" className="font-medium text-emerald-800 underline">
              Back to Projects
            </Link>
          </div>
        )}
        <ParticipantFiltersBar
          filters={activeFilters}
          accessibleProjects={accessibleProjects}
          filteredCount={filteredRows.length}
          totalCount={rows.length}
          hasActiveFilters={hasActiveFilters}
          onChangeFilters={handleChangeFilters}
          onResetFilters={handleResetFilters}
          onExportCsv={handleExportCsv}
        />

        {filteredRows.length === 0 ? (
          <StateMessage title="No participants match the current filters">
            <p>Try adjusting your search or filter criteria.</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 inline-flex h-10 items-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            >
              Clear filters
            </button>
          </StateMessage>
        ) : (
          <ParticipantsTable
            sortKey={sortKey}
            sortDirection={sortDirection}
            pagination={pagination}
            onSort={handleSort}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            onSelectParticipant={(id) => navigate(`/participants/${id}`)}
          />
        )}
      </div>
    );
  }

  return (
    <section aria-labelledby="participants-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="participants-heading" className="text-2xl font-semibold text-stone-900">
            Participants
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Alias-only participant directory, visit phase coverage, and derived growth status.
          </p>
        </div>
        <ProjectSwitcher />
      </div>
      {body}
    </section>
  );
}
