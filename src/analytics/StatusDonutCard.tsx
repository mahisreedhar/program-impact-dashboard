import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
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
      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="status-composition-heading" className="text-base font-medium text-slate-900">
          Status Composition
        </h2>
        <p className="text-xs text-slate-500">{data.totalParticipants} enrolled</p>
      </div>

      <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
        <div role="img" aria-label={summary} className="relative h-56 w-full">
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
              <Tooltip formatter={(value, name) => [`${value} participants`, String(name)]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-semibold text-slate-900">{data.assessedCount}</span>
            <span className="text-xs font-medium text-slate-500">Assessed</span>
          </div>
        </div>

        <ul aria-label="Status composition breakdown" className="space-y-2 text-sm">
          {data.slices.map((slice) => (
            <li key={slice.status} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-700">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: STATUS_CHART_COLORS[slice.status] }}
                  aria-hidden="true"
                />
                {slice.status}
              </span>
              <span className="font-mono text-xs text-slate-600">
                {slice.count} ({slice.percentage}%)
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
