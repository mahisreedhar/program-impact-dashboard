import { describe, expect, it } from 'vitest';
import { generateSeedData } from '../data';
import type { GroupSession } from '../domain';
import type { GrowthScoreResult } from '../utils/growthScore';
import {
  computeDemographicBreakdowns,
  computePairedOutcomeShift,
  computeSessionAttendanceOutcomes,
  computeStatusComposition,
  computeZScoreHistograms,
  type PairedOutcomeEntry,
} from './analyticsBreakdowns';
import { buildProjectAnalytics, type ParticipantAnalyticsRow } from './analyticsMetrics';

function makeScores(overrides: Partial<GrowthScoreResult> = {}): GrowthScoreResult {
  return {
    haz: 0,
    waz: 0,
    whz: 0,
    muacCm: 14.5,
    stunted: false,
    underweight: false,
    wasted: false,
    severeAcuteMalnutrition: false,
    moderateAcuteMalnutrition: false,
    acuteMalnutrition: false,
    status: 'Normal',
    ...overrides,
  };
}

function makeRow(overrides: Partial<ParticipantAnalyticsRow> = {}): ParticipantAnalyticsRow {
  return {
    participantId: 'part-1',
    alias: 'Participant 1',
    siteCode: 'SITE-A1',
    sex: 'female',
    ageMonths: 18,
    phase: 'endline',
    visitDate: '2026-04-01',
    weightKg: 10.2,
    heightCm: 80.5,
    muacCm: 14.2,
    scores: makeScores(),
    ...overrides,
  };
}

describe('computePairedOutcomeShift', () => {
  it('returns zeroed counts and null mean deltas for 0 paired visits', () => {
    const result = computePairedOutcomeShift([]);

    expect(result.pairedCount).toBe(0);
    expect(result.improvedCount).toBe(0);
    expect(result.unchangedCount).toBe(0);
    expect(result.worsenedCount).toBe(0);
    expect(result.improvedPct).toBe(0);
    expect(result.unchangedPct).toBe(0);
    expect(result.worsenedPct).toBe(0);
    expect(result.meanDeltaHaz).toBeNull();
    expect(result.meanDeltaWaz).toBeNull();
    expect(result.meanDeltaWhz).toBeNull();
    expect(result.meanDeltaMuac).toBeNull();
    expect(result.byParticipantId).toEqual({});
  });

  it('classifies status tier shifts, same-tier z-score movement, and mean deltas', () => {
    const entries: PairedOutcomeEntry[] = [
      // Tier improved: Moderate -> Normal
      {
        participantId: 'p-tier-up',
        baseline: makeScores({ status: 'Moderate', haz: -2.2, waz: -1.8, whz: -1.4, muacCm: 12.1 }),
        endline: makeScores({ status: 'Normal', haz: -0.9, waz: -0.7, whz: -0.5, muacCm: 13.8 }),
      },
      // Tier worsened: At Risk -> Severe
      {
        participantId: 'p-tier-down',
        baseline: makeScores({ status: 'At Risk', haz: -1.3, waz: -1.1, whz: -1.2, muacCm: 13.1 }),
        endline: makeScores({ status: 'Severe', haz: -3.2, waz: -2.6, whz: -2.4, muacCm: 11.2 }),
      },
      // Same tier (Normal -> Normal), mean delta >= +0.25 -> improved
      {
        participantId: 'p-z-up',
        baseline: makeScores({ status: 'Normal', haz: -0.8, waz: -0.6, whz: -0.5, muacCm: 14.0 }),
        endline: makeScores({ status: 'Normal', haz: -0.4, waz: -0.2, whz: -0.1, muacCm: 14.5 }),
      },
      // Same tier (Normal -> Normal), mean delta within (-0.25, +0.25) -> unchanged
      {
        participantId: 'p-flat',
        baseline: makeScores({ status: 'Normal', haz: 0.1, waz: 0.2, whz: 0.0, muacCm: 14.8 }),
        endline: makeScores({ status: 'Normal', haz: 0.2, waz: 0.2, whz: 0.1, muacCm: 14.9 }),
      },
      // Same tier (Normal -> Normal), mean delta <= -0.25 -> worsened
      {
        participantId: 'p-z-down',
        baseline: makeScores({ status: 'Normal', haz: 0.5, waz: 0.4, whz: 0.3, muacCm: 15.0 }),
        endline: makeScores({ status: 'Normal', haz: 0.1, waz: 0.0, whz: -0.1, muacCm: 14.4 }),
      },
    ];

    const result = computePairedOutcomeShift(entries);

    expect(result.pairedCount).toBe(5);
    expect(result.improvedCount).toBe(2);
    expect(result.unchangedCount).toBe(1);
    expect(result.worsenedCount).toBe(2);
    expect(result.improvedPct).toBe(40);
    expect(result.unchangedPct).toBe(20);
    expect(result.worsenedPct).toBe(40);
    expect(result.byParticipantId).toEqual({
      'p-tier-up': 'improved',
      'p-tier-down': 'worsened',
      'p-z-up': 'improved',
      'p-flat': 'unchanged',
      'p-z-down': 'worsened',
    });
    expect(result.meanDeltaHaz).toBe(-0.1);
    expect(result.meanDeltaWaz).toBe(-0.08);
    expect(result.meanDeltaWhz).toBe(-0.04);
    expect(result.meanDeltaMuac).toBe(-0.04);
  });
});

