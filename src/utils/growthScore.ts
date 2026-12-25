import type { Sex } from '../domain';
import {
  HEIGHT_FOR_AGE_LMS,
  WEIGHT_FOR_AGE_LMS,
  WEIGHT_FOR_HEIGHT_LMS,
  type LmsAnchor,
} from './growthReferenceTables';

export interface LmsParams {
  readonly l: number;
  readonly m: number;
  readonly s: number;
}

export interface GrowthScoreInput {
  sex: Sex;
  ageMonths: number | null | undefined;
  weightKg: number | null | undefined;
  heightCm: number | null | undefined;
  muacCm: number | null | undefined;
}

export type GrowthStatus = 'Severe' | 'Moderate' | 'At Risk' | 'Normal' | 'Pending';

export interface GrowthScoreResult {
  haz: number | null;
  waz: number | null;
  whz: number | null;
  muacCm: number | null;
  stunted: boolean;
  underweight: boolean;
  wasted: boolean;
  severeAcuteMalnutrition: boolean;
  moderateAcuteMalnutrition: boolean;
  acuteMalnutrition: boolean;
  status: GrowthStatus;
}

export const Z_SCORE_MIN = -6;
export const Z_SCORE_MAX = 6;
export const LMS_ZERO_EPSILON = 1e-6;
export const SAM_MUAC_THRESHOLD = 11.5;
export const MAM_MUAC_THRESHOLD = 12.5;
export const AT_RISK_MUAC_THRESHOLD = 13.5;

function isPositiveFinite(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * Computes a Box-Cox LMS z-score with log fallback when |L| <= 1e-6, clamped to [-6, +6].
 * Returns null for missing, non-finite, or non-positive inputs.
 */
export function calculateLmsZScore(
  value: number | null | undefined,
  lms: LmsParams | null,
): number | null {
  if (!isPositiveFinite(value) || !lms) {
    return null;
  }
  if (!Number.isFinite(lms.l) || !isPositiveFinite(lms.m) || !isPositiveFinite(lms.s)) {
    return null;
  }

  const ratio = value / lms.m;
  const raw =
    Math.abs(lms.l) > LMS_ZERO_EPSILON
      ? (Math.pow(ratio, lms.l) - 1) / (lms.l * lms.s)
      : Math.log(ratio) / lms.s;

  if (!Number.isFinite(raw)) {
    return null;
  }
  return Math.min(Z_SCORE_MAX, Math.max(Z_SCORE_MIN, raw));
}

/**
 * Linearly interpolates L, M, and S across sorted anchor rows; returns null if key is out of range.
 */
export function interpolateLms(
  table: readonly LmsAnchor[],
  key: number | null | undefined,
): LmsParams | null {
  if (typeof key !== 'number' || !Number.isFinite(key) || table.length === 0) {
    return null;
  }
  const first = table[0]!;
  const last = table[table.length - 1]!;
  if (key < first.key || key > last.key) {
    return null;
  }

  for (let i = 0; i < table.length - 1; i++) {
    const low = table[i]!;
    const high = table[i + 1]!;
    if (key === low.key) {
      return { l: low.l, m: low.m, s: low.s };
    }
    if (key <= high.key) {
      if (key === high.key || high.key === low.key) {
        return { l: high.l, m: high.m, s: high.s };
      }
      const t = (key - low.key) / (high.key - low.key);
      return {
        l: low.l + (high.l - low.l) * t,
        m: low.m + (high.m - low.m) * t,
        s: low.s + (high.s - low.s) * t,
      };
    }
  }

  return { l: last.l, m: last.m, s: last.s };
}

/**
 * Derives an overall nutrition classification from computed z-scores, flags, and MUAC.
 */
export function deriveGrowthStatus(params: {
  haz: number | null;
  waz: number | null;
  whz: number | null;
  muacCm: number | null;
  severeAcuteMalnutrition: boolean;
  moderateAcuteMalnutrition: boolean;
  stunted: boolean;
  underweight: boolean;
  wasted: boolean;
}): GrowthStatus {
  const zScores = [params.haz, params.waz, params.whz].filter((z): z is number => z !== null);
  if (zScores.length === 0 && params.muacCm === null) {
    return 'Pending';
  }
  if (params.severeAcuteMalnutrition || zScores.some((z) => z < -3)) {
    return 'Severe';
  }
  if (params.moderateAcuteMalnutrition || params.stunted || params.underweight || params.wasted) {
    return 'Moderate';
  }
  if (
    (params.muacCm !== null && params.muacCm < AT_RISK_MUAC_THRESHOLD) ||
    zScores.some((z) => z < -1)
  ) {
    return 'At Risk';
  }
  return 'Normal';
}

/**
 * Computes illustrative HAZ, WAZ, WHZ, classification flags, and overall status for a measurement.
 */
export function computeGrowthScores(input: GrowthScoreInput): GrowthScoreResult {
  const hazLms = interpolateLms(HEIGHT_FOR_AGE_LMS[input.sex], input.ageMonths);
  const wazLms = interpolateLms(WEIGHT_FOR_AGE_LMS[input.sex], input.ageMonths);
  const whzLms = isPositiveFinite(input.heightCm)
    ? interpolateLms(WEIGHT_FOR_HEIGHT_LMS[input.sex], input.heightCm)
    : null;

  const haz = calculateLmsZScore(input.heightCm, hazLms);
  const waz = calculateLmsZScore(input.weightKg, wazLms);
  const whz = calculateLmsZScore(input.weightKg, whzLms);
  const muacCm = isPositiveFinite(input.muacCm) ? input.muacCm : null;

  const stunted = haz !== null && haz < -2;
  const underweight = waz !== null && waz < -2;
  const wasted = whz !== null && whz < -2;
  const severeAcuteMalnutrition = muacCm !== null && muacCm < SAM_MUAC_THRESHOLD;
  const moderateAcuteMalnutrition =
    muacCm !== null && muacCm >= SAM_MUAC_THRESHOLD && muacCm < MAM_MUAC_THRESHOLD;
  const acuteMalnutrition = severeAcuteMalnutrition || moderateAcuteMalnutrition;

  const status = deriveGrowthStatus({
    haz,
    waz,
    whz,
    muacCm,
    severeAcuteMalnutrition,
    moderateAcuteMalnutrition,
    stunted,
    underweight,
    wasted,
  });

  return {
    haz,
    waz,
    whz,
    muacCm,
    stunted,
    underweight,
    wasted,
    severeAcuteMalnutrition,
    moderateAcuteMalnutrition,
    acuteMalnutrition,
    status,
  };
}
