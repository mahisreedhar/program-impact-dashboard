import type { GroupSession } from '../domain';
import type { GrowthScoreResult, GrowthStatus } from '../utils/growthScore';
import type { ParticipantAnalyticsRow } from './analyticsMetrics';

export const STATUS_ORDER = ['Severe', 'Moderate', 'At Risk', 'Normal', 'Pending'] as const;

export const STATUS_CHART_COLORS: Readonly<Record<GrowthStatus, string>> = {
  Severe: '#e11d48',
  Moderate: '#d97706',
  'At Risk': '#eab308',
  Normal: '#059669',
  Pending: '#94a3b8',
};

export type OutcomeDirection = 'improved' | 'unchanged' | 'worsened';

export interface PairedOutcomeEntry {
  participantId: string;
  baseline: GrowthScoreResult;
  endline: GrowthScoreResult;
}

export interface PairedOutcomeShiftSummary {
  pairedCount: number;
  improvedCount: number;
  unchangedCount: number;
  worsenedCount: number;
  improvedPct: number;
  unchangedPct: number;
  worsenedPct: number;
  meanDeltaHaz: number | null;
  meanDeltaWaz: number | null;
  meanDeltaWhz: number | null;
  meanDeltaMuac: number | null;
  byParticipantId: Readonly<Record<string, OutcomeDirection>>;
}

export type ZScoreMetric = 'haz' | 'waz' | 'whz';

export interface ZScoreHistogramBucket {
  bucket: string;
  count: number;
  percentage: number;
  belowThreshold: boolean;
}

export type ZScoreHistograms = Readonly<Record<ZScoreMetric, readonly ZScoreHistogramBucket[]>>;

export type BreakdownDimension = 'site' | 'age' | 'sex';

export interface DemographicBreakdownRow {
  group: string;
  total: number;
  Severe: number;
  Moderate: number;
  'At Risk': number;
  Normal: number;
  Pending: number;
}

export type DemographicBreakdowns = Readonly<
  Record<BreakdownDimension, readonly DemographicBreakdownRow[]>
>;

export interface StatusCompositionSlice {
  status: GrowthStatus;
  count: number;
  percentage: number;
}

export interface StatusCompositionSummary {
  totalParticipants: number;
  assessedCount: number;
  slices: readonly StatusCompositionSlice[];
}

export interface SessionAttendanceCohort {
  key: 'attended' | 'not_attended';
  label: string;
  participantCount: number;
  assessedCount: number;
  normalCount: number;
  normalRatePct: number;
  pairedCount: number;
  improvedCount: number;
  improvedRatePct: number;
}

export interface SessionAttendanceOutcomesSummary {
  totalSessions: number;
  cohorts: readonly [SessionAttendanceCohort, SessionAttendanceCohort];
  normalRateDeltaPct: number;
  improvedRateDeltaPct: number;
}

const STATUS_TIER_RANK: Readonly<Record<Exclude<GrowthStatus, 'Pending'>, number>> = {
  Severe: 0,
  Moderate: 1,
  'At Risk': 2,
  Normal: 3,
};

const Z_SCORE_CHANGE_THRESHOLD = 0.25;

const HISTOGRAM_BUCKET_DEFS: readonly {
  bucket: string;
  belowThreshold: boolean;
  matches: (z: number) => boolean;
}[] = [
  { bucket: '< -3', belowThreshold: true, matches: (z) => z < -3 },
  { bucket: '-3 to -2', belowThreshold: true, matches: (z) => z >= -3 && z < -2 },
  { bucket: '-2 to -1', belowThreshold: false, matches: (z) => z >= -2 && z < -1 },
  { bucket: '-1 to 0', belowThreshold: false, matches: (z) => z >= -1 && z < 0 },
  { bucket: '0 to +1', belowThreshold: false, matches: (z) => z >= 0 && z <= 1 },
  { bucket: '> +1', belowThreshold: false, matches: (z) => z > 1 },
];

const AGE_BANDS = ['0–11m', '12–23m', '24–35m', '36–60m'] as const;

