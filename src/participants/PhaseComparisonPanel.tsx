import { AlertTriangle } from 'lucide-react';
import { ILLUSTRATIVE_DATA_DISCLAIMER } from '../utils/growthReferenceTables';
import { GrowthStatusBadge } from './GrowthStatusBadge';
import type { PhaseVisitDetail } from './participantUtils';

interface PhaseComparisonPanelProps {
  baseline: PhaseVisitDetail;
  endline: PhaseVisitDetail;
}

function formatMetric(value: number | null | undefined, unit: string, decimals: number): string {
  if (value === null || value === undefined) {
    return '—';
  }
  return `${value.toFixed(decimals)} ${unit}`;
}

function formatZScore(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

function getFlags(detail: PhaseVisitDetail): string[] {
  const flags: string[] = [];
  if (detail.scores.stunted) flags.push('Stunted');
  if (detail.scores.underweight) flags.push('Underweight');
  if (detail.scores.wasted) flags.push('Wasted');
  if (detail.scores.severeAcuteMalnutrition) flags.push('SAM');
  if (detail.scores.moderateAcuteMalnutrition) flags.push('MAM');
  return flags;
}

function PhaseCard({ title, detail }: { title: string; detail: PhaseVisitDetail }) {
  const isPending = detail.visit === null;
  const flags = getFlags(detail);

  return (
    <article
      aria-label={`${title} phase measurements and z-scores`}
      className="rounded-xl border border-stone-200 bg-stone-50/50 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
          <p className="mt-0.5 text-xs text-stone-600">
            Visit date:{' '}
            {detail.visit ? (
              <span className="font-mono font-medium text-stone-900">{detail.visit.date}</span>
            ) : (
              <span className="font-medium text-stone-700">Pending</span>
            )}
          </p>
        </div>
        <GrowthStatusBadge status={isPending ? 'Pending' : detail.scores.status} />
      </div>

      {isPending ? (
        <p className="mt-4 rounded-lg border border-dashed border-stone-200 bg-white p-4 text-sm text-stone-600">
          {title} visit is <span className="font-medium text-stone-900">Pending</span> — no
          measurements or z-scores have been recorded yet.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-lg bg-white p-2.5 shadow-xs">
              <dt className="text-xs text-stone-500">Weight</dt>
              <dd className="mt-0.5 font-mono font-medium text-stone-900">
                {formatMetric(detail.measurement?.weightKg, 'kg', 2)}
              </dd>
            </div>
            <div className="rounded-lg bg-white p-2.5 shadow-xs">
              <dt className="text-xs text-stone-500">Height</dt>
              <dd className="mt-0.5 font-mono font-medium text-stone-900">
                {formatMetric(detail.measurement?.heightCm, 'cm', 1)}
              </dd>
            </div>
            <div className="rounded-lg bg-white p-2.5 shadow-xs">
              <dt className="text-xs text-stone-500">MUAC</dt>
              <dd className="mt-0.5 font-mono font-medium text-stone-900">
                {formatMetric(detail.measurement?.muacCm, 'cm', 1)}
              </dd>
            </div>
          </dl>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
              Computed Z-Scores
            </p>
            <dl className="mt-1.5 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-white p-2.5 shadow-xs">
                <dt className="text-xs text-stone-500">HAZ</dt>
                <dd className="mt-0.5 font-mono font-medium text-stone-900">
                  {formatZScore(detail.scores.haz)}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 shadow-xs">
                <dt className="text-xs text-stone-500">WAZ</dt>
                <dd className="mt-0.5 font-mono font-medium text-stone-900">
                  {formatZScore(detail.scores.waz)}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 shadow-xs">
                <dt className="text-xs text-stone-500">WHZ</dt>
                <dd className="mt-0.5 font-mono font-medium text-stone-900">
                  {formatZScore(detail.scores.whz)}
                </dd>
              </div>
            </dl>
          </div>

          {flags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {flags.map((flag) => (
                <span
                  key={flag}
                  className="rounded bg-stone-200/70 px-2 py-0.5 text-xs font-medium text-stone-800"
                >
                  {flag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * Side-by-side Baseline vs. Endline visit, anthropometric measurements, and computed z-scores
 * with an inline illustrative-data disclaimer.
 */
export function PhaseComparisonPanel({ baseline, endline }: PhaseComparisonPanelProps) {
  return (
    <section
      aria-labelledby="phase-comparison-heading"
      className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="phase-comparison-heading" className="text-lg font-semibold text-stone-900">
            Baseline vs. Endline Comparison
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            Side-by-side anthropometric measurements and LMS z-scores across program visits.
          </p>
        </div>
      </div>

      <div
        role="note"
        aria-label="Z-score illustrative reference note"
        className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="font-medium">{ILLUSTRATIVE_DATA_DISCLAIMER}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PhaseCard title="Baseline" detail={baseline} />
        <PhaseCard title="Endline" detail={endline} />
      </div>
    </section>
  );
}
