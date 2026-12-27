import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CHART_TOOLTIP_PROPS } from '../components/chartTooltipProps';
import { STATUS_CHART_COLORS, type StatusCompositionSummary } from './analyticsBreakdowns';

interface StatusDonutCardProps {
  data: StatusCompositionSummary;
}

/**
 * Donut chart summarizing the nutrition status composition of the active cohort.
 */
export function StatusDonutCard({ data }: StatusDonutCardProps) {
  const nonZeroSlices = data.slices.filter((slice) => slice.count > 0);
  const summary = data.slices
    .map((slice) => `${slice.status}: ${slice.count} (${slice.percentage}%)`)
    .join('. ');

  return (
    <section
      aria-labelledby="status-composition-heading"
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="status-composition-heading" className="text-base font-medium text-stone-900">
          Status Composition
        </h2>
        <p className="text-xs text-stone-500">{data.totalParticipants} enrolled</p>
      </div>

      <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
        <div role="img" aria-label={summary} className="relative h-56 w-full min-w-0">
          <p className="sr-only">{summary}</p>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZeroSlices}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={82}
                paddingAngle={2}
              >
                {nonZeroSlices.map((slice) => (
                  <Cell key={slice.status} fill={STATUS_CHART_COLORS[slice.status]} />
                ))}
              </Pie>
              <Tooltip
                {...CHART_TOOLTIP_PROPS}
                formatter={(value, name, item) => {
                  const percentage = (item.payload as { percentage?: number } | undefined)
                    ?.percentage;
                  return [
                    `${value} participants${percentage !== undefined ? ` (${percentage}%)` : ''}`,
                    String(name),
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-semibold text-stone-900">{data.assessedCount}</span>
            <span className="text-xs font-medium text-stone-500">Assessed</span>
          </div>
        </div>

        <ul aria-label="Status composition breakdown" className="min-w-0 space-y-2 text-sm sm:pl-2">
          {data.slices.map((slice) => (
            <li key={slice.status} className="flex min-w-0 items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-stone-700">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: STATUS_CHART_COLORS[slice.status] }}
                  aria-hidden="true"
                />
                {slice.status}
              </span>
              <span className="shrink-0 whitespace-nowrap font-mono text-xs text-stone-600">
                {slice.count} ({slice.percentage}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
