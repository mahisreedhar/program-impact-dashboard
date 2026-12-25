import toast from 'react-hot-toast';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const PLACEHOLDER_SERIES = [
  { month: 'Jan', score: 62 },
  { month: 'Feb', score: 66 },
  { month: 'Mar', score: 71 },
  { month: 'Apr', score: 75 },
];

/**
 * Minimal overview placeholder rendered during Phase 1 tooling setup.
 */
export function OverviewPage() {
  const handleDemoToast = (): void => {
    toast.success('Lakeside Community Program shell is ready.');
  };

  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="overview-heading" className="text-2xl font-semibold text-slate-900">
            Program Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lakeside Community Program — illustrative dashboard shell.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDemoToast}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Check Status
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium text-slate-900">Illustrative Growth Trend</h2>
          <span className="text-xs text-slate-500">Illustrative synthetic reference only</span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PLACEHOLDER_SERIES}>
              <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} domain={[0, 100]} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#4f46e5"
                fill="#e0e7ff"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