describe('computeZScoreHistograms', () => {
  it('returns 6 zeroed buckets per metric when there are 0 assessed rows', () => {
    const histograms = computeZScoreHistograms([makeRow({ phase: null })]);

    for (const metric of ['haz', 'waz', 'whz'] as const) {
      expect(histograms[metric]).toHaveLength(6);
      expect(histograms[metric].every((b) => b.count === 0 && b.percentage === 0)).toBe(true);
    }
  });

  it('bins exact z-score boundary values and marks buckets below -2 SD', () => {
    const boundaryValues = [-3.01, -3, -2, -1, 0, 1, 1.01];
    const rows = boundaryValues.map((z, idx) =>
      makeRow({
        participantId: `p-${idx}`,
        scores: makeScores({ haz: z, waz: -2.5, whz: null }),
      }),
    );

    const histograms = computeZScoreHistograms(rows);

    expect(histograms.haz).toEqual([
      { bucket: '< -3', count: 1, percentage: 14, belowThreshold: true },
      { bucket: '-3 to -2', count: 1, percentage: 14, belowThreshold: true },
      { bucket: '-2 to -1', count: 1, percentage: 14, belowThreshold: false },
      { bucket: '-1 to 0', count: 1, percentage: 14, belowThreshold: false },
      { bucket: '0 to +1', count: 2, percentage: 29, belowThreshold: false },
      { bucket: '> +1', count: 1, percentage: 14, belowThreshold: false },
    ]);

    expect(histograms.waz[1]).toEqual({
      bucket: '-3 to -2',
      count: 7,
      percentage: 100,
      belowThreshold: true,
    });
    expect(histograms.whz.every((b) => b.count === 0)).toBe(true);
  });
});

describe('computeDemographicBreakdowns', () => {
  it('handles 0 participants with empty site list and zeroed age/sex bands', () => {
    const result = computeDemographicBreakdowns([]);

    expect(result.site).toEqual([]);
    expect(result.age.map((g) => g.group)).toEqual(['0–11m', '12–23m', '24–35m', '36–60m']);
    expect(result.age.every((g) => g.total === 0)).toBe(true);
    expect(result.sex.map((g) => g.group)).toEqual(['Female', 'Male']);
    expect(result.sex.every((g) => g.total === 0)).toBe(true);
  });

  it('disaggregates all 4 age bands, sex, and sorted sites across all 5 statuses', () => {
    const rows: ParticipantAnalyticsRow[] = [
      makeRow({
        participantId: 'p1',
        siteCode: 'SITE-A2',
        ageMonths: 6,
        sex: 'female',
        scores: makeScores({ status: 'Severe' }),
      }),
      makeRow({
        participantId: 'p2',
        siteCode: 'SITE-A1',
        ageMonths: 12,
        sex: 'male',
        scores: makeScores({ status: 'Moderate' }),
      }),
      makeRow({
        participantId: 'p3',
        siteCode: 'SITE-A1',
        ageMonths: 35,
        sex: 'female',
        scores: makeScores({ status: 'At Risk' }),
      }),
      makeRow({
        participantId: 'p4',
        siteCode: 'SITE-A2',
        ageMonths: 60,
        sex: 'male',
        phase: null,
        scores: makeScores({ status: 'Pending' }),
      }),
    ];

    const result = computeDemographicBreakdowns(rows);

    expect(result.site).toEqual([
      {
        group: 'SITE-A1',
        total: 2,
        Severe: 0,
        Moderate: 1,
        'At Risk': 1,
        Normal: 0,
        Pending: 0,
      },
      {
        group: 'SITE-A2',
        total: 2,
        Severe: 1,
        Moderate: 0,
        'At Risk': 0,
        Normal: 0,
        Pending: 1,
      },
    ]);

    expect(result.age.map((r) => [r.group, r.total])).toEqual([
      ['0–11m', 1],
      ['12–23m', 1],
      ['24–35m', 1],
      ['36–60m', 1],
    ]);

    expect(result.sex).toEqual([
      {
        group: 'Female',
        total: 2,
        Severe: 1,
        Moderate: 0,
        'At Risk': 1,
        Normal: 0,
        Pending: 0,
      },
      {
        group: 'Male',
        total: 2,
        Severe: 0,
        Moderate: 1,
        'At Risk': 0,
        Normal: 0,
        Pending: 1,
      },
    ]);
  });
});

