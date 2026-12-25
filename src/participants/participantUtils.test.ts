import { describe, expect, it } from 'vitest';
import type { Measurement, Participant, Project, Visit } from '../domain';
import {
  DEFAULT_PARTICIPANT_FILTERS,
  buildParticipantPhaseDetail,
  buildParticipantRows,
  buildParticipantsCsv,
  derivePhaseStatus,
  filterParticipants,
  paginateItems,
  sortParticipants,
} from './participantUtils';

const projects: Project[] = [
  {
    id: 'proj-a',
    name: 'Lakeside North',
    code: 'LCP-A',
    description: 'North site',
    status: 'active',
    siteCodes: ['SITE-A1', 'SITE-A2'],
    startDate: '2026-01-01',
  },
  {
    id: 'proj-b',
    name: 'Lakeside South',
    code: 'LCP-B',
    description: 'South site',
    status: 'active',
    siteCodes: ['SITE-B1'],
    startDate: '2026-02-01',
  },
];

const participants: Participant[] = [
  {
    id: 'p-1',
    projectId: 'proj-a',
    alias: 'Participant 101',
    caregiverAlias: 'Caregiver 101',
    sex: 'female',
    ageMonths: 24,
    birthCohort: '2024-01',
    siteCode: 'SITE-A1',
    enrolledAt: '2026-01-10',
  },
  {
    id: 'p-2',
    projectId: 'proj-a',
    alias: 'Participant 102',
    caregiverAlias: 'Caregiver 102',
    sex: 'male',
    ageMonths: 12,
    birthCohort: '2025-01',
    siteCode: 'SITE-A2',
    enrolledAt: '2026-01-12',
  },
  {
    id: 'p-3',
    projectId: 'proj-b',
    alias: 'Participant 110',
    caregiverAlias: 'Caregiver 110',
    sex: 'female',
    ageMonths: 36,
    birthCohort: '2023-01',
    siteCode: 'SITE-B1',
    enrolledAt: '2026-02-05',
  },
  {
    id: 'p-4',
    projectId: 'proj-b',
    alias: 'Participant 103',
    caregiverAlias: 'Caregiver 103',
    sex: 'male',
    ageMonths: 18,
    birthCohort: '2024-07',
    siteCode: 'SITE-B1',
    enrolledAt: '2026-02-08',
  },
];

const visits: Visit[] = [
  {
    id: 'v-1-b',
    projectId: 'proj-a',
    participantId: 'p-1',
    phase: 'baseline',
    date: '2026-01-15',
    recordedByStaffId: 'staff-01',
  },
  {
    id: 'v-1-e',
    projectId: 'proj-a',
    participantId: 'p-1',
    phase: 'endline',
    date: '2026-04-15',
    recordedByStaffId: 'staff-01',
  },
  {
    id: 'v-2-b',
    projectId: 'proj-a',
    participantId: 'p-2',
    phase: 'baseline',
    date: '2026-01-20',
    recordedByStaffId: 'staff-01',
  },
  {
    id: 'v-3-e',
    projectId: 'proj-b',
    participantId: 'p-3',
    phase: 'endline',
    date: '2026-05-01',
    recordedByStaffId: 'staff-01',
  },
];

const measurements: Measurement[] = [
  // p-1 baseline (moderate/severe) and endline (normal)
  {
    id: 'm-1-b',
    projectId: 'proj-a',
    visitId: 'v-1-b',
    participantId: 'p-1',
    weightKg: 7.1,
    heightCm: 70.0,
    muacCm: 12.0,
    recordedAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'm-1-e',
    projectId: 'proj-a',
    visitId: 'v-1-e',
    participantId: 'p-1',
    weightKg: 9.2,
    heightCm: 73.0,
    muacCm: 14.5,
    recordedAt: '2026-04-15T10:00:00.000Z',
  },
  // p-2 baseline only -> Severe (MUAC < 11.5)
  {
    id: 'm-2-b',
    projectId: 'proj-a',
    visitId: 'v-2-b',
    participantId: 'p-2',
    weightKg: 4.5,
    heightCm: 56.0,
    muacCm: 10.5,
    recordedAt: '2026-01-20T10:00:00.000Z',
  },
  // p-3 endline only -> At Risk (MUAC 13.0)
  {
    id: 'm-3-e',
    projectId: 'proj-b',
    visitId: 'v-3-e',
    participantId: 'p-3',
    weightKg: 11.8,
    heightCm: 84.0,
    muacCm: 13.0,
    recordedAt: '2026-05-01T10:00:00.000Z',
  },
  // p-4 has no visits and no measurements -> Pending
];

