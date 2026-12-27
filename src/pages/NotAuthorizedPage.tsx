import { ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';
import { useContext } from 'react';
import { Link } from 'react-router';
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from '../auth/authContextDef';
import { useAuth } from '../auth/useAuth';
import { ProjectContext } from '../projects/projectContextDef';

export interface NotAuthorizedPageProps {
  requiredPermission?: string;
  resourceName?: string;
}

/**
 * Displayed when the active principal lacks permission for a guarded route.
 */
export function NotAuthorizedPage({ requiredPermission, resourceName }: NotAuthorizedPageProps) {
  const { principal, signOut } = useAuth();
  const projectContext = useContext(ProjectContext);
  const activeProject = projectContext?.activeProject ?? null;

  return (
    <section
      aria-labelledby="not-authorized-heading"
      className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center"
    >
      <div className="rounded-full bg-rose-50 p-3 text-rose-600">
        <ShieldAlert className="h-10 w-10" aria-hidden="true" />
      </div>

      <h1 id="not-authorized-heading" className="mt-4 text-2xl font-semibold text-stone-900">
        No Access
      </h1>

      <p className="mt-2 text-sm text-stone-600">
        {resourceName
          ? `Your active role does not have permission to access ${resourceName}.`
          : 'Your active role does not have permission to view this page.'}
      </p>

      {requiredPermission && (
        <p className="mt-2 text-xs text-stone-500">
          Missing permission:{' '}
          <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-stone-800">
            {requiredPermission}
          </code>
        </p>
      )}

      {principal && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700">
          <span>Signed in as</span>
          <span className="font-medium text-stone-900">{principal.name}</span>
          <span
            className={`rounded-full border px-2 py-0.5 font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
          >
            {ROLE_LABELS[principal.role]}
          </span>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to={activeProject ? '/overview' : '/projects'}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {activeProject ? 'Back to Overview' : 'Back to Projects'}
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Switch Role
        </button>
      </div>
    </section>
  );
}