describe('computeStatusComposition', () => {
  it('computes status counts, percentages, and assessed count', () => {
    const rows: ParticipantAnalyticsRow[] = [
      makeRow({ participantId: 'p1', scores: makeScores({ status: 'Normal' }) }),
      makeRow({ participantId: 'p2', scores: makeScores({ status: 'Normal' }) }),
      makeRow({ participantId: 'p3', scores: makeScores({ status: 'Moderate' }) }),
      makeRow({
        participantId: 'p4',
        phase: null,
        scores: makeScores({ status: 'Pending' }),
      }),
    ];

    const composition = computeStatusComposition(rows);
    expect(composition.totalParticipants).toBe(4);
    expect(composition.assessedCount).toBe(3);
    expect(composition.slices).toEqual([
      { status: 'Severe', count: 0, percentage: 0 },
      { status: 'Moderate', count: 1, percentage: 25 },
      { status: 'At Risk', count: 0, percentage: 0 },
      { status: 'Normal', count: 2, percentage: 50 },
      { status: 'Pending', count: 1, percentage: 25 },
    ]);
  });

  it('handles 0 participants cleanly', () => {
    const composition = computeStatusComposition([]);
    expect(composition.totalParticipants).toBe(0);
    expect(composition.assessedCount).toBe(0);
    expect(composition.slices.every((s) => s.count === 0 && s.percentage === 0)).toBe(true);
  });
});

describe('computeSessionAttendanceOutcomes', () => {
  it('handles 0 sessions and 0 participants', () => {
    const empty = computeSessionAttendanceOutcomes([], [], {});
    expect(empty.totalSessions).toBe(0);
    expect(empty.cohorts[0].participantCount).toBe(0);
    expect(empty.cohorts[1].participantCount).toBe(0);
    expect(empty.normalRateDeltaPct).toBe(0);
    expect(empty.improvedRateDeltaPct).toBe(0);
  });

  it('compares Normal-status and endline improvement rates for >=1 vs 0 sessions', () => {
    const rows: ParticipantAnalyticsRow[] = [
      makeRow({ participantId: 'p1', scores: makeScores({ status: 'Normal' }) }),
      makeRow({ participantId: 'p2', scores: makeScores({ status: 'Normal' }) }),
      makeRow({ participantId: 'p3', scores: makeScores({ status: 'Moderate' }) }),
      makeRow({ participantId: 'p4', scores: makeScores({ status: 'Severe' }) }),
    ];
    const sessions: Pick<GroupSession, 'attendeeParticipantIds'>[] = [
      { attendeeParticipantIds: ['p1', 'p2'] },
      { attendeeParticipantIds: ['p2'] },
    ];
    const pairedById = {
      p1: 'improved',
      p2: 'unchanged',
      p3: 'unchanged',
      p4: 'worsened',
    } as const;

    const result = computeSessionAttendanceOutcomes(rows, sessions, pairedById);
    expect(result.totalSessions).toBe(2);
    expect(result.cohorts[0]).toEqual({
      key: 'attended',
      label: '≥ 1 Session',
      participantCount: 2,
      assessedCount: 2,
      normalCount: 2,
      normalRatePct: 100,
      pairedCount: 2,
      improvedCount: 1,
      improvedRatePct: 50,
    });
    expect(result.cohorts[1]).toEqual({
      key: 'not_attended',
      label: '0 Sessions',
      participantCount: 2,
      assessedCount: 2,
      normalCount: 0,
      normalRatePct: 0,
      pairedCount: 2,
      improvedCount: 0,
      improvedRatePct: 0,
    });
    expect(result.normalRateDeltaPct).toBe(100);
    expect(result.improvedRateDeltaPct).toBe(50);
  });

  it('computes all 5 expanded summaries on seeded Lakeside North data', () => {
    const seed = generateSeedData();
    const projectId = 'proj-north';
    const summary = buildProjectAnalytics({
      participants: seed.participants.filter((p) => p.projectId === projectId),
      visits: seed.visits.filter((v) => v.projectId === projectId),
      measurements: seed.measurements.filter((m) => m.projectId === projectId),
      groupSessions: seed.groupSessions.filter((s) => s.projectId === projectId),
    });

    expect(summary.pairedOutcomeShift.pairedCount).toBeGreaterThan(0);
    expect(summary.statusComposition.totalParticipants).toBe(44);
    expect(summary.demographicBreakdowns.site).toHaveLength(2);
    expect(summary.sessionAttendanceOutcomes.totalSessions).toBeGreaterThan(0);
    expect(summary.zScoreHistograms.haz.reduce((sum, b) => sum + b.count, 0)).toBe(44);
  });
});
