import type { GroupSession, Measurement, Participant, Sex, Visit, VisitPhase } from '../domain';
import type { ProjectAnalyticsSnapshot } from '../repositories';
import { buildCsv } from '../utils/csvExport';
import { computeGrowthScores, type GrowthScoreResult } from '../utils/growthScore';
import {
  computeDemographicBreakdowns,
  computePairedOutcomeShift,
  computeSessionAttendanceOutcomes,
  computeStatusComposition,
  computeZScoreHistograms,
  type DemographicBreakdowns,
  type PairedOutcomeEntry,
  type PairedOutcomeShiftSummary,
  type SessionAttendanceOutcomesSummary,
  type StatusCompositionSummary,
  type ZScoreHistograms,
} from './analyticsBreakdowns';

export type CohortFilterKey =
  'assessed' | 'stunted' | 'underweight' | 'wasted' | 'acute_malnutrition';

export interface ParticipantAnalyticsRow {
  participantId: string;
  alias: string;
  siteCode: string;
  sex: Sex;
  ageMonths: number;
  phase: VisitPhase | null;
  visitDate: string | null;
  weightKg: number | null;
  heightCm: number | null;
  muacCm: number | null;
  scores: GrowthScoreResult;
}

export interface KpiMetricSummary {
  key: CohortFilterKey;
  label: string;
  count: number;
  percentage: number;
  detail: string;
}

export interface PhaseComparisonDatum {
  indicator: string;
  baselinePct: number;
  endlinePct: number;
  baselineCount: number;
  endlineCount: number;
}

export interface ProjectAnalyticsSummary {
  totalParticipants: number;
  assessedCount: number;
  baselineAssessed: number;
  endlineAssessed: number;
  kpis: readonly KpiMetricSummary[];
  phaseComparison: readonly PhaseComparisonDatum[];
  pairedOutcomeShift: PairedOutcomeShiftSummary;
  zScoreHistograms: ZScoreHistograms;
  demographicBreakdowns: DemographicBreakdowns;
  statusComposition: StatusCompositionSummary;
  sessionAttendanceOutcomes: SessionAttendanceOutcomesSummary;
  rows: readonly ParticipantAnalyticsRow[];
}

interface AssessedEntry {
  phase: VisitPhase;
  visitDate: string;
  recordedAt: string;
  measurement: Measurement;
  scores: GrowthScoreResult;
}

function toPercentage(count: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.round((count / total) * 100);
}

function isNewerEntry(candidate: AssessedEntry, current: AssessedEntry | undefined): boolean {
  if (!current) {
    return true;
  }
  if (candidate.phase !== current.phase) {
    return candidate.phase === 'endline';
  }
  const dateDiff = candidate.visitDate.localeCompare(current.visitDate);
  if (dateDiff !== 0) {
    return dateDiff > 0;
  }
  return candidate.recordedAt.localeCompare(current.recordedAt) > 0;
}

function summarizePhase(entries: readonly AssessedEntry[]) {
  const total = entries.length;
  let stunted = 0;
  let underweight = 0;
  let wasted = 0;
  let acute = 0;

  for (const entry of entries) {
    if (entry.scores.stunted) stunted++;
    if (entry.scores.underweight) underweight++;
    if (entry.scores.wasted) wasted++;
    if (entry.scores.acuteMalnutrition) acute++;
  }

  return { total, stunted, underweight, wasted, acute };
}

/**
 * Computes pure cohort analytics (KPIs, baseline vs. endline comparison, and participant rows)
 * from a project analytics snapshot.
 */
