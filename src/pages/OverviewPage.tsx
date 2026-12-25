import { Link } from 'react-router';
import { CompletionChart } from '../overview/CompletionChart';
import { KpiCards } from '../overview/KpiCards';
import { RecentVisitsTable } from '../overview/RecentVisitsTable';
import { useProjectMetrics } from '../overview/useProjectMetrics';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';
import { useProjects } from '../projects';

const ACTIVE_IDS_NONE: readonly string[] = [];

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
 * Overview dashboard for the active project: KPIs, completion chart, and recent visits.
 */
export function OverviewPage() {
  const { repository, projects, activeProject, loading, error } = useProjects();
  const activeIds = activeProject ? [activeProject.id] : ACTIVE_IDS_NONE;
  const { loading: metricsLoading, entries } = useProjectMetrics(repository, activeIds);
  const entry = activeProject ? entries[activeProject.id] : undefined;

  let body: React.ReactNode;
  if (loading || (activeProject && metricsLoading)) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading overview…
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
        or use the switcher above to see its overview.
      </StateMessage>
    );
  } else if (entry && 'error' in entry && entry.error !== undefined) {
    body = (
      <StateMessage title="Unable to load overview data" role="alert">
        {entry.error}
      </StateMessage>
    );
  } else if (entry && entry.metrics) {
    const { metrics } = entry;
    body =
      metrics.totalParticipants === 0 ? (
        <StateMessage title="No participants yet">
          This project has no enrolled participants, so there are no metrics to show.
        </StateMessage>
      ) : (
        <div className="space-y-6">
          <KpiCards metrics={metrics} />
          <div className="grid gap-6 xl:grid-cols-2">
            <CompletionChart metrics={metrics} />
            <RecentVisitsTable visits={metrics.recentVisits} />
          </div>
        </div>
      );
  }

  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="overview-heading" className="text-2xl font-semibold text-stone-900">
            Program Overview
          </h1>
          {activeProject ? (
            <p className="mt-1 text-sm text-stone-600">
              <span className="font-medium text-stone-900">{activeProject.name}</span> ·{' '}
              {activeProject.code} · <span className="capitalize">{activeProject.status}</span> ·{' '}
              {activeProject.siteCodes.join(', ')}
            </p>
          ) : (
            <p className="mt-1 text-sm text-stone-600">Lakeside Community Program</p>
          )}
        </div>
        <ProjectSwitcher />
      </div>
      {body}
    </section>
  );
}
