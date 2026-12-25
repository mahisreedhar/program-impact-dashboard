import type { GroupSession, Participant, Visit, VisitPhase } from '../domain';

export interface PhaseCompletion {
  completed: number;
  /** Fraction between 0 and 1 (0 when there are no participants). */
  rate: number;
}

export interface RecentVisit {
  visitId: string;
  participantAlias: string;
  phase: VisitPhase;
  date: string;
  siteCode: string;
}

export interface OverviewMetrics {
  totalParticipants: number;
  baseline: PhaseCompletion;
  endline: PhaseCompletion;
  sessionsHeld: number;
  recentVisits: RecentVisit[];
}

function completion(
  participantIds: ReadonlySet<string>,
  visits: readonly Visit[],
  phase: VisitPhase,
): PhaseCompletion {
  const done = new Set<string>();
  for (const visit of visits) {
    if (visit.phase === phase && participantIds.has(visit.participantId)) {
      done.add(visit.participantId);
    }
  }
  const total = participantIds.size;
  return { completed: done.size, rate: total === 0 ? 0 : done.size / total };
}

/**
 * Pure aggregation of project-level overview KPIs. A participant counts as complete for a
 * phase once they have at least one visit of that phase; visits for unknown participants are ignored.
 */
export function computeOverviewMetrics(
  participants: readonly Participant[],
  visits: readonly Visit[],
  groupSessions: readonly GroupSession[],
  recentLimit = 8,
): OverviewMetrics {
  const byId = new Map(participants.map((p) => [p.id, p]));
  const ids = new Set(byId.keys());

  const recentVisits = visits
    .filter((v) => byId.has(v.participantId))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, recentLimit))
    .map((v) => {
      const participant = byId.get(v.participantId)!;
      return {
        visitId: v.id,
        participantAlias: participant.alias,
        phase: v.phase,
        date: v.date,
        siteCode: participant.siteCode,
      };
    });

  return {
    totalParticipants: ids.size,
    baseline: completion(ids, visits, 'baseline'),
    endline: completion(ids, visits, 'endline'),
    sessionsHeld: groupSessions.length,
    recentVisits,
  };
}

/**
 * Formats a 0–1 fraction as a whole-number percentage string.
 */
export function formatRate(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}