export function buildProjectAnalytics(
  snapshot: Pick<ProjectAnalyticsSnapshot, 'participants' | 'visits' | 'measurements'> & {
    groupSessions?: readonly GroupSession[];
  },
): ProjectAnalyticsSummary {
  const participantsById = new Map<string, Participant>(
    snapshot.participants.map((p) => [p.id, p]),
  );
  const visitsById = new Map<string, Visit>(snapshot.visits.map((v) => [v.id, v]));

  const latestOverall = new Map<string, AssessedEntry>();
  const latestByPhase: Record<VisitPhase, Map<string, AssessedEntry>> = {
    baseline: new Map(),
    endline: new Map(),
  };

  for (const measurement of snapshot.measurements) {
    const participant = participantsById.get(measurement.participantId);
    const visit = visitsById.get(measurement.visitId);
    if (!participant || !visit || visit.participantId !== participant.id) {
      continue;
    }

    const scores = computeGrowthScores({
      sex: participant.sex,
      ageMonths: participant.ageMonths,
      weightKg: measurement.weightKg,
      heightCm: measurement.heightCm,
      muacCm: measurement.muacCm,
    });

    const entry: AssessedEntry = {
      phase: visit.phase,
      visitDate: visit.date,
      recordedAt: measurement.recordedAt,
      measurement,
      scores,
    };

    if (isNewerEntry(entry, latestOverall.get(participant.id))) {
      latestOverall.set(participant.id, entry);
    }
    const phaseMap = latestByPhase[visit.phase];
    if (isNewerEntry(entry, phaseMap.get(participant.id))) {
      phaseMap.set(participant.id, entry);
    }
  }

  const rows: ParticipantAnalyticsRow[] = [...snapshot.participants]
    .sort((a, b) => a.alias.localeCompare(b.alias, undefined, { numeric: true }))
    .map((participant) => {
      const latest = latestOverall.get(participant.id);
      if (!latest) {
        return {
          participantId: participant.id,
          alias: participant.alias,
          siteCode: participant.siteCode,
          sex: participant.sex,
          ageMonths: participant.ageMonths,
          phase: null,
          visitDate: null,
          weightKg: null,
          heightCm: null,
          muacCm: null,
          scores: computeGrowthScores({
            sex: participant.sex,
            ageMonths: participant.ageMonths,
            weightKg: null,
            heightCm: null,
            muacCm: null,
          }),
        };
      }

      return {
        participantId: participant.id,
        alias: participant.alias,
        siteCode: participant.siteCode,
        sex: participant.sex,
        ageMonths: participant.ageMonths,
        phase: latest.phase,
        visitDate: latest.visitDate,
        weightKg: latest.measurement.weightKg,
        heightCm: latest.measurement.heightCm,
        muacCm: latest.measurement.muacCm,
        scores: latest.scores,
      };
    });

  const totalParticipants = rows.length;
  const assessedRows = rows.filter((r) => r.phase !== null);
  const assessedCount = assessedRows.length;

  let stuntedCount = 0;
  let underweightCount = 0;
  let wastedCount = 0;
  let samCount = 0;
  let mamCount = 0;

  for (const row of assessedRows) {
    if (row.scores.stunted) stuntedCount++;
    if (row.scores.underweight) underweightCount++;
    if (row.scores.wasted) wastedCount++;
    if (row.scores.severeAcuteMalnutrition) samCount++;
    if (row.scores.moderateAcuteMalnutrition) mamCount++;
  }
  const acuteCount = samCount + mamCount;

  const kpis: KpiMetricSummary[] = [
    {
      key: 'assessed',
      label: 'Total Assessed',
      count: assessedCount,
      percentage: toPercentage(assessedCount, totalParticipants),
      detail: `of ${totalParticipants} enrolled`,
    },
    {
      key: 'stunted',
      label: 'Stunted',
      count: stuntedCount,
      percentage: toPercentage(stuntedCount, assessedCount),
      detail: 'HAZ < -2',
    },
    {
      key: 'underweight',
      label: 'Underweight',
      count: underweightCount,
      percentage: toPercentage(underweightCount, assessedCount),
      detail: 'WAZ < -2',
    },
    {
      key: 'wasted',
      label: 'Wasted',
      count: wastedCount,
      percentage: toPercentage(wastedCount, assessedCount),
      detail: 'WHZ < -2',
    },
    {
      key: 'acute_malnutrition',
      label: 'Acute Malnutrition (MUAC)',
      count: acuteCount,
      percentage: toPercentage(acuteCount, assessedCount),
      detail: `${samCount} SAM · ${mamCount} MAM`,
    },
  ];

  const baselineSummary = summarizePhase([...latestByPhase.baseline.values()]);
  const endlineSummary = summarizePhase([...latestByPhase.endline.values()]);

  const phaseComparison: PhaseComparisonDatum[] = [
    {
      indicator: 'Stunted',
      baselineCount: baselineSummary.stunted,
      endlineCount: endlineSummary.stunted,
      baselinePct: toPercentage(baselineSummary.stunted, baselineSummary.total),
      endlinePct: toPercentage(endlineSummary.stunted, endlineSummary.total),
    },
    {
      indicator: 'Underweight',
      baselineCount: baselineSummary.underweight,
      endlineCount: endlineSummary.underweight,
      baselinePct: toPercentage(baselineSummary.underweight, baselineSummary.total),
      endlinePct: toPercentage(endlineSummary.underweight, endlineSummary.total),
    },
    {
      indicator: 'Wasted',
      baselineCount: baselineSummary.wasted,
      endlineCount: endlineSummary.wasted,
      baselinePct: toPercentage(baselineSummary.wasted, baselineSummary.total),
      endlinePct: toPercentage(endlineSummary.wasted, endlineSummary.total),
    },
    {
      indicator: 'Acute Malnutrition',
      baselineCount: baselineSummary.acute,
      endlineCount: endlineSummary.acute,
      baselinePct: toPercentage(baselineSummary.acute, baselineSummary.total),
      endlinePct: toPercentage(endlineSummary.acute, endlineSummary.total),
    },
  ];

  const pairedEntries: PairedOutcomeEntry[] = [];
  for (const [participantId, baselineEntry] of latestByPhase.baseline.entries()) {
    const endlineEntry = latestByPhase.endline.get(participantId);
    if (endlineEntry) {
      pairedEntries.push({
        participantId,
        baseline: baselineEntry.scores,
        endline: endlineEntry.scores,
      });
    }
  }

  const pairedOutcomeShift = computePairedOutcomeShift(pairedEntries);
  const zScoreHistograms = computeZScoreHistograms(rows);
  const demographicBreakdowns = computeDemographicBreakdowns(rows);
  const statusComposition = computeStatusComposition(rows);
  const sessionAttendanceOutcomes = computeSessionAttendanceOutcomes(
    rows,
    snapshot.groupSessions ?? [],
    pairedOutcomeShift.byParticipantId,
  );

  return {
    totalParticipants,
    assessedCount,
    baselineAssessed: baselineSummary.total,
    endlineAssessed: endlineSummary.total,
    kpis,
    phaseComparison,
    pairedOutcomeShift,
    zScoreHistograms,
    demographicBreakdowns,
    statusComposition,
    sessionAttendanceOutcomes,
    rows,
  };
}

