import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_TOOLTIP_PROPS } from '../components/chartTooltipProps';
import type { PairedOutcomeShiftSummary } from './analyticsBreakdowns';

interface PairedOutcomeShiftCardProps {
  data: PairedOutcomeShiftSummary;
}

function formatDelta(value: number | null, unit = ''): string {
  if (value === null) {
    return '—';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}${unit}`;
}

/**
 * Paired baseline-to-endline outcome shift summary with mean deltas and a horizontal stacked bar.
 */
export function PairedOutcomeShiftCard({ data }: PairedOutcomeShiftCardProps) {
  const chartData = [
    {
      label: 'Cohort',
      Improved: data.improvedPct,
      Unchanged: data.unchangedPct,
      Worsened: data.worsenedPct,
    },
  ];

  const summary =
    data.pairedCount === 0
      ? 'No participants have both baseline and endline measurements.'
      : `Paired outcome shift across ${data.pairedCount} participants: ${data.improvedPct}% Improved (${data.improvedCount}), ${data.unchangedPct}% Unchanged (${data.unchangedCount}), ${data.worsenedPct}% Worsened (${data.worsenedCount}).`;

  const deltaItems = [
    { label: 'ΔHAZ', value: formatDelta(data.meanDeltaHaz) },
    { label: 'ΔWAZ', value: formatDelta(data.meanDeltaWaz) },
    { label: 'ΔWHZ', value: formatDelta(data.meanDeltaWhz) },
    { label: 'ΔMUAC', value: formatDelta(data.meanDeltaMuac, ' cm') },
  ];

  return (
    <section
      aria-labelledby="paired-outcome-heading"
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="paired-outcome-heading" className="text-base font-medium text-stone-900">
          Paired Outcome Shift (Baseline → Endline)
        </h2>
        <p className="text-xs text-stone-500">n={data.pairedCount} paired</p>
      </div>

      {data.pairedCount === 0 ? (
        <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No paired baseline and endline visits recorded for this project yet.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {deltaItems.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2"
              >
                <dt className="text-xs font-medium text-stone-500">{item.label}</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-stone-900">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="sr-only">{summary}</p>
          <div role="img" aria-label={summary} className="h-24 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 8, bottom: 4, left: 8 }}
              >
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis type="category" dataKey="label" hide />
                <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => `${value}%`} />
                <Bar dataKey="Improved" stackId="shift" fill="#059669" radius={[4, 0, 0, 4]} />
                <Bar dataKey="Unchanged" stackId="shift" fill="#94a3b8" />
                <Bar dataKey="Worsened" stackId="shift" fill="#e11d48" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-stone-700">
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
              <span>
                Improved: <strong>{data.improvedCount}</strong> ({data.improvedPct}%)
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-stone-400" aria-hidden="true" />
              <span>
                Unchanged: <strong>{data.unchangedCount}</strong> ({data.unchangedPct}%)
              </span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" aria-hidden="true" />
              <span>
                Worsened: <strong>{data.worsenedCount}</strong> ({data.worsenedPct}%)
              </span>
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
