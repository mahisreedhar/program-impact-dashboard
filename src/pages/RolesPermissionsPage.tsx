import { CheckCircle2, Lock, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';
import {
  PermissionGuard,
  ROLE_BADGE_CLASSES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  useAuth,
} from '../auth';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ForbiddenError, GLOBAL_PERMISSIONS, PROJECT_PERMISSIONS, type RoleName } from '../domain';
import { useProjects } from '../projects';

const ROLE_ORDER: readonly RoleName[] = [
  'superuser',
  'global_admin',
  'project_manager',
  'data_editor',
  'viewer',
];

type CapabilityCheck = (role: RoleName) => boolean;

interface MatrixRow {
  key: string;
  scope: 'Bypass' | 'Global' | 'Project';
  description: string;
  allowed: CapabilityCheck;
}

const MATRIX_ROWS: readonly MatrixRow[] = [
  {
    key: 'isSuperuser',
    scope: 'Bypass',
    description: 'Bypasses all global and project-scoped checks; creates/deletes projects.',
    allowed: (role) => role === 'superuser',
  },
  ...GLOBAL_PERMISSIONS.map((perm) => ({
    key: perm,
    scope: 'Global' as const,
    description:
      perm === 'manage_users'
        ? 'Manage staff accounts and permission assignments.'
        : perm === 'manage_question_bank'
          ? 'Create and edit global survey questions.'
          : 'View all projects across the organization.',
    allowed: (role: RoleName) => role === 'superuser' || role === 'global_admin',
  })),
  ...PROJECT_PERMISSIONS.map((perm) => ({
    key: perm,
    scope: 'Project' as const,
    description:
      perm === 'view'
        ? 'View project overview and metadata.'
        : perm === 'configure'
          ? 'Update project settings and site codes.'
          : perm === 'manage_questions'
            ? 'Manage project-specific survey questions.'
            : perm === 'manage_staff'
              ? 'Manage project-level staff role assignments.'
              : perm === 'view_data'
                ? 'View participants, visits, measurements, and answers.'
                : perm === 'edit_data'
                  ? 'Create and edit participants, visits, measurements, and sessions.'
                  : 'View project analytics and growth trends.',
    allowed: (role: RoleName) => {
      if (role === 'superuser' || role === 'project_manager') {
        return true;
      }
      if (role === 'global_admin') {
        return perm === 'view' || perm === 'view_data' || perm === 'view_analytics';
      }
      if (role === 'data_editor') {
        return (
          perm === 'view' ||
          perm === 'view_data' ||
          perm === 'edit_data' ||
          perm === 'view_analytics'
        );
      }
      return perm === 'view' || perm === 'view_data' || perm === 'view_analytics';
    },
  })),
];

/**
 * Displays the role-to-capability matrix and seeded demo user mappings.
 */
