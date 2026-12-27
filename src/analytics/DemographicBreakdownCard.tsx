import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP_PROPS } from '../components/chartTooltipProps';
import {
  STATUS_CHART_COLORS,
  STATUS_ORDER,
  type BreakdownDimension,
  type DemographicBreakdowns,
} from './analyticsBreakdowns';

interface DemographicBreakdownCardProps {
  breakdowns: DemographicBreakdowns;
}

const DIMENSION_OPTIONS: readonly { key: BreakdownDimension; label: string }[] = [
  { key: 'site', label: 'By Site' },
  { key: 'age', label: 'By Age' },
  { key: 'sex', label: 'By Sex' },
];

/**
 * Segmented stacked bar chart disaggregating nutrition status across Site, Age, and Sex.
 */
export function DemographicBreakdownCard({ breakdowns }: DemographicBreakdownCardProps) {
  const [dimension, setDimension] = useState<BreakdownDimension>('site');
  const rows = breakdowns[dimension];

  const summary = rows
    .map(
      (r) =>
        `${r.group} (n=${r.total}): ${r.Normal} Normal, ${r['At Risk']} At Risk, ${r.Moderate} Moderate, ${r.Severe} Severe`,
    )
    .join('. ');

  return (
    <section
      aria-labelledby="demographic-breakdown-heading"
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="demographic-breakdown-heading" className="text-base font-medium text-stone-900">
          Demographic &amp; Site Breakdown
        </h2>

        <div
          role="group"
          aria-label="Breakdown dimension"
          className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5"
        >
          {DIMENSION_OPTIONS.map((option) => {
            const active = dimension === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => setDimension(option.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only">{summary}</p>
      <div role="img" aria-label={summary} className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[...rows]} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="group" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} />
            <Tooltip {...CHART_TOOLTIP_PROPS} />
            <Legend />
            {STATUS_ORDER.map((status) => (
              <Bar
                key={status}
                dataKey={status}
                stackId="status"
                fill={STATUS_CHART_COLORS[status]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