/**
 * Filters participant analytics drilldown rows by an optional KPI cohort filter.
 */
export function filterAnalyticsRows(
  rows: readonly ParticipantAnalyticsRow[],
  filter: CohortFilterKey | null,
): ParticipantAnalyticsRow[] {
  if (filter === null) {
    return [...rows];
  }
  switch (filter) {
    case 'assessed':
      return rows.filter((r) => r.phase !== null);
    case 'stunted':
      return rows.filter((r) => r.scores.stunted);
    case 'underweight':
      return rows.filter((r) => r.scores.underweight);
    case 'wasted':
      return rows.filter((r) => r.scores.wasted);
    case 'acute_malnutrition':
      return rows.filter((r) => r.scores.acuteMalnutrition);
  }
}

function formatZ(value: number | null): string {
  return value === null ? '' : value.toFixed(2);
}

/**
 * Serializes participant analytics rows into a formula-injection-safe RFC 4180 CSV string.
 */
export function buildAnalyticsCsv(rows: readonly ParticipantAnalyticsRow[]): string {
  const headers = [
    'Participant Alias',
    'Site Code',
    'Sex',
    'Age (Months)',
    'Latest Visit',
    'Weight (kg)',
    'Height (cm)',
    'HAZ',
    'WAZ',
    'WHZ',
    'MUAC (cm)',
    'Stunted',
    'Underweight',
    'Wasted',
    'Acute Malnutrition (MUAC)',
    'Status',
  ];

  const dataRows = rows.map((row) => [
    row.alias,
    row.siteCode,
    row.sex,
    row.ageMonths,
    row.phase ?? 'none',
    row.weightKg ?? '',
    row.heightCm ?? '',
    formatZ(row.scores.haz),
    formatZ(row.scores.waz),
    formatZ(row.scores.whz),
    row.muacCm !== null ? row.muacCm.toFixed(1) : '',
    row.scores.stunted ? 'Yes' : 'No',
    row.scores.underweight ? 'Yes' : 'No',
    row.scores.wasted ? 'Yes' : 'No',
    row.scores.acuteMalnutrition ? 'Yes' : 'No',
    row.scores.status,
  ]);

  return buildCsv(headers, dataRows);
}
