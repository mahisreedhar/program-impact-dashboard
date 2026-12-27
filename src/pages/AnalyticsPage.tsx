import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router';
import { AnalyticsDrilldownTable } from '../analytics/AnalyticsDrilldownTable';
import { AnalyticsKpiCards } from '../analytics/AnalyticsKpiCards';
import { DemographicBreakdownCard } from '../analytics/DemographicBreakdownCard';
import { PairedOutcomeShiftCard } from '../analytics/PairedOutcomeShiftCard';
import { PhaseComparisonChart } from '../analytics/PhaseComparisonChart';
import { SessionAttendanceOutcomesCard } from '../analytics/SessionAttendanceOutcomesCard';
import { StatusDonutCard } from '../analytics/StatusDonutCard';
import { ZScoreHistogramCard } from '../analytics/ZScoreHistogramCard';
import {
  buildAnalyticsCsv,
  filterAnalyticsRows,
  type CohortFilterKey,
} from '../analytics/analyticsMetrics';
import { useProjectAnalytics } from '../analytics/useProjectAnalytics';
import { useProjects } from '../projects';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';
import { downloadCsv } from '../utils/csvExport';
import { ILLUSTRATIVE_DATA_DISCLAIMER } from '../utils/growthReferenceTables';

interface ActiveCohortFilter {
  projectId: string;
  filter: CohortFilterKey;
}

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
 * Growth-score analytics dashboard for the active project with illustrative-data disclaimer,
 * clickable cohort KPI filters, baseline vs. endline chart, drilldown table, and safe CSV export.
 */
export function AnalyticsPage() {
  const { repository, projects, activeProject, loading, error } = useProjects();
  const {
    loading: analyticsLoading,
    analytics,
    error: analyticsError,
  } = useProjectAnalytics(repository, activeProject?.id ?? null);
  const [filterState, setFilterState] = useState<ActiveCohortFilter | null>(null);

  const activeFilter =
    activeProject && filterState?.projectId === activeProject.id ? filterState.filter : null;

  const setActiveFilter = (filter: CohortFilterKey | null) => {
    if (!activeProject || filter === null) {
      setFilterState(null);
      return;
    }
    setFilterState({ projectId: activeProject.id, filter });
  };

  let body: React.ReactNode;
  if (loading || (activeProject && analyticsLoading)) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading analytics…
      </div>
    );
  } else if (error) {
    body = (
      <StateMessage title="Unable to load projects" role="alert">
        {error}
      </StateMessage>
    );
  } else if (projects.length === 0) {
    body = (
      <StateMessage title="No accessible projects">
        Your current role has no projects assigned. Switch roles to continue.
      </StateMessage>
    );
  } else if (!activeProject) {
    body = (
      <StateMessage title="Select a project">
        Choose a project on the{' '}
        <Link to="/projects" className="font-medium text-emerald-800 underline">
          Projects page
        </Link>{' '}
        or use the switcher above to view growth-score analytics.
      </StateMessage>
    );
  } else if (analyticsError) {
    body = (
      <StateMessage title="Unable to load analytics" role="alert">
        {analyticsError}
      </StateMessage>
    );
  } else if (analytics) {
    if (analytics.totalParticipants === 0) {
      body = (
        <StateMessage title="No analytics data yet">
          This project has no enrolled participants or recorded measurements to analyze.
        </StateMessage>
      );
    } else {
      const filteredRows = filterAnalyticsRows(analytics.rows, activeFilter);
      const activeKpi = analytics.kpis.find((k) => k.key === activeFilter);

      const handleDownloadCsv = () => {
        const csv = buildAnalyticsCsv(filteredRows);
        const suffix = activeFilter ?? 'all';
        const filename = `${activeProject.code.toLowerCase()}-analytics-${suffix}.csv`;
        downloadCsv(filename, csv);
        toast.success(`Exported ${filteredRows.length} rows to ${filename}`);
      };

      body = (
        <div className="space-y-6">
          <AnalyticsKpiCards
            kpis={analytics.kpis}
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <PhaseComparisonChart
              data={analytics.phaseComparison}
              baselineAssessed={analytics.baselineAssessed}
              endlineAssessed={analytics.endlineAssessed}
            />
            <StatusDonutCard data={analytics.statusComposition} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <PairedOutcomeShiftCard data={analytics.pairedOutcomeShift} />
            <ZScoreHistogramCard histograms={analytics.zScoreHistograms} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <DemographicBreakdownCard breakdowns={analytics.demographicBreakdowns} />
            <SessionAttendanceOutcomesCard data={analytics.sessionAttendanceOutcomes} />
          </div>
          <AnalyticsDrilldownTable
            rows={filteredRows}
            totalCount={analytics.totalParticipants}
            activeFilter={activeFilter}
            activeFilterLabel={activeKpi?.label ?? null}
            onClearFilter={() => setActiveFilter(null)}
            onDownloadCsv={handleDownloadCsv}
          />
        </div>
      );
    }
  }

  return (
    <section aria-labelledby="analytics-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="analytics-heading" className="text-2xl font-semibold text-stone-900">
            Growth &amp; Impact Analytics
          </h1>
          {activeProject ? (
            <p className="mt-1 text-sm text-stone-600">
              <span className="font-medium text-stone-900">{activeProject.name}</span> ·{' '}
              {activeProject.code} · {activeProject.siteCodes.join(', ')}
            </p>
          ) : (
            <p className="mt-1 text-sm text-stone-600">Lakeside Community Program</p>
          )}
        </div>
        <ProjectSwitcher />
      </div>

      <div
        role="note"
        aria-label="Reference data disclaimer"
        className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="font-medium">{ILLUSTRATIVE_DATA_DISCLAIMER}</p>
      </div>

      {body}
    </section>
  );
}
