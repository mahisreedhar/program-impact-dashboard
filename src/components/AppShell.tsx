import {
  ArrowLeft,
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
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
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

const GLOBAL_NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/projects',
    label: 'Projects',
    icon: FolderKanban,
    end: false,
    requirement: { anyProjectPermission: 'view' },
  },
  {
    to: '/surveys/question-bank',
    label: 'Question Bank',
    icon: ClipboardList,
    end: false,
    requirement: { globalPermission: 'manage_question_bank' },
  },
  {
    to: '/roles',
    label: 'Roles & Permissions',
    icon: Shield,
    end: false,
  },
];

const PROJECT_NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/overview',
    label: 'Overview',
    icon: LayoutDashboard,
    end: true,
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
];

interface SidebarNavContentProps {
  navLabel: string;
  inProjectView: boolean;
  activeProject: { name: string; code: string } | null;
  pathname: string;
  visibleItems: readonly NavItem[];
  onBackToProjects: () => void;
  onNavigate?: () => void;
  scrollable?: boolean;
}

function SidebarNavContent({
  navLabel,
  inProjectView,
  activeProject,
  pathname,
  visibleItems,
  onBackToProjects,
  onNavigate,
  scrollable = false,
}: SidebarNavContentProps) {
  const linkClass = (isActive: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-800'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`;

  return (
    <div className={`flex flex-1 flex-col ${scrollable ? 'overflow-y-auto' : ''}`}>
      {inProjectView && activeProject && (
        <div className="space-y-2 border-b border-stone-200 p-3">
          <button
            type="button"
            onClick={onBackToProjects}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>All Projects</span>
          </button>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
            <p className="truncate text-sm font-semibold text-emerald-900">{activeProject.name}</p>
            <p className="text-xs font-medium text-emerald-800">{activeProject.code}</p>
          </div>
        </div>
      )}

      <nav aria-label={navLabel} className="flex-1 space-y-1 p-3">
        {visibleItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              linkClass(isActive || (to === '/projects' && pathname === '/'))
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {inProjectView && (
        <div className="border-t border-stone-200 p-3">
          <NavLink
            to="/roles"
            onClick={onNavigate}
            className={({ isActive }) => linkClass(isActive)}
          >
            <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Roles &amp; Permissions</span>
          </NavLink>
        </div>
      )}
    </div>
  );
}

/**
 * Primary dashboard layout with skip-to-content link, responsive sidebar + mobile drawer,
 * topbar role switcher, and main content outlet.
 */
export function AppShell() {
  const { principal } = useAuth();
  const permissions = usePermissions();
  const { activeProject, setActiveProject } = useProjects();
  const { pathname } = useLocation();
  const navigate = useNavigate();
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

  const isProjectRoute =
    pathname === '/overview' ||
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/participants') ||
    pathname.startsWith('/sessions') ||
    (pathname.startsWith('/surveys') && !pathname.startsWith('/surveys/question-bank'));
  const inProjectView = Boolean(activeProject) && isProjectRoute;
  const sourceItems = inProjectView ? PROJECT_NAV_ITEMS : GLOBAL_NAV_ITEMS;
  const visibleNavItems = sourceItems.filter((item) =>
    item.requirement ? evaluatePermissionRequirement(permissions, item.requirement) : true,
  );

  const handleBackToProjects = () => {
    setActiveProject(null);
    navigate('/projects');
  };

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
          <ShieldCheck className="h-6 w-6 text-emerald-800" aria-hidden="true" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-stone-900">Lakeside Program</p>
            <p className="text-xs text-stone-500">Impact Dashboard</p>
          </div>
        </div>
        <SidebarNavContent
          navLabel="Primary navigation"
          inProjectView={inProjectView}
          activeProject={activeProject}
          pathname={pathname}
          visibleItems={visibleNavItems}
          onBackToProjects={handleBackToProjects}
        />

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
                <ShieldCheck className="h-6 w-6 text-emerald-800" aria-hidden="true" />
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

            <SidebarNavContent
              navLabel="Mobile primary navigation"
              inProjectView={inProjectView}
              activeProject={activeProject}
              pathname={pathname}
              visibleItems={visibleNavItems}
              onBackToProjects={() => {
                setMobileNavOpen(false);
                handleBackToProjects();
              }}
              onNavigate={() => setMobileNavOpen(false)}
              scrollable
            />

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
            {activeProject && pathname !== '/' && pathname !== '/projects' && (
              <Link
                to="/overview"
                className="max-w-44 truncate rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 sm:max-w-xs sm:text-sm"
              >
                Project: {activeProject.name}
              </Link>
            )}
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
