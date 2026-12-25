import { describe, expect, it } from 'vitest';
import { HEIGHT_FOR_AGE_LMS } from './growthReferenceTables';
import {
  calculateLmsZScore,
  computeGrowthScores,
  deriveGrowthStatus,
  interpolateLms,
} from './growthScore';

describe('calculateLmsZScore', () => {
  it('computes Box-Cox z-score for positive L != 0 (hand-checked)', () => {
    // ((12 / 10)^0.5 - 1) / (0.5 * 0.1) = (1.0954451150103321 - 1) / 0.05 = 1.9089023002066428
    const z = calculateLmsZScore(12, { l: 0.5, m: 10, s: 0.1 });
    expect(z).toBeCloseTo(1.9089023, 6);
  });

  it('computes Box-Cox z-score for negative L != 0 (hand-checked)', () => {
    // ((8 / 10)^-0.5 - 1) / (-0.5 * 0.1) = (1.118033988749895 - 1) / -0.05 = -2.360679774997898
    const z = calculateLmsZScore(8, { l: -0.5, m: 10, s: 0.1 });
    expect(z).toBeCloseTo(-2.3606798, 6);
  });

  it('uses ln(X / M) / S fallback when L is zero or within 1e-6 (hand-checked)', () => {
    // ln(12 / 10) / 0.1 = 0.1823215567939546 / 0.1 = 1.823215567939546
    const expected = Math.log(1.2) / 0.1;
    expect(calculateLmsZScore(12, { l: 0, m: 10, s: 0.1 })).toBeCloseTo(expected, 6);
    expect(calculateLmsZScore(12, { l: 1e-7, m: 10, s: 0.1 })).toBeCloseTo(expected, 6);
    expect(calculateLmsZScore(12, { l: -5e-7, m: 10, s: 0.1 })).toBeCloseTo(expected, 6);
  });

  it('clamps extreme z-scores to [-6, +6]', () => {
    expect(calculateLmsZScore(0.5, { l: 1, m: 10, s: 0.1 })).toBe(-6);
    expect(calculateLmsZScore(30, { l: 1, m: 10, s: 0.1 })).toBe(6);
  });

  it('returns null instead of NaN or Infinity for invalid inputs', () => {
    const validLms = { l: 1, m: 10, s: 0.1 };
    expect(calculateLmsZScore(0, validLms)).toBeNull();
    expect(calculateLmsZScore(-4, validLms)).toBeNull();
    expect(calculateLmsZScore(Number.NaN, validLms)).toBeNull();
    expect(calculateLmsZScore(Number.POSITIVE_INFINITY, validLms)).toBeNull();
    expect(calculateLmsZScore(null, validLms)).toBeNull();
    expect(calculateLmsZScore(undefined, validLms)).toBeNull();
    expect(calculateLmsZScore(10, null)).toBeNull();
    expect(calculateLmsZScore(10, { l: 1, m: 0, s: 0.1 })).toBeNull();
    expect(calculateLmsZScore(10, { l: 1, m: 10, s: 0 })).toBeNull();
    expect(calculateLmsZScore(10, { l: Number.NaN, m: 10, s: 0.1 })).toBeNull();
  });
});

describe('interpolateLms', () => {
  it('returns exact anchor values and linearly interpolates between anchors', () => {
    const exact = interpolateLms(HEIGHT_FOR_AGE_LMS.female, 12);
    expect(exact).toEqual({ l: 1.0, m: 61.4, s: 0.04 });

    // Midpoint between 0 (m: 50.0) and 6 (m: 55.7) is 52.85
    const midpoint = interpolateLms(HEIGHT_FOR_AGE_LMS.female, 3);
    expect(midpoint?.m).toBeCloseTo(52.85, 6);
    expect(midpoint?.l).toBeCloseTo(1.0, 6);
    expect(midpoint?.s).toBeCloseTo(0.04, 6);
  });

  it('returns null when key is out of range or non-finite', () => {
    expect(interpolateLms(HEIGHT_FOR_AGE_LMS.male, -1)).toBeNull();
    expect(interpolateLms(HEIGHT_FOR_AGE_LMS.male, 61)).toBeNull();
    expect(interpolateLms(HEIGHT_FOR_AGE_LMS.male, Number.NaN)).toBeNull();
    expect(interpolateLms(HEIGHT_FOR_AGE_LMS.male, null)).toBeNull();
  });
});

