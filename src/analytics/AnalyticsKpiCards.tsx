import { Activity, AlertCircle, HeartPulse, Ruler, Scale } from 'lucide-react';
import type { CohortFilterKey, KpiMetricSummary } from './analyticsMetrics';

interface AnalyticsKpiCardsProps {
  kpis: readonly KpiMetricSummary[];
  activeFilter: CohortFilterKey | null;
  onSelectFilter: (filter: CohortFilterKey | null) => void;
}

const KPI_ICONS: Record<CohortFilterKey, typeof Activity> = {
  assessed: Activity,
  stunted: Ruler,
  underweight: Scale,
  wasted: HeartPulse,
  acute_malnutrition: AlertCircle,
};

/**
 * Five clickable KPI cohort cards that filter the analytics drilldown table.
 */
export function AnalyticsKpiCards({ kpis, activeFilter, onSelectFilter }: AnalyticsKpiCardsProps) {
  return (
    <ul aria-label="Analytics key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {kpis.map((kpi) => {
        const Icon = KPI_ICONS[kpi.key];
        const isActive = activeFilter === kpi.key;

        return (
          <li key={kpi.key}>
            <button
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectFilter(isActive ? null : kpi.key)}
              className={`flex h-full w-full flex-col justify-between rounded-xl border p-4 text-left shadow-sm transition-colors ${
                isActive
                  ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600'
                  : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">{kpi.label}</span>
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-700' : 'text-indigo-600'}`}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-semibold text-slate-900">{kpi.count}</span>
                <span className="text-sm font-medium text-indigo-700">{kpi.percentage}%</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{kpi.detail}</p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