export function RolesPermissionsPage() {
  const { principal, principals, selectPrincipal } = useAuth();
  const { repository, refreshProjects } = useProjects();
  const navigate = useNavigate();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleResetDemoData = async () => {
    if (!principal) {
      return;
    }
    try {
      await repository.resetToSeed(principal);
      refreshProjects();
      toast.success('Demo dataset restored to initial seed.');
    } catch (err: unknown) {
      const message =
        err instanceof ForbiddenError
          ? 'Permission denied: only Superuser can reset demo data.'
          : err instanceof Error
            ? err.message
            : 'Unable to reset demo dataset.';
      toast.error(message);
    }
  };

  return (
    <section aria-labelledby="roles-heading" className="space-y-6">
      <div>
        <h1 id="roles-heading" className="text-2xl font-semibold text-stone-900">
          Roles &amp; Permissions
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Reference matrix of global permissions, project-scoped capabilities, and seeded demo
          principals.
        </p>
      </div>

      {principal && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-800" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-stone-900">{principal.name}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
                >
                  {ROLE_LABELS[principal.role]}
                </span>
              </div>
              <p className="text-xs text-stone-500">{ROLE_DESCRIPTIONS[principal.role]}</p>
            </div>
          </div>

          <PermissionGuard
            globalPermission="manage_users"
            fallback={
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-600">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                User management locked (requires manage_users)
              </span>
            }
          >
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Access Confirmed (manage_users)
            </span>
          </PermissionGuard>
        </div>
      )}

      <section
        aria-labelledby="demo-reset-heading"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-xs"
      >
        <div className="max-w-xl">
          <h2 id="demo-reset-heading" className="text-base font-medium text-stone-900">
            Demo Dataset Controls
          </h2>
          <p className="mt-0.5 text-xs text-stone-600">
            Restore all 3 seeded Lakeside projects, 120 alias-only participants, survey questions,
            answers, and group sessions without opening browser DevTools.
          </p>
        </div>

        <PermissionGuard
          requireSuperuser
          fallback={
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-600">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Reset locked (requires Superuser)
            </span>
          }
        >
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Demo Data
          </button>
        </PermissionGuard>
      </section>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
        <div className="border-b border-stone-200 px-5 py-3">
          <h2 className="text-base font-medium text-stone-900">Capability Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-600">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Permission
                </th>
                <th scope="col" className="px-4 py-3">
                  Scope
                </th>
                {ROLE_ORDER.map((role) => (
                  <th key={role} scope="col" className="px-4 py-3 text-center">
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.key} className="hover:bg-stone-50/70">
                  <th scope="row" className="px-4 py-3 font-normal">
                    <code className="font-mono text-xs font-semibold text-stone-900">
                      {row.key}
                    </code>
                    <p className="mt-0.5 text-xs text-stone-500">{row.description}</p>
                  </th>
                  <td className="px-4 py-3 text-xs font-medium text-stone-600">{row.scope}</td>
                  {ROLE_ORDER.map((role) => {
                    const isAllowed = row.allowed(role);
                    return (
                      <td key={role} className="px-4 py-3 text-center">
                        {isAllowed ? (
                          <span className="inline-flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Allowed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center text-stone-300">
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Denied</span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <section aria-labelledby="seeded-users-heading" className="space-y-3">
        <h2 id="seeded-users-heading" className="text-base font-medium text-stone-900">
          Seeded Demo Users
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {principals.map((user) => {
            const isActive = principal?.id === user.id;
            const projectIds = Object.keys(user.projectPermissions);
            const scopeLabel = user.isSuperuser
              ? 'All projects (superuser bypass)'
              : user.globalPermissions.length > 0
                ? `Global (${user.globalPermissions.join(', ')})`
                : projectIds.length > 0
                  ? `Projects: ${projectIds.join(', ')}`
                  : 'No project grants';

            return (
              <div
                key={user.id}
                className={`flex items-center justify-between gap-4 rounded-xl border bg-white p-4 ${
                  isActive ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-stone-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-stone-900">{user.name}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${ROLE_BADGE_CLASSES[user.role]}`}
                    >
                      {ROLE_LABELS[user.role]}
                    </span>
                    {isActive && (
                      <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[11px] font-medium text-white">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">{user.email}</p>
                  <p className="mt-1 text-xs text-stone-600">{scopeLabel}</p>
                </div>

                {!isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      selectPrincipal(user.id);
                      toast.success(`Switched to ${user.name} (${ROLE_LABELS[user.role]})`);
                      navigate('/projects');
                    }}
                    aria-label={`Switch to ${user.name}`}
                    className="shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
                  >
                    Switch to
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {confirmResetOpen && (
        <ConfirmDialog
          title="Reset demo dataset to initial seed?"
          description="This restores all seeded Lakeside projects, alias-only participants, survey questions, answers, and group sessions, discarding any local browser edits."
          confirmLabel="Reset Demo Data"
          onConfirm={handleResetDemoData}
          onClose={() => setConfirmResetOpen(false)}
        />
      )}
    </section>
  );
}
