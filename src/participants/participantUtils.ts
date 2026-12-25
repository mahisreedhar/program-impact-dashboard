import type { Measurement, Participant, Project, Sex, Visit, VisitPhase } from '../domain';
import { buildCsv } from '../utils/csvExport';
import {
  computeGrowthScores,
  type GrowthScoreResult,
  type GrowthStatus,
} from '../utils/growthScore';

export type ParticipantPhaseStatus = 'baseline' | 'endline' | 'both' | 'pending';

export type ParticipantSortKey = 'alias' | 'ageMonths' | 'siteCode' | 'latestVisitDate' | 'status';

export type SortDirection = 'asc' | 'desc';

export interface ParticipantFilterCriteria {
  search: string;
  projectId: string;
  sex: 'all' | Sex;
  statuses: readonly GrowthStatus[];
  phase: 'all' | ParticipantPhaseStatus;
}

export interface ParticipantSummaryRow {
  participant: Participant;
  projectName: string;
  projectCode: string;
  phaseStatus: ParticipantPhaseStatus;
  latestVisitDate: string | null;
  latestPhase: VisitPhase | null;
  latestMeasurement: Measurement | null;
  scores: GrowthScoreResult;
}

export interface PhaseVisitDetail {
  phase: VisitPhase;
  visit: Visit | null;
  measurement: Measurement | null;
  scores: GrowthScoreResult;
}

export interface PaginationResult<T> {
  items: readonly T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

export const DEFAULT_PARTICIPANT_FILTERS: ParticipantFilterCriteria = {
  search: '',
  projectId: 'all',
  sex: 'all',
  statuses: [],
  phase: 'all',
};

const STATUS_SEVERITY_RANK: Readonly<Record<GrowthStatus, number>> = {
  Severe: 4,
  Moderate: 3,
  'At Risk': 2,
  Normal: 1,
  Pending: 0,
};

function compareAliases(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true });
}

function pickLatestVisit(visits: readonly Visit[], phase: VisitPhase): Visit | null {
  let best: Visit | null = null;
  for (const visit of visits) {
    if (visit.phase !== phase) {
      continue;
    }
    if (!best || visit.date.localeCompare(best.date) > 0) {
      best = visit;
    }
  }
  return best;
}

function pickLatestMeasurement(
  measurements: readonly Measurement[],
  visitId: string,
): Measurement | null {
  let best: Measurement | null = null;
  for (const measurement of measurements) {
    if (measurement.visitId !== visitId) {
      continue;
    }
    if (!best || measurement.recordedAt.localeCompare(best.recordedAt) > 0) {
      best = measurement;
    }
  }
  return best;
}

function emptyGrowthScores(sex: Sex, ageMonths: number): GrowthScoreResult {
  return computeGrowthScores({
    sex,
    ageMonths,
    weightKg: null,
    heightCm: null,
    muacCm: null,
  });
}

/**
 * Derives a participant's phase completion category from baseline and endline visit presence.
 */
export function derivePhaseStatus(
  hasBaseline: boolean,
  hasEndline: boolean,
): ParticipantPhaseStatus {
  if (hasBaseline && hasEndline) {
    return 'both';
  }
  if (hasBaseline) {
    return 'baseline';
  }
  if (hasEndline) {
    return 'endline';
  }
  return 'pending';
}

/**
 * Computes visit, measurement, and growth-score detail for a single visit phase.
 */
export function buildParticipantPhaseDetail(
  participant: Participant,
  visits: readonly Visit[],
  measurements: readonly Measurement[],
  phase: VisitPhase,
): PhaseVisitDetail {
  const visit = pickLatestVisit(visits, phase);
  const measurement = visit ? pickLatestMeasurement(measurements, visit.id) : null;
  const scores = measurement
    ? computeGrowthScores({
        sex: participant.sex,
        ageMonths: participant.ageMonths,
        weightKg: measurement.weightKg,
        heightCm: measurement.heightCm,
        muacCm: measurement.muacCm,
      })
    : emptyGrowthScores(participant.sex, participant.ageMonths);

  return { phase, visit, measurement, scores };
}

/**
 * Combines participants with their project metadata, phase completion, latest measurements,
 * and growth-score status derived via computeGrowthScores.
 */
export function buildParticipantRows(
  projects: readonly Project[],
  participants: readonly Participant[],
  visits: readonly Visit[],
  measurements: readonly Measurement[],
): ParticipantSummaryRow[] {
  const projectsById = new Map(projects.map((p) => [p.id, p]));

  const visitsByParticipant = new Map<string, Visit[]>();
  for (const visit of visits) {
    const list = visitsByParticipant.get(visit.participantId);
    if (list) {
      list.push(visit);
    } else {
      visitsByParticipant.set(visit.participantId, [visit]);
    }
  }

  const measurementsByParticipant = new Map<string, Measurement[]>();
  for (const measurement of measurements) {
    const list = measurementsByParticipant.get(measurement.participantId);
    if (list) {
      list.push(measurement);
    } else {
      measurementsByParticipant.set(measurement.participantId, [measurement]);
    }
  }

  return participants.map((participant) => {
    const project = projectsById.get(participant.projectId);
    const pVisits = visitsByParticipant.get(participant.id) ?? [];
    const pMeasurements = measurementsByParticipant.get(participant.id) ?? [];

    const baseline = buildParticipantPhaseDetail(participant, pVisits, pMeasurements, 'baseline');
    const endline = buildParticipantPhaseDetail(participant, pVisits, pMeasurements, 'endline');

    const phaseStatus = derivePhaseStatus(baseline.visit !== null, endline.visit !== null);

    let latestVisitDate: string | null = null;
    if (baseline.visit && endline.visit) {
      latestVisitDate =
        endline.visit.date.localeCompare(baseline.visit.date) >= 0
          ? endline.visit.date
          : baseline.visit.date;
    } else {
      latestVisitDate = endline.visit?.date ?? baseline.visit?.date ?? null;
    }

    const activeDetail = endline.measurement ? endline : baseline.measurement ? baseline : null;

    const latestPhase: VisitPhase | null = activeDetail
      ? activeDetail.phase
      : endline.visit
        ? 'endline'
        : baseline.visit
          ? 'baseline'
          : null;

    return {
      participant,
      projectName: project?.name ?? participant.projectId,
      projectCode: project?.code ?? '',
      phaseStatus,
      latestVisitDate,
      latestPhase,
      latestMeasurement: activeDetail?.measurement ?? null,
      scores: activeDetail?.scores ?? emptyGrowthScores(participant.sex, participant.ageMonths),
    };
  });
}

