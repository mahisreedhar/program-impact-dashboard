import { LayoutDashboard, Users, ClipboardList, BarChart3, ShieldCheck } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/participants', label: 'Participants', icon: Users, end: false },
  { to: '/surveys', label: 'Surveys', icon: ClipboardList, end: false },
] as const;

/**
 * Primary dashboard layout with a responsive sidebar, topbar, and routed content outlet.
 */
export function AppShell() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside
        aria-label="Sidebar"
        className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
          <ShieldCheck className="h-6 w-6 text-indigo-600" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">Lakeside Program</p>
            <p className="text-xs text-slate-500">Impact Dashboard</p>
          </div>
        </div>
        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-900 md:hidden">
              Lakeside Community Program
            </span>
            <span className="hidden text-sm text-slate-500 md:inline">
              Demo Environment — Synthetic Data Only
            </span>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Phase 1 Shell
          </span>
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
