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
import type { OverviewMetrics } from './overviewMetrics';

interface CompletionChartProps {
  metrics: OverviewMetrics;
}

/**
 * Baseline vs. endline completion summary (completed vs. remaining participants).
 */
export function CompletionChart({ metrics }: CompletionChartProps) {
  const total = metrics.totalParticipants;
  const data = [
    {
      phase: 'Baseline',
      Completed: metrics.baseline.completed,
      Remaining: total - metrics.baseline.completed,
    },
    {
      phase: 'Endline',
      Completed: metrics.endline.completed,
      Remaining: total - metrics.endline.completed,
    },
  ];
  const summary = `Baseline: ${metrics.baseline.completed} of ${total} participants completed. Endline: ${metrics.endline.completed} of ${total} participants completed.`;

  return (
    <section
      aria-labelledby="completion-chart-heading"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h2 id="completion-chart-heading" className="text-base font-medium text-stone-900">
        Baseline vs. Endline completion
      </h2>
      <p className="sr-only">{summary}</p>
      <div role="img" aria-label={summary} className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="phase" />
            <YAxis allowDecimals={false} />
            <Tooltip {...CHART_TOOLTIP_PROPS} />
            <Legend />
            <Bar dataKey="Completed" stackId="a" fill="#065F46" />
            <Bar dataKey="Remaining" stackId="a" fill="#E7E5E4" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
