import type { GrowthStatus } from '../utils/growthScore';

const STATUS_BADGE_CLASSES: Readonly<Record<GrowthStatus, string>> = {
  Severe: 'border-rose-200 bg-rose-50 text-rose-800',
  Moderate: 'border-amber-200 bg-amber-50 text-amber-800',
  'At Risk': 'border-yellow-200 bg-yellow-50 text-yellow-800',
  Normal: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Pending: 'border-slate-200 bg-slate-100 text-slate-700',
};

/**
 * Color-coded pill displaying a derived growth status classification.
 */
export function GrowthStatusBadge({ status }: { status: GrowthStatus }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASSES[status]}`}
    >
      {status}
    </span>
  );
}