/**
 * Filters participant summary rows by search query (alias or site code) and facet selections.
 */
export function filterParticipants(
  rows: readonly ParticipantSummaryRow[],
  criteria: ParticipantFilterCriteria,
): ParticipantSummaryRow[] {
  const searchTerm = criteria.search.trim().toLowerCase();

  return rows.filter((row) => {
    if (criteria.projectId !== 'all' && row.participant.projectId !== criteria.projectId) {
      return false;
    }
    if (criteria.sex !== 'all' && row.participant.sex !== criteria.sex) {
      return false;
    }
    if (criteria.statuses.length > 0 && !criteria.statuses.includes(row.scores.status)) {
      return false;
    }
    if (criteria.phase !== 'all' && row.phaseStatus !== criteria.phase) {
      return false;
    }
    if (searchTerm) {
      const matchesAlias = row.participant.alias.toLowerCase().includes(searchTerm);
      const matchesSite = row.participant.siteCode.toLowerCase().includes(searchTerm);
      if (!matchesAlias && !matchesSite) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Sorts participant summary rows deterministically by the selected column and direction.
 */
export function sortParticipants(
  rows: readonly ParticipantSummaryRow[],
  sortKey: ParticipantSortKey,
  direction: SortDirection,
): ParticipantSummaryRow[] {
  const factor = direction === 'asc' ? 1 : -1;

  return [...rows].sort((a, b) => {
    let cmp = 0;

    switch (sortKey) {
      case 'alias':
        cmp = compareAliases(a.participant.alias, b.participant.alias);
        break;
      case 'ageMonths':
        cmp = a.participant.ageMonths - b.participant.ageMonths;
        break;
      case 'siteCode':
        cmp = a.participant.siteCode.localeCompare(b.participant.siteCode);
        break;
      case 'latestVisitDate': {
        if (a.latestVisitDate === null && b.latestVisitDate === null) {
          cmp = 0;
        } else if (a.latestVisitDate === null) {
          return 1;
        } else if (b.latestVisitDate === null) {
          return -1;
        } else {
          cmp = a.latestVisitDate.localeCompare(b.latestVisitDate);
        }
        break;
      }
      case 'status':
        cmp = STATUS_SEVERITY_RANK[a.scores.status] - STATUS_SEVERITY_RANK[b.scores.status];
        break;
    }

    if (cmp !== 0) {
      return cmp * factor;
    }
    return compareAliases(a.participant.alias, b.participant.alias);
  });
}

/**
 * Slices an array into a client-side page with clamped bounds and 1-based display indices.
 */
export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  requestedPageSize: number,
): PaginationResult<T> {
  const pageSize = Math.max(1, Math.floor(requestedPageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage)));

  if (totalItems === 0) {
    return {
      items: [],
      page: 1,
      pageSize,
      totalItems: 0,
      totalPages: 1,
      startIndex: 0,
      endIndex: 0,
    };
  }

  const offset = (page - 1) * pageSize;
  const pagedItems = items.slice(offset, offset + pageSize);

  return {
    items: pagedItems,
    page,
    pageSize,
    totalItems,
    totalPages,
    startIndex: offset + 1,
    endIndex: offset + pagedItems.length,
  };
}

function formatZ(value: number | null): string {
  return value === null ? '' : value.toFixed(2);
}

/**
 * Builds an alias-only, formula-injection-safe RFC 4180 CSV export for filtered participants.
 */
export function buildParticipantsCsv(rows: readonly ParticipantSummaryRow[]): string {
  const headers = [
    'Participant Alias',
    'Caregiver Alias',
    'Project',
    'Site Code',
    'Sex',
    'Age (Months)',
    'Birth Cohort',
    'Phase',
    'Latest Visit Date',
    'Weight (kg)',
    'Height (cm)',
    'MUAC (cm)',
    'HAZ',
    'WAZ',
    'WHZ',
    'Status',
  ];

  const dataRows = rows.map((row) => [
    row.participant.alias,
    row.participant.caregiverAlias,
    row.projectName,
    row.participant.siteCode,
    row.participant.sex,
    row.participant.ageMonths,
    row.participant.birthCohort,
    row.phaseStatus,
    row.latestVisitDate ?? '',
    row.latestMeasurement?.weightKg ?? '',
    row.latestMeasurement?.heightCm ?? '',
    row.scores.muacCm !== null ? row.scores.muacCm.toFixed(1) : '',
    formatZ(row.scores.haz),
    formatZ(row.scores.waz),
    formatZ(row.scores.whz),
    row.scores.status,
  ]);

  return buildCsv(headers, dataRows);
}
