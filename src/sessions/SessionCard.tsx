import { CalendarDays, MapPin, Pencil, Trash2, Users } from 'lucide-react';
import { PermissionGuard } from '../auth';
import type { GroupSession } from '../domain';

interface SessionCardProps {
  session: GroupSession;
  projectId: string;
  facilitatorLabel: string;
  participantAliasById: ReadonlyMap<string, string>;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Displays a group session card with date, site code, facilitator, topics, and alias-only attendees.
 */
export function SessionCard({
  session,
  projectId,
  facilitatorLabel,
  participantAliasById,
  onEdit,
  onDelete,
}: SessionCardProps) {
  const attendeeAliases = session.attendeeParticipantIds.map(
    (id) => participantAliasById.get(id) ?? id,
  );

  return (
    <li className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-stone-900">{session.title}</h2>
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {session.siteCode}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
              <Users className="h-3 w-3" aria-hidden="true" />
              {attendeeAliases.length} {attendeeAliases.length === 1 ? 'attendee' : 'attendees'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1 font-mono">
              <CalendarDays className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
              {session.date}
            </span>
            <span>Facilitator: {facilitatorLabel}</span>
          </div>

          {session.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Session topics">
              {session.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs text-stone-700"
                >
                  {topic}
                </span>
              ))}
            </div>
          )}

          <div className="pt-1">
            <p className="text-xs font-medium text-stone-700">Attendees (alias-only)</p>
            {attendeeAliases.length === 0 ? (
              <p className="text-xs italic text-stone-400">No attendees recorded</p>
            ) : (
              <p className="mt-0.5 text-xs text-stone-600">{attendeeAliases.join(', ')}</p>
            )}
          </div>

          {session.notes && <p className="text-xs text-stone-500">{session.notes}</p>}
        </div>

        <PermissionGuard projectId={projectId} projectPermission="edit_data">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Edit session ${session.title}`}
              onClick={onEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              aria-label={`Delete session ${session.title}`}
              onClick={onDelete}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </PermissionGuard>
      </div>
    </li>
  );
}