describe('participantUtils', () => {
  it('derives phase status and Pending growth status when measurements are absent', () => {
    expect(derivePhaseStatus(true, true)).toBe('both');
    expect(derivePhaseStatus(true, false)).toBe('baseline');
    expect(derivePhaseStatus(false, true)).toBe('endline');
    expect(derivePhaseStatus(false, false)).toBe('pending');

    const rows = buildParticipantRows(projects, participants, visits, measurements);
    const byId = new Map(rows.map((r) => [r.participant.id, r]));

    expect(byId.get('p-1')?.phaseStatus).toBe('both');
    expect(byId.get('p-1')?.latestPhase).toBe('endline');
    expect(byId.get('p-1')?.latestVisitDate).toBe('2026-04-15');
    expect(byId.get('p-1')?.scores.status).toBe('Normal');

    expect(byId.get('p-2')?.phaseStatus).toBe('baseline');
    expect(byId.get('p-2')?.scores.status).toBe('Severe');

    expect(byId.get('p-3')?.phaseStatus).toBe('endline');
    expect(byId.get('p-3')?.scores.status).toBe('At Risk');

    expect(byId.get('p-4')?.phaseStatus).toBe('pending');
    expect(byId.get('p-4')?.latestVisitDate).toBeNull();
    expect(byId.get('p-4')?.scores.status).toBe('Pending');
    expect(byId.get('p-4')?.scores.haz).toBeNull();

    const p2EndlineDetail = buildParticipantPhaseDetail(
      participants[1]!,
      visits.filter((v) => v.participantId === 'p-2'),
      measurements.filter((m) => m.participantId === 'p-2'),
      'endline',
    );
    expect(p2EndlineDetail.visit).toBeNull();
    expect(p2EndlineDetail.scores.status).toBe('Pending');
  });

  it('filters by search (alias and siteCode) and combinations of project, sex, status, and phase', () => {
    const rows = buildParticipantRows(projects, participants, visits, measurements);

    expect(
      filterParticipants(rows, { ...DEFAULT_PARTICIPANT_FILTERS, search: 'site-a2' }).map(
        (r) => r.participant.id,
      ),
    ).toEqual(['p-2']);

    expect(
      filterParticipants(rows, { ...DEFAULT_PARTICIPANT_FILTERS, search: '110' }).map(
        (r) => r.participant.id,
      ),
    ).toEqual(['p-3']);

    expect(
      filterParticipants(rows, {
        search: '',
        projectId: 'proj-b',
        sex: 'male',
        statuses: ['Pending'],
        phase: 'pending',
      }).map((r) => r.participant.id),
    ).toEqual(['p-4']);

    expect(
      filterParticipants(rows, {
        ...DEFAULT_PARTICIPANT_FILTERS,
        projectId: 'proj-a',
        phase: 'both',
        statuses: ['Normal'],
      }).map((r) => r.participant.id),
    ).toEqual(['p-1']);

    // Multi-status filtering returns rows matching any selected status
    expect(
      filterParticipants(rows, {
        ...DEFAULT_PARTICIPANT_FILTERS,
        statuses: ['Severe', 'At Risk'],
      }).map((r) => r.participant.id),
    ).toEqual(['p-2', 'p-3']);
  });

  it('sorts deterministically by alias, ageMonths, siteCode, latestVisitDate, and status severity', () => {
    const rows = buildParticipantRows(projects, participants, visits, measurements);

    expect(sortParticipants(rows, 'alias', 'asc').map((r) => r.participant.alias)).toEqual([
      'Participant 101',
      'Participant 102',
      'Participant 103',
      'Participant 110',
    ]);

    expect(sortParticipants(rows, 'ageMonths', 'desc').map((r) => r.participant.id)).toEqual([
      'p-3',
      'p-1',
      'p-4',
      'p-2',
    ]);

    expect(sortParticipants(rows, 'siteCode', 'asc').map((r) => r.participant.siteCode)).toEqual([
      'SITE-A1',
      'SITE-A2',
      'SITE-B1',
      'SITE-B1',
    ]);

    // Null visit date (p-4) always sorts last
    expect(sortParticipants(rows, 'latestVisitDate', 'desc').map((r) => r.participant.id)).toEqual([
      'p-3',
      'p-1',
      'p-2',
      'p-4',
    ]);
    expect(sortParticipants(rows, 'latestVisitDate', 'asc').map((r) => r.participant.id)).toEqual([
      'p-2',
      'p-1',
      'p-3',
      'p-4',
    ]);

    // Status severity: Severe > Moderate > At Risk > Normal > Pending
    expect(sortParticipants(rows, 'status', 'desc').map((r) => r.scores.status)).toEqual([
      'Severe',
      'At Risk',
      'Normal',
      'Pending',
    ]);
  });

  it('paginates items with bounds clamping and empty-state support', () => {
    const empty = paginateItems([], 2, 15);
    expect(empty).toEqual({
      items: [],
      page: 1,
      pageSize: 15,
      totalItems: 0,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
    });

    const items = Array.from({ length: 35 }, (_, i) => i + 1);
    const page2 = paginateItems(items, 2, 15);
    expect(page2.page).toBe(2);
    expect(page2.totalPages).toBe(3);
    expect(page2.startIndex).toBe(16);
    expect(page2.endIndex).toBe(30);
    expect(page2.items).toHaveLength(15);

    const clamped = paginateItems(items, 99, 15);
    expect(clamped.page).toBe(3);
    expect(clamped.startIndex).toBe(31);
    expect(clamped.endIndex).toBe(35);
    expect(clamped.items).toEqual([31, 32, 33, 34, 35]);
  });

  it('exports alias-only filtered CSV with formula-injection protection', () => {
    const rows = buildParticipantRows(projects, participants, visits, measurements);
    const modifiedRows = rows.map((row, idx) =>
      idx === 0
        ? {
            ...row,
            participant: { ...row.participant, alias: '=SUM(A1:A2)' },
          }
        : row,
    );

    const csv = buildParticipantsCsv(modifiedRows);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'Participant Alias,Caregiver Alias,Project,Site Code,Sex,Age (Months),Birth Cohort,Phase,Latest Visit Date,Weight (kg),Height (cm),MUAC (cm),HAZ,WAZ,WHZ,Status',
    );
    expect(lines[1]).toContain("'=SUM(A1:A2)");
    expect(lines[4]).toContain('Participant 103');
    expect(lines[4]).toContain(',Pending');
  });
});
