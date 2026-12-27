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
import type { PhaseComparisonDatum } from './analyticsMetrics';

interface PhaseComparisonChartProps {
  data: readonly PhaseComparisonDatum[];
  baselineAssessed: number;
  endlineAssessed: number;
}

/**
 * Grouped Recharts bar chart comparing baseline vs. endline prevalence (%) across indicators.
 */
export function PhaseComparisonChart({
  data,
  baselineAssessed,
  endlineAssessed,
}: PhaseComparisonChartProps) {
  const chartRows = data.map((item) => ({
    indicator: item.indicator,
    Baseline: item.baselinePct,
    Endline: item.endlinePct,
  }));

  const summary = data
    .map(
      (item) =>
        `${item.indicator}: Baseline ${item.baselinePct}% (${item.baselineCount}), Endline ${item.endlinePct}% (${item.endlineCount})`,
    )
    .join('. ');

  return (
    <section
      aria-labelledby="phase-comparison-heading"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="phase-comparison-heading" className="text-base font-medium text-stone-900">
          Baseline vs. Endline Prevalence (%)
        </h2>
        <p className="text-xs text-stone-500">
          Baseline (n={baselineAssessed}) vs. Endline (n={endlineAssessed})
        </p>
      </div>
      <p className="sr-only">{summary}</p>
      <div role="img" aria-label={summary} className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartRows} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="indicator" />
            <YAxis allowDecimals={false} domain={[0, 100]} unit="%" />
            <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => `${value}%`} />
            <Legend />
            <Bar dataKey="Baseline" fill="#A8A29E" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Endline" fill="#065F46" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
