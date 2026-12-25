import { describe, expect, it } from 'vitest';
import type { GroupSession, Participant, Visit } from '../domain';
import { computeOverviewMetrics, formatRate } from './overviewMetrics';

function participant(n: number, siteCode = 'SITE-A1'): Participant {
  return {
    id: `p${n}`,
    projectId: 'proj-x',
    alias: `Participant ${100 + n}`,
    caregiverAlias: `Caregiver ${n}`,
    sex: 'female',
    ageMonths: 12,
    birthCohort: '2025',
    siteCode,
    enrolledAt: '2026-01-01',
  };
}

function visit(id: string, participantId: string, phase: Visit['phase'], date: string): Visit {
  return { id, projectId: 'proj-x', participantId, phase, date, recordedByStaffId: 'staff-01' };
}

describe('computeOverviewMetrics', () => {
  it('returns zeros for an empty project', () => {
    const m = computeOverviewMetrics([], [], []);
    expect(m).toEqual({
      totalParticipants: 0,
      baseline: { completed: 0, rate: 0 },
      endline: { completed: 0, rate: 0 },
      sessionsHeld: 0,
      recentVisits: [],
    });
  });

  it('counts distinct participants per phase and computes rates', () => {
    const participants = [participant(1), participant(2), participant(3), participant(4)];
    const visits = [
      visit('v1', 'p1', 'baseline', '2026-02-01'),
      visit('v2', 'p1', 'baseline', '2026-02-02'),
      visit('v3', 'p2', 'baseline', '2026-02-03'),
      visit('v4', 'p3', 'baseline', '2026-02-04'),
      visit('v5', 'p1', 'endline', '2026-05-01'),
      visit('v6', 'ghost', 'endline', '2026-05-02'),
    ];
    const sessions = [{ id: 's1' }, { id: 's2' }] as GroupSession[];
    const m = computeOverviewMetrics(participants, visits, sessions);
    expect(m.totalParticipants).toBe(4);
    expect(m.baseline).toEqual({ completed: 3, rate: 0.75 });
    expect(m.endline).toEqual({ completed: 1, rate: 0.25 });
    expect(m.sessionsHeld).toBe(2);
  });

  it('lists recent visits newest first with alias and site, limited and alias-only', () => {
    const participants = [participant(1, 'SITE-A1'), participant(2, 'SITE-A2')];
    const visits = [
      visit('v1', 'p1', 'baseline', '2026-02-01'),
      visit('v2', 'p2', 'endline', '2026-05-09'),
      visit('v3', 'p1', 'endline', '2026-04-01'),
    ];
    const m = computeOverviewMetrics(participants, visits, [], 2);
    expect(m.recentVisits).toEqual([
      {
        visitId: 'v2',
        participantAlias: 'Participant 102',
        phase: 'endline',
        date: '2026-05-09',
        siteCode: 'SITE-A2',
      },
      {
        visitId: 'v3',
        participantAlias: 'Participant 101',
        phase: 'endline',
        date: '2026-04-01',
        siteCode: 'SITE-A1',
      },
    ]);
  });

  it('does not mutate its inputs', () => {
    const visits = [
      visit('v1', 'p1', 'baseline', '2026-01-01'),
      visit('v2', 'p1', 'endline', '2026-03-01'),
    ];
    computeOverviewMetrics([participant(1)], visits, []);
    expect(visits.map((v) => v.id)).toEqual(['v1', 'v2']);
  });
});

describe('formatRate', () => {
  it('rounds to whole percentages', () => {
    expect(formatRate(0)).toBe('0%');
    expect(formatRate(0.756)).toBe('76%');
    expect(formatRate(1)).toBe('100%');
  });
});
