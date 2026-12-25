import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Shield,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
 * Primary dashboard layout with skip-to-content link, responsive sidebar + mobile drawer,
 * topbar role switcher, and main content outlet.
 */
export function AppShell() {
  const { principal } = useAuth();
  const permissions = usePermissions();
  const { activeProject } = useProjects();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  if (!principal) {
    return <RolePickerPage />;
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.requirement ? evaluatePermissionRequirement(permissions, item.requirement) : true,
  );

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-800 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside
        aria-label="Sidebar"
        className="hidden w-64 shrink-0 flex-col border-r border-stone-200 bg-white md:flex"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-stone-200 px-6">
          <ShieldCheck className="h-6 w-6 text-emerald-700" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-stone-900">Lakeside Program</p>
            <p className="text-xs text-stone-500">Impact Dashboard</p>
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
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-stone-200 p-4">
          <p className="truncate text-sm font-medium text-stone-900">{principal.name}</p>
          <span
            className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
          >
            {ROLE_LABELS[principal.role]}
          </span>
        </div>
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-stone-900/40"
          />
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-stone-200 px-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-6 w-6 text-emerald-700" aria-hidden="true" />
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-stone-900">Lakeside Program</p>
                  <p className="text-xs text-stone-500">Impact Dashboard</p>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Mobile primary navigation"
              className="flex-1 space-y-1 overflow-y-auto p-3"
            >
              {visibleNavItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileNavOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-stone-200 p-4">
              <p className="truncate text-sm font-medium text-stone-900">{principal.name}</p>
              <span
                className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
              >
                {ROLE_LABELS[principal.role]}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex items-center justify-center rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-50 md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-medium text-stone-900 sm:inline md:hidden">
              Lakeside Program
            </span>
            <span className="hidden text-sm text-stone-500 lg:inline">
              Demo Environment — Synthetic Data Only
            </span>
            <Link
              to="/projects"
              className="max-w-44 truncate rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 sm:max-w-xs sm:text-sm"
            >
              {activeProject ? `Project: ${activeProject.name}` : 'Select project'}
            </Link>
          </div>
          <RoleSwitcher />
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 focus:outline-none sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
