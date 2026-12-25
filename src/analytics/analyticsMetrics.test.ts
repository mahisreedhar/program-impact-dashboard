import { describe, expect, it } from 'vitest';
import { generateSeedData } from '../data';
import type { Measurement, Participant, Visit } from '../domain';
import { buildAnalyticsCsv, buildProjectAnalytics, filterAnalyticsRows } from './analyticsMetrics';

describe('buildProjectAnalytics', () => {
  it('returns zeroed metrics for an empty project snapshot', () => {
    const summary = buildProjectAnalytics({
      participants: [],
      visits: [],
      measurements: [],
    });

    expect(summary.totalParticipants).toBe(0);
    expect(summary.assessedCount).toBe(0);
    expect(summary.baselineAssessed).toBe(0);
    expect(summary.endlineAssessed).toBe(0);
    expect(summary.rows).toEqual([]);
    for (const kpi of summary.kpis) {
      expect(kpi.count).toBe(0);
      expect(kpi.percentage).toBe(0);
    }
    for (const datum of summary.phaseComparison) {
      expect(datum.baselineCount).toBe(0);
      expect(datum.endlineCount).toBe(0);
      expect(datum.baselinePct).toBe(0);
      expect(datum.endlinePct).toBe(0);
    }
  });

  it('marks participants without measurements as Pending and excludes them from assessed filter', () => {
    const participant: Participant = {
      id: 'part-1',
      projectId: 'proj-1',
      alias: 'Participant 1',
      caregiverAlias: 'Caregiver 1',
      sex: 'female',
      ageMonths: 24,
      birthCohort: '2024-01',
      siteCode: 'SITE-A1',
      enrolledAt: '2026-01-10',
    };

    const summary = buildProjectAnalytics({
      participants: [participant],
      visits: [],
      measurements: [],
    });

    expect(summary.totalParticipants).toBe(1);
    expect(summary.assessedCount).toBe(0);
    expect(summary.rows[0]?.scores.status).toBe('Pending');
    expect(filterAnalyticsRows(summary.rows, 'assessed')).toHaveLength(0);
    expect(filterAnalyticsRows(summary.rows, null)).toHaveLength(1);
  });

  it('prefers endline over baseline for latest row while comparing both phases separately', () => {
    const participant: Participant = {
      id: 'part-1',
      projectId: 'proj-1',
      alias: 'Participant 1',
      caregiverAlias: 'Caregiver 1',
      sex: 'female',
      ageMonths: 24,
      birthCohort: '2024-01',
      siteCode: 'SITE-A1',
      enrolledAt: '2026-01-10',
    };
    const visits: Visit[] = [
      {
        id: 'v-base',
        projectId: 'proj-1',
        participantId: 'part-1',
        phase: 'baseline',
        date: '2026-01-12',
        recordedByStaffId: 'staff-03',
      },
      {
        id: 'v-end',
        projectId: 'proj-1',
        participantId: 'part-1',
        phase: 'endline',
        date: '2026-04-12',
        recordedByStaffId: 'staff-03',
      },
    ];
    const measurements: Measurement[] = [
      {
        id: 'm-base',
        projectId: 'proj-1',
        visitId: 'v-base',
        participantId: 'part-1',
        heightCm: 65.0, // stunted
        weightKg: 6.2, // underweight & wasted
        muacCm: 11.2, // SAM
        recordedAt: '2026-01-12T09:00:00.000Z',
      },
      {
        id: 'm-end',
        projectId: 'proj-1',
        visitId: 'v-end',
        participantId: 'part-1',
        heightCm: 72.8, // normal
        weightKg: 9.16, // normal
        muacCm: 14.2, // normal
        recordedAt: '2026-04-12T09:00:00.000Z',
      },
    ];

    const summary = buildProjectAnalytics({ participants: [participant], visits, measurements });

    expect(summary.baselineAssessed).toBe(1);
    expect(summary.endlineAssessed).toBe(1);
    expect(summary.rows[0]?.phase).toBe('endline');
    expect(summary.rows[0]?.scores.status).toBe('Normal');

    const stuntedPhase = summary.phaseComparison.find((d) => d.indicator === 'Stunted');
    expect(stuntedPhase).toEqual({
      indicator: 'Stunted',
      baselineCount: 1,
      endlineCount: 0,
      baselinePct: 100,
      endlinePct: 0,
    });

    expect(filterAnalyticsRows(summary.rows, 'assessed')).toHaveLength(1);
    expect(filterAnalyticsRows(summary.rows, 'stunted')).toHaveLength(0);
  });

  it('produces non-zero cohorts and safe CSV output on seeded Lakeside North data', () => {
    const seed = generateSeedData();
    const projectId = 'proj-north';
    const summary = buildProjectAnalytics({
      participants: seed.participants.filter((p) => p.projectId === projectId),
      visits: seed.visits.filter((v) => v.projectId === projectId),
      measurements: seed.measurements.filter((m) => m.projectId === projectId),
    });

    expect(summary.totalParticipants).toBe(44);
    expect(summary.assessedCount).toBe(44);
    for (const kpi of summary.kpis) {
      expect(kpi.count).toBeGreaterThan(0);
      expect(Number.isFinite(kpi.percentage)).toBe(true);
    }

    const csv = buildAnalyticsCsv(filterAnalyticsRows(summary.rows, 'stunted'));
    const lines = csv.split('\r\n');
    expect(lines[0]).toContain('Participant Alias,Site Code');
    expect(lines[0]).not.toContain('Caregiver');
    expect(lines.length).toBeGreaterThan(1);
    // Negative HAZ values should be neutralized with a leading single quote
    expect(csv).toMatch(/,'-\d+\.\d{2}/);
  });
});
