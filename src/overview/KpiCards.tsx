import { CalendarCheck, ClipboardCheck, ClipboardList, Users } from 'lucide-react';
import { formatRate, type OverviewMetrics } from './overviewMetrics';

interface KpiCardsProps {
  metrics: OverviewMetrics;
}

/**
 * KPI summary cards for the active project.
 */
export function KpiCards({ metrics }: KpiCardsProps) {
  const cards = [
    {
      label: 'Total participants',
      value: String(metrics.totalParticipants),
      detail: 'Enrolled (alias-only)',
      icon: Users,
    },
    {
      label: 'Baseline completed',
      value: String(metrics.baseline.completed),
      detail: `${formatRate(metrics.baseline.rate)} completion rate`,
      icon: ClipboardList,
    },
    {
      label: 'Endline completed',
      value: String(metrics.endline.completed),
      detail: `${formatRate(metrics.endline.rate)} completion rate`,
      icon: ClipboardCheck,
    },
    {
      label: 'Group sessions held',
      value: String(metrics.sessionsHeld),
      detail: 'Community sessions',
      icon: CalendarCheck,
    },
  ];

  return (
    <ul aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, icon: Icon }) => (
        <li key={label} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-stone-600">{label}</p>
            <Icon className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-stone-900">{value}</p>
          <p className="mt-1 text-xs text-stone-500">{detail}</p>
        </li>
      ))}
    </ul>
  );
}
