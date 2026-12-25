import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import {
  ROLE_BADGE_CLASSES,
  ROLE_LABELS,
  evaluatePermissionRequirement,
  useAuth,
  usePermissions,
  type PermissionRequirement,
} from '../auth';
import { useProjects } from '../projects';
import { RolePickerPage } from '../pages/RolePickerPage';
import { RoleSwitcher } from './RoleSwitcher';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end: boolean;
  requirement?: PermissionRequirement;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    end: true,
    requirement: { anyProjectPermission: 'view' },
  },
  {
    to: '/projects',
    label: 'Projects',
    icon: FolderKanban,
    end: false,
    requirement: { anyProjectPermission: 'view' },
  },
  {
    to: '/analytics',
    label: 'Analytics',
    icon: BarChart3,
    end: false,
    requirement: { anyProjectPermission: 'view_analytics' },
  },
  {
    to: '/participants',
    label: 'Participants',
    icon: Users,
    end: false,
    requirement: { anyProjectPermission: 'view_data' },
  },
  {
    to: '/sessions',
    label: 'Group Sessions',
    icon: CalendarDays,
    end: false,
    requirement: { anyProjectPermission: 'view_data' },
  },
  {
    to: '/surveys',
    label: 'Surveys',
    icon: ClipboardList,
    end: false,
    requirement: {
      globalPermission: 'manage_question_bank',
      anyProjectPermission: 'manage_questions',
      requireAny: true,
    },
  },
  {
    to: '/roles',
    label: 'Roles & Permissions',
    icon: Shield,
    end: false,
  },
];

/**
 * Primary dashboard layout with permission-gated sidebar navigation, topbar role switcher, and content outlet.
 */
export function AppShell() {
  const { principal } = useAuth();
  const permissions = usePermissions();
  const { activeProject } = useProjects();

  if (!principal) {
    return <RolePickerPage />;
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.requirement ? evaluatePermissionRequirement(permissions, item.requirement) : true,
  );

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
          {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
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

        <div className="border-t border-slate-200 p-4">
          <p className="truncate text-sm font-medium text-slate-900">{principal.name}</p>
          <span
            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
          >
            {ROLE_LABELS[principal.role]}
          </span>
        </div>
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
            <Link
              to="/projects"
              className="rounded-md bg-indigo-50 px-2 py-1 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
            >
              {activeProject ? `Project: ${activeProject.name}` : 'Select project'}
            </Link>
          </div>
          <RoleSwitcher />
        </header>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
