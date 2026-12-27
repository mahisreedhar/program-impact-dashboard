import { Download, X } from 'lucide-react';
import type { GrowthStatus } from '../utils/growthScore';
import type { CohortFilterKey, ParticipantAnalyticsRow } from './analyticsMetrics';

interface AnalyticsDrilldownTableProps {
  rows: readonly ParticipantAnalyticsRow[];
  totalCount: number;
  activeFilter: CohortFilterKey | null;
  activeFilterLabel: string | null;
  onClearFilter: () => void;
  onDownloadCsv: () => void;
}

const STATUS_BADGE_CLASSES: Record<GrowthStatus, string> = {
  Severe: 'border-rose-200 bg-rose-50 text-rose-800',
  Moderate: 'border-amber-200 bg-amber-50 text-amber-800',
  'At Risk': 'border-yellow-200 bg-yellow-50 text-yellow-800',
  Normal: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Pending: 'border-stone-200 bg-stone-100 text-stone-700',
};

function formatScore(value: number | null, decimals = 2): string {
  return value === null ? '—' : value.toFixed(decimals);
}

function getRowFlags(row: ParticipantAnalyticsRow): string[] {
  const flags: string[] = [];
  if (row.scores.stunted) flags.push('Stunted');
  if (row.scores.underweight) flags.push('Underweight');
  if (row.scores.wasted) flags.push('Wasted');
  if (row.scores.severeAcuteMalnutrition) flags.push('SAM');
  if (row.scores.moderateAcuteMalnutrition) flags.push('MAM');
  return flags;
}

/**
 * Alias-only participant growth-score drilldown table with cohort filter controls and CSV export.
 */
export function AnalyticsDrilldownTable({
  rows,
  totalCount,
  activeFilter,
  activeFilterLabel,
  onClearFilter,
  onDownloadCsv,
}: AnalyticsDrilldownTableProps) {
  return (
    <section
      aria-labelledby="drilldown-heading"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="drilldown-heading" className="text-base font-medium text-stone-900">
            Participant Growth Drilldown
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            Showing {rows.length} of {totalCount} participants
            {activeFilterLabel ? ` · Filter: ${activeFilterLabel}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeFilter !== null && (
            <button
              type="button"
              onClick={onClearFilter}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear filter
            </button>
          )}
          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download CSV
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No participants match the current filter.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table aria-label="Participant growth drilldown" className="w-full text-left text-sm">
            <caption className="sr-only">
              Alias-only participant anthropometric z-scores, MUAC, and classifications
            </caption>
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Participant
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Site
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Sex
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Age (mo)
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  HAZ
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  WAZ
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  WHZ
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  MUAC (cm)
                </th>
                <th scope="col" className="py-2 font-medium">
                  Classification
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((row) => {
                const flags = getRowFlags(row);
                return (
                  <tr key={row.participantId}>
                    <td className="py-2.5 pr-4 font-medium text-stone-900">{row.alias}</td>
                    <td className="py-2.5 pr-4 text-stone-700">{row.siteCode}</td>
                    <td className="py-2.5 pr-4 capitalize text-stone-700">{row.sex}</td>
                    <td className="py-2.5 pr-4 text-stone-700">{row.ageMonths}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-stone-700">
                      {formatScore(row.scores.haz)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-stone-700">
                      {formatScore(row.scores.waz)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-stone-700">
                      {formatScore(row.scores.whz)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-stone-700">
                      {formatScore(row.muacCm, 1)}
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[row.scores.status]}`}
                        >
                          {row.scores.status}
                        </span>
                        {flags.map((flag) => (
                          <span
                            key={flag}
                            className="inline-block rounded bg-stone-100 px-1.5 py-0.5 text-xs text-stone-700"
                          >
                            {flag}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
