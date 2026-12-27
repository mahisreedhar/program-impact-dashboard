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
import type { SessionAttendanceOutcomesSummary } from './analyticsBreakdowns';

interface SessionAttendanceOutcomesCardProps {
  data: SessionAttendanceOutcomesSummary;
}

function formatRateDelta(delta: number): string {
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta} pp`;
}

/**
 * Grouped bar chart comparing Normal-status and endline improvement rates by group session attendance.
 */
export function SessionAttendanceOutcomesCard({ data }: SessionAttendanceOutcomesCardProps) {
  const [attended, notAttended] = data.cohorts;

  const chartData = [
    {
      cohort: attended.label,
      'Normal Status (%)': attended.normalRatePct,
      'Improved at Endline (%)': attended.improvedRatePct,
    },
    {
      cohort: notAttended.label,
      'Normal Status (%)': notAttended.normalRatePct,
      'Improved at Endline (%)': notAttended.improvedRatePct,
    },
  ];

  const summary =
    data.totalSessions === 0
      ? 'No group sessions recorded for this project.'
      : `Session attendance vs. outcomes across ${data.totalSessions} sessions: ${attended.label} (n=${attended.participantCount}) Normal ${attended.normalRatePct}%, Improved ${attended.improvedRatePct}%; ${notAttended.label} (n=${notAttended.participantCount}) Normal ${notAttended.normalRatePct}%, Improved ${notAttended.improvedRatePct}%.`;

  return (
    <section
      aria-labelledby="session-attendance-heading"
      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="session-attendance-heading" className="text-base font-medium text-stone-900">
          Session Attendance vs. Outcomes
        </h2>
        <p className="text-xs text-stone-500">{data.totalSessions} group sessions</p>
      </div>

      {data.totalSessions === 0 ? (
        <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-stone-200 p-6 text-center text-sm text-stone-600">
          No group sessions recorded for this project yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2">
              <p className="font-medium text-stone-600">
                {attended.label} (n={attended.participantCount}) vs. {notAttended.label} (n=
                {notAttended.participantCount})
              </p>
              <p className="mt-0.5 font-semibold text-stone-900">
                Normal rate diff: {formatRateDelta(data.normalRateDeltaPct)}
              </p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2">
              <p className="font-medium text-stone-600">Endline improvement diff</p>
              <p className="mt-0.5 font-semibold text-stone-900">
                {formatRateDelta(data.improvedRateDeltaPct)}
              </p>
            </div>
          </div>

          <p className="sr-only">{summary}</p>
          <div role="img" aria-label={summary} className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="cohort" />
                <YAxis allowDecimals={false} domain={[0, 100]} unit="%" />
                <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(value) => `${value}%`} />
                <Legend />
                <Bar dataKey="Normal Status (%)" fill="#78716C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Improved at Endline (%)" fill="#065F46" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
