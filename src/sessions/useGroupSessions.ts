import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../auth';
import { ForbiddenError, type GroupSession, type Participant } from '../domain';
import { useProjects } from '../projects';
import type { CreateGroupSessionInput, UpdateGroupSessionInput } from '../repositories';

export const SUGGESTED_SESSION_TOPICS: readonly string[] = [
  'Balanced Meals',
  'Hydration Habits',
  'Active Play',
  'Caregiver Support',
  'Growth Check-ins',
  'Meal Planning',
  'Hygiene Routines',
  'Peer Learning',
];

function reportSessionError(err: unknown, action: string): void {
  if (err instanceof ForbiddenError) {
    toast.error(`Permission denied: you cannot ${action} with your current role.`);
    return;
  }
  toast.error(err instanceof Error ? err.message : `Unable to ${action}.`);
}

export interface GroupSessionsState {
  sessions: GroupSession[];
  participants: Participant[];
  loading: boolean;
  error: string | null;
  reload: () => void;
  createSession: (input: CreateGroupSessionInput) => Promise<boolean>;
  updateSession: (sessionId: string, input: UpdateGroupSessionInput) => Promise<boolean>;
  deleteSession: (sessionId: string) => Promise<boolean>;
}

/**
 * Loads and mutates group sessions and alias-only project participants via the Repository.
 */
export function useGroupSessions(): GroupSessionsState {
  const { principal } = useAuth();
  const { repository, activeProjectId } = useProjects();

  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<{
    key: string;
    sessions: GroupSession[];
    participants: Participant[];
    error: string | null;
  } | null>(null);

  const key =
    principal && activeProjectId ? `${principal.id}:${activeProjectId}:${reloadToken}` : null;

  useEffect(() => {
    if (!principal || !activeProjectId || key === null) {
      return;
    }
    let cancelled = false;
    Promise.all([
      repository.listGroupSessions(principal, activeProjectId),
      repository.listParticipants(principal, activeProjectId),
    ])
      .then(([sessions, participants]) => {
        if (!cancelled) {
          const sortedSessions = [...sessions].sort(
            (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
          );
          const sortedParticipants = [...participants].sort((a, b) =>
            a.alias.localeCompare(b.alias, undefined, { numeric: true }),
          );
          setState({
            key,
            sessions: sortedSessions,
            participants: sortedParticipants,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unable to load group sessions.';
          setState({ key, sessions: [], participants: [], error: message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [repository, principal, activeProjectId, key]);

  const loaded = key !== null && state?.key === key ? state : null;
  const loading = key !== null && loaded === null;
  const sessions = loaded?.sessions ?? [];
  const participants = loaded?.participants ?? [];
  const error = loaded?.error ?? null;

  const reload = useCallback(() => setReloadToken((t) => t + 1), []);

  const runMutation = useCallback(
    async (action: string, success: string, fn: () => Promise<unknown>): Promise<boolean> => {
      if (!principal || !activeProjectId) {
        return false;
      }
      try {
        await fn();
        toast.success(success);
        reload();
        return true;
      } catch (err) {
        reportSessionError(err, action);
        return false;
      }
    },
    [principal, activeProjectId, reload],
  );

  const createSession = useCallback(
    (input: CreateGroupSessionInput) =>
      runMutation('create group sessions', 'Group session created.', () =>
        repository.createGroupSession(principal!, activeProjectId!, input),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  const updateSession = useCallback(
    (sessionId: string, input: UpdateGroupSessionInput) =>
      runMutation('edit group sessions', 'Group session updated.', () =>
        repository.updateGroupSession(principal!, activeProjectId!, sessionId, input),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  const deleteSession = useCallback(
    (sessionId: string) =>
      runMutation('delete group sessions', 'Group session deleted.', () =>
        repository.deleteGroupSession(principal!, activeProjectId!, sessionId),
      ),
    [runMutation, repository, principal, activeProjectId],
  );

  return {
    sessions,
    participants,
    loading,
    error,
    reload,
    createSession,
    updateSession,
    deleteSession,
  };
}