describe('computeGrowthScores', () => {
  it('returns zero z-scores and Normal status when measurements match median anchors', () => {
    const result = computeGrowthScores({
      sex: 'female',
      ageMonths: 24,
      heightCm: 72.8,
      weightKg: 9.16,
      muacCm: 14.5,
    });

    expect(result.haz).toBeCloseTo(0, 5);
    expect(result.waz).toBeCloseTo(0, 5);
    expect(result.stunted).toBe(false);
    expect(result.underweight).toBe(false);
    expect(result.wasted).toBe(false);
    expect(result.acuteMalnutrition).toBe(false);
    expect(result.status).toBe('Normal');
  });

  it('evaluates exact MUAC cutoffs at 11.4, 11.5, 12.4, and 12.5 cm', () => {
    const base = {
      sex: 'male' as const,
      ageMonths: 24,
      heightCm: 73.4,
      weightKg: 9.51,
    };

    const muac114 = computeGrowthScores({ ...base, muacCm: 11.4 });
    expect(muac114.severeAcuteMalnutrition).toBe(true);
    expect(muac114.moderateAcuteMalnutrition).toBe(false);
    expect(muac114.acuteMalnutrition).toBe(true);
    expect(muac114.status).toBe('Severe');

    const muac115 = computeGrowthScores({ ...base, muacCm: 11.5 });
    expect(muac115.severeAcuteMalnutrition).toBe(false);
    expect(muac115.moderateAcuteMalnutrition).toBe(true);
    expect(muac115.acuteMalnutrition).toBe(true);
    expect(muac115.status).toBe('Moderate');

    const muac124 = computeGrowthScores({ ...base, muacCm: 12.4 });
    expect(muac124.severeAcuteMalnutrition).toBe(false);
    expect(muac124.moderateAcuteMalnutrition).toBe(true);
    expect(muac124.acuteMalnutrition).toBe(true);
    expect(muac124.status).toBe('Moderate');

    const muac125 = computeGrowthScores({ ...base, muacCm: 12.5 });
    expect(muac125.severeAcuteMalnutrition).toBe(false);
    expect(muac125.moderateAcuteMalnutrition).toBe(false);
    expect(muac125.acuteMalnutrition).toBe(false);
    expect(muac125.status).toBe('At Risk');
  });

  it('sets stunted, underweight, and wasted flags when z-scores fall below -2', () => {
    const result = computeGrowthScores({
      sex: 'female',
      ageMonths: 24,
      heightCm: 65.0, // ~-2.68 HAZ
      weightKg: 6.2, // WAZ < -2 and WHZ < -2 (median at 65cm is 7.19)
      muacCm: 12.8,
    });

    expect(result.haz).not.toBeNull();
    expect(result.haz!).toBeLessThan(-2);
    expect(result.waz!).toBeLessThan(-2);
    expect(result.whz!).toBeLessThan(-2);
    expect(result.stunted).toBe(true);
    expect(result.underweight).toBe(true);
    expect(result.wasted).toBe(true);
    expect(result.status).toBe('Severe');
  });

  it('handles all-missing inputs as Pending and partial inputs gracefully', () => {
    const pending = computeGrowthScores({
      sex: 'female',
      ageMonths: 12,
      heightCm: null,
      weightKg: undefined,
      muacCm: null,
    });
    expect(pending.haz).toBeNull();
    expect(pending.waz).toBeNull();
    expect(pending.whz).toBeNull();
    expect(pending.muacCm).toBeNull();
    expect(pending.status).toBe('Pending');

    const partial = computeGrowthScores({
      sex: 'female',
      ageMonths: 12,
      heightCm: null,
      weightKg: 6.28,
      muacCm: 14.0,
    });
    expect(partial.haz).toBeNull();
    expect(partial.whz).toBeNull();
    expect(partial.waz).toBeCloseTo(0, 5);
    expect(partial.status).toBe('Normal');
  });

  it('derives Severe when any z-score is below -3 even with normal MUAC', () => {
    expect(
      deriveGrowthStatus({
        haz: -3.1,
        waz: -1.5,
        whz: -0.5,
        muacCm: 14.0,
        severeAcuteMalnutrition: false,
        moderateAcuteMalnutrition: false,
        stunted: true,
        underweight: false,
        wasted: false,
      }),
    ).toBe('Severe');
  });
});
