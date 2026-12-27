import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP_PROPS } from '../components/chartTooltipProps';
import type { ZScoreHistograms, ZScoreMetric } from './analyticsBreakdowns';

interface ZScoreHistogramCardProps {
  histograms: ZScoreHistograms;
}

const METRIC_OPTIONS: readonly { key: ZScoreMetric; label: string }[] = [
  { key: 'haz', label: 'HAZ' },
  { key: 'waz', label: 'WAZ' },
  { key: 'whz', label: 'WHZ' },
];

/**
 * Segmented z-score distribution histogram highlighting buckets below the -2 SD threshold.
 */
export function ZScoreHistogramCard({ histograms }: ZScoreHistogramCardProps) {
  const [metric, setMetric] = useState<ZScoreMetric>('haz');
  const buckets = histograms[metric];
  const totalWithMetric = buckets.reduce((sum, b) => sum + b.count, 0);
  const metricLabel = metric.toUpperCase();

  const summary =
    totalWithMetric === 0
      ? `No ${metricLabel} z-scores available for this cohort.`
      : `${metricLabel} distribution (n=${totalWithMetric}): ${buckets
          .map((b) => `${b.bucket}: ${b.count}`)
          .join(', ')}.`;

  return (
    <section
      aria-labelledby="zscore-histogram-heading"
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="zscore-histogram-heading" className="text-base font-medium text-stone-900">
            Z-Score Distribution
          </h2>
          <p className="text-xs text-stone-500">
            Latest {metricLabel} (n={totalWithMetric})
          </p>
        </div>

        <div
          role="group"
          aria-label="Z-score metric"
          className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5"
        >
          {METRIC_OPTIONS.map((option) => {
            const active = metric === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => setMetric(option.key)}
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

      {totalWithMetric === 0 ? (
        <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No {metricLabel} measurements recorded for this cohort.
        </div>
      ) : (
        <>
          <p className="sr-only">{summary}</p>
          <div role="img" aria-label={summary} className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...buckets]} margin={{ top: 18, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip
                  {...CHART_TOOLTIP_PROPS}
                  formatter={(value) => [`${value} participants`, metricLabel]}
                />
                <ReferenceLine
                  x="-2 to -1"
                  position="start"
                  stroke="#be123c"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  label={{ value: '-2 SD', position: 'top', fill: '#be123c', fontSize: 11 }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {buckets.map((entry) => (
                    <Cell key={entry.bucket} fill={entry.belowThreshold ? '#e11d48' : '#065F46'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" aria-hidden="true" />
              Below -2 SD
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-800" aria-hidden="true" />
              At / above -2 SD
            </span>
          </div>
        </>
      )}
    </section>
  );
}