function toPct(count: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((count / total) * 100);
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function meanDelta(deltas: readonly number[]): number | null {
  if (deltas.length === 0) {
    return null;
  }
  const sum = deltas.reduce((acc, val) => acc + val, 0);
  return roundTwo(sum / deltas.length);
}

function classifyOutcomeDirection(
  baseline: GrowthScoreResult,
  endline: GrowthScoreResult,
): OutcomeDirection {
  if (baseline.status !== 'Pending' && endline.status !== 'Pending') {
    const baseRank = STATUS_TIER_RANK[baseline.status];
    const endRank = STATUS_TIER_RANK[endline.status];
    if (endRank > baseRank) {
      return 'improved';
    }
    if (endRank < baseRank) {
      return 'worsened';
    }
  }

  const zDeltas: number[] = [];
  if (baseline.haz !== null && endline.haz !== null) {
    zDeltas.push(endline.haz - baseline.haz);
  }
  if (baseline.waz !== null && endline.waz !== null) {
    zDeltas.push(endline.waz - baseline.waz);
  }
  if (baseline.whz !== null && endline.whz !== null) {
    zDeltas.push(endline.whz - baseline.whz);
  }

  const avgZDelta = meanDelta(zDeltas);
  if (avgZDelta === null) {
    return 'unchanged';
  }
  if (avgZDelta >= Z_SCORE_CHANGE_THRESHOLD) {
    return 'improved';
  }
  if (avgZDelta <= -Z_SCORE_CHANGE_THRESHOLD) {
    return 'worsened';
  }
  return 'unchanged';
}

/**
 * Computes paired baseline-to-endline outcome shifts and mean anthropometric deltas.
 */
export function computePairedOutcomeShift(
  pairedEntries: readonly PairedOutcomeEntry[],
): PairedOutcomeShiftSummary {
  const hazDeltas: number[] = [];
  const wazDeltas: number[] = [];
  const whzDeltas: number[] = [];
  const muacDeltas: number[] = [];
  const byParticipantId: Record<string, OutcomeDirection> = {};

  let improvedCount = 0;
  let unchangedCount = 0;
  let worsenedCount = 0;

  for (const entry of pairedEntries) {
    const direction = classifyOutcomeDirection(entry.baseline, entry.endline);
    byParticipantId[entry.participantId] = direction;

    if (direction === 'improved') improvedCount++;
    else if (direction === 'worsened') worsenedCount++;
    else unchangedCount++;

    if (entry.baseline.haz !== null && entry.endline.haz !== null) {
      hazDeltas.push(entry.endline.haz - entry.baseline.haz);
    }
    if (entry.baseline.waz !== null && entry.endline.waz !== null) {
      wazDeltas.push(entry.endline.waz - entry.baseline.waz);
    }
    if (entry.baseline.whz !== null && entry.endline.whz !== null) {
      whzDeltas.push(entry.endline.whz - entry.baseline.whz);
    }
    if (entry.baseline.muacCm !== null && entry.endline.muacCm !== null) {
      muacDeltas.push(entry.endline.muacCm - entry.baseline.muacCm);
    }
  }

  const pairedCount = pairedEntries.length;

  return {
    pairedCount,
    improvedCount,
    unchangedCount,
    worsenedCount,
    improvedPct: toPct(improvedCount, pairedCount),
    unchangedPct: toPct(unchangedCount, pairedCount),
    worsenedPct: toPct(worsenedCount, pairedCount),
    meanDeltaHaz: meanDelta(hazDeltas),
    meanDeltaWaz: meanDelta(wazDeltas),
    meanDeltaWhz: meanDelta(whzDeltas),
    meanDeltaMuac: meanDelta(muacDeltas),
    byParticipantId,
  };
}

function buildHistogramForMetric(
  rows: readonly ParticipantAnalyticsRow[],
  metric: ZScoreMetric,
): ZScoreHistogramBucket[] {
  const values: number[] = [];
  for (const row of rows) {
    if (row.phase === null) {
      continue;
    }
    const z = row.scores[metric];
    if (z !== null) {
      values.push(z);
    }
  }

  const total = values.length;
  return HISTOGRAM_BUCKET_DEFS.map((def) => {
    const count = values.filter(def.matches).length;
    return {
      bucket: def.bucket,
      count,
      percentage: toPct(count, total),
      belowThreshold: def.belowThreshold,
    };
  });
}

/**
 * Bins assessed participants' latest HAZ, WAZ, and WHZ values into 6 standardized z-score buckets.
 */
export function computeZScoreHistograms(
  rows: readonly ParticipantAnalyticsRow[],
): ZScoreHistograms {
  return {
    haz: buildHistogramForMetric(rows, 'haz'),
    waz: buildHistogramForMetric(rows, 'waz'),
    whz: buildHistogramForMetric(rows, 'whz'),
  };
}

function getAgeBand(ageMonths: number): (typeof AGE_BANDS)[number] {
  if (ageMonths <= 11) return '0–11m';
  if (ageMonths <= 23) return '12–23m';
  if (ageMonths <= 35) return '24–35m';
  return '36–60m';
}

function createEmptyBreakdownRow(group: string): DemographicBreakdownRow {
  return {
    group,
    total: 0,
    Severe: 0,
    Moderate: 0,
    'At Risk': 0,
    Normal: 0,
    Pending: 0,
  };
}

function aggregateByKey(
  rows: readonly ParticipantAnalyticsRow[],
  orderedKeys: readonly string[],
  getKey: (row: ParticipantAnalyticsRow) => string,
): DemographicBreakdownRow[] {
  const map = new Map<string, DemographicBreakdownRow>();
  for (const key of orderedKeys) {
    map.set(key, createEmptyBreakdownRow(key));
  }

  for (const row of rows) {
    const key = getKey(row);
    let entry = map.get(key);
    if (!entry) {
      entry = createEmptyBreakdownRow(key);
      map.set(key, entry);
    }
    entry.total++;
    entry[row.scores.status]++;
  }

  return [...map.values()];
}

/**
 * Disaggregates cohort nutrition status counts by site, age band, and sex.
 */
export function computeDemographicBreakdowns(
  rows: readonly ParticipantAnalyticsRow[],
): DemographicBreakdowns {
  const siteKeys = Array.from(new Set(rows.map((r) => r.siteCode))).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

  return {
    site: aggregateByKey(rows, siteKeys, (r) => r.siteCode),
    age: aggregateByKey(rows, AGE_BANDS, (r) => getAgeBand(r.ageMonths)),
    sex: aggregateByKey(rows, ['Female', 'Male'], (r) => (r.sex === 'female' ? 'Female' : 'Male')),
  };
}

/**
 * Computes nutrition status counts and percentages for the active cohort.
 */
export function computeStatusComposition(
  rows: readonly ParticipantAnalyticsRow[],
): StatusCompositionSummary {
  const counts: Record<GrowthStatus, number> = {
    Severe: 0,
    Moderate: 0,
    'At Risk': 0,
    Normal: 0,
    Pending: 0,
  };

  let assessedCount = 0;
  for (const row of rows) {
    counts[row.scores.status]++;
    if (row.phase !== null) {
      assessedCount++;
    }
  }

  const totalParticipants = rows.length;
  const slices: StatusCompositionSlice[] = STATUS_ORDER.map((status) => ({
    status,
    count: counts[status],
    percentage: toPct(counts[status], totalParticipants),
  }));

  return {
    totalParticipants,
    assessedCount,
    slices,
  };
}

function summarizeAttendanceCohort(
  key: 'attended' | 'not_attended',
  label: string,
  cohortRows: readonly ParticipantAnalyticsRow[],
  pairedOutcomeByParticipantId: Readonly<Record<string, OutcomeDirection>>,
): SessionAttendanceCohort {
  let assessedCount = 0;
  let normalCount = 0;
  let pairedCount = 0;
  let improvedCount = 0;

  for (const row of cohortRows) {
    if (row.phase !== null) {
      assessedCount++;
      if (row.scores.status === 'Normal') {
        normalCount++;
      }
    }
    const pairedDirection = pairedOutcomeByParticipantId[row.participantId];
    if (pairedDirection !== undefined) {
      pairedCount++;
      if (pairedDirection === 'improved') {
        improvedCount++;
      }
    }
  }

  return {
    key,
    label,
    participantCount: cohortRows.length,
    assessedCount,
    normalCount,
    normalRatePct: toPct(normalCount, assessedCount),
    pairedCount,
    improvedCount,
    improvedRatePct: toPct(improvedCount, pairedCount),
  };
}

/**
 * Compares Normal-status and endline improvement rates between participants with >=1 vs 0 group sessions.
 */
export function computeSessionAttendanceOutcomes(
  rows: readonly ParticipantAnalyticsRow[],
  groupSessions: readonly Pick<GroupSession, 'attendeeParticipantIds'>[],
  pairedOutcomeByParticipantId: Readonly<Record<string, OutcomeDirection>>,
): SessionAttendanceOutcomesSummary {
  const attendedIds = new Set<string>();
  for (const session of groupSessions) {
    for (const id of session.attendeeParticipantIds) {
      attendedIds.add(id);
    }
  }

  const attendedRows: ParticipantAnalyticsRow[] = [];
  const notAttendedRows: ParticipantAnalyticsRow[] = [];
  for (const row of rows) {
    if (attendedIds.has(row.participantId)) {
      attendedRows.push(row);
    } else {
      notAttendedRows.push(row);
    }
  }

  const attended = summarizeAttendanceCohort(
    'attended',
    '≥ 1 Session',
    attendedRows,
    pairedOutcomeByParticipantId,
  );
  const notAttended = summarizeAttendanceCohort(
    'not_attended',
    '0 Sessions',
    notAttendedRows,
    pairedOutcomeByParticipantId,
  );

  return {
    totalSessions: groupSessions.length,
    cohorts: [attended, notAttended],
    normalRateDeltaPct: attended.normalRatePct - notAttended.normalRatePct,
    improvedRateDeltaPct: attended.improvedRatePct - notAttended.improvedRatePct,
  };
}
