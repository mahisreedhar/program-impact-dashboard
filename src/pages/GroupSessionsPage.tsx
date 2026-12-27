import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PermissionGuard, useAuth } from '../auth';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CustomSelect } from '../components/CustomSelect';
import type { GroupSession } from '../domain';
import { useProjects } from '../projects';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';
import { SessionCard } from '../sessions/SessionCard';
import { SessionFormDialog } from '../sessions/SessionFormDialog';
import { useGroupSessions } from '../sessions/useGroupSessions';

type SessionDialogState =
  | { kind: 'create' }
  | { kind: 'edit'; session: GroupSession }
  | { kind: 'delete'; session: GroupSession }
  | null;

/**
 * Project-scoped Group Sessions directory with alias-only attendee selection and RBAC-gated CRUD.
 */
export function GroupSessionsPage() {
  const { principals } = useAuth();
  const { projects, activeProject, loading: projectsLoading, error: projectsError } = useProjects();
  const { sessions, participants, loading, error, createSession, updateSession, deleteSession } =
    useGroupSessions();

  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [dialog, setDialog] = useState<SessionDialogState>(null);

  const staffNameById = useMemo(() => new Map(principals.map((p) => [p.id, p.name])), [principals]);
  const participantAliasById = useMemo(
    () => new Map(participants.map((p) => [p.id, p.alias])),
    [participants],
  );

  const siteFilterOptions = useMemo(() => {
    const sites = activeProject?.siteCodes ?? [];
    return [
      { value: 'all', label: 'All sites' },
      ...sites.map((code) => ({ value: code, label: code })),
    ];
  }, [activeProject]);

  const effectiveSiteFilter =
    siteFilter === 'all' || (activeProject?.siteCodes.includes(siteFilter) ?? false)
      ? siteFilter
      : 'all';

  const visibleSessions = useMemo(
    () =>
      effectiveSiteFilter === 'all'
        ? sessions
        : sessions.filter((s) => s.siteCode === effectiveSiteFilter),
    [sessions, effectiveSiteFilter],
  );

  let body: React.ReactNode;
  if (projectsLoading || loading) {
    body = (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading group sessions…
      </div>
    );
  } else if (projectsError || error) {
    body = (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        Unable to load group sessions: {projectsError ?? error}
      </div>
    );
  } else if (projects.length === 0) {
    body = (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">No accessible projects</p>
        <p className="mt-1 text-sm text-stone-600">
          Your current role has no projects with group session access.
        </p>
      </div>
    );
  } else if (!activeProject) {
    body = (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">Select a project to view group sessions</p>
        <p className="mt-1 text-sm text-stone-600">
          Choose a project on the{' '}
          <Link to="/projects" className="font-medium text-emerald-800 underline">
            Projects page
          </Link>{' '}
          or use the switcher above.
        </p>
      </div>
    );
  } else if (sessions.length === 0) {
    body = (
      <div role="status" className="rounded-xl border border-stone-200 bg-white p-8 text-center">
        <p className="font-medium text-stone-900">No group sessions recorded yet</p>
        <p className="mt-1 text-sm text-stone-600">
          {activeProject.name} has no caregiver or community workshops logged yet.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            Showing {visibleSessions.length} of {sessions.length} sessions in {activeProject.name}.
          </p>
          <CustomSelect
            label="Filter by site"
            labelLayout="inline"
            value={effectiveSiteFilter}
            options={siteFilterOptions}
            onChange={setSiteFilter}
            buttonClassName="flex h-10 w-40 items-center justify-between gap-2 rounded-lg border border-stone-300 bg-white px-3 text-left text-sm text-stone-900 transition-colors hover:border-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
          />
        </div>

        {visibleSessions.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-stone-200 bg-white p-8 text-center"
          >
            <p className="font-medium text-stone-900">No sessions match this site filter</p>
            <button
              type="button"
              onClick={() => setSiteFilter('all')}
              className="mt-3 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Clear site filter
            </button>
          </div>
        ) : (
          <ul aria-label="Group sessions" className="space-y-3">
            {visibleSessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                projectId={activeProject.id}
                facilitatorLabel={
                  staffNameById.get(session.facilitatorStaffId) ?? session.facilitatorStaffId
                }
                participantAliasById={participantAliasById}
                onEdit={() => setDialog({ kind: 'edit', session })}
                onDelete={() => setDialog({ kind: 'delete', session })}
              />
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <section aria-labelledby="sessions-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="sessions-heading" className="text-2xl font-semibold text-stone-900">
            Group Sessions
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Community workshops, session topics, and alias-only participant attendance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ProjectSwitcher />
          {activeProject && (
            <PermissionGuard projectId={activeProject.id} projectPermission="edit_data">
              <button
                type="button"
                onClick={() => setDialog({ kind: 'create' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Session
              </button>
            </PermissionGuard>
          )}
        </div>
      </div>

      {body}

      {activeProject && dialog?.kind === 'create' && (
        <SessionFormDialog
          siteCodes={activeProject.siteCodes}
          participants={participants}
          onSubmit={createSession}
          onClose={() => setDialog(null)}
        />
      )}
      {activeProject && dialog?.kind === 'edit' && (
        <SessionFormDialog
          session={dialog.session}
          siteCodes={activeProject.siteCodes}
          participants={participants}
          onSubmit={(input) => updateSession(dialog.session.id, input)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete "${dialog.session.title}"?`}
          description="This permanently removes this group session and its attendance record."
          confirmLabel="Delete session"
          onConfirm={() => deleteSession(dialog.session.id)}
          onClose={() => setDialog(null)}
        />
      )}
    </section>
  );
}
