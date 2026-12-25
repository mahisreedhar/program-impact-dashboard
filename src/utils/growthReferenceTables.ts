/**
 * =============================================================================
 * ILLUSTRATIVE DEMO, SIMPLIFIED REFERENCE DATA, NOT FOR CLINICAL USE.
 * =============================================================================
 *
 * These simplified LMS (Lambda-Mu-Sigma) anchor tables are synthetic,
 * illustrative reference values calibrated to the fictional Lakeside Community
 * Program demo dataset for children aged 0–60 months (heights 45–120 cm).
 *
 * They are NOT official WHO Child Growth Standards and MUST NOT be used for
 * clinical assessment, diagnosis, or real-world nutritional screening.
 */

import type { Sex } from '../domain';

export const ILLUSTRATIVE_DATA_DISCLAIMER =
  'Illustrative demo, simplified reference data, not for clinical use.';

export interface LmsAnchor {
  readonly key: number;
  readonly l: number;
  readonly m: number;
  readonly s: number;
}

/**
 * Illustrative Height-for-Age LMS anchors (key = age in months, 0–60).
 */
export const HEIGHT_FOR_AGE_LMS: Readonly<Record<Sex, readonly LmsAnchor[]>> = {
  female: [
    { key: 0, l: 1.0, m: 50.0, s: 0.04 },
    { key: 6, l: 1.0, m: 55.7, s: 0.04 },
    { key: 12, l: 1.0, m: 61.4, s: 0.04 },
    { key: 18, l: 1.0, m: 67.1, s: 0.04 },
    { key: 24, l: 1.0, m: 72.8, s: 0.04 },
    { key: 36, l: 1.0, m: 84.2, s: 0.04 },
    { key: 48, l: 1.0, m: 95.6, s: 0.04 },
    { key: 60, l: 1.0, m: 107.0, s: 0.04 },
  ],
  male: [
    { key: 0, l: 1.0, m: 50.6, s: 0.04 },
    { key: 6, l: 1.0, m: 56.3, s: 0.04 },
    { key: 12, l: 1.0, m: 62.0, s: 0.04 },
    { key: 18, l: 1.0, m: 67.7, s: 0.04 },
    { key: 24, l: 1.0, m: 73.4, s: 0.04 },
    { key: 36, l: 1.0, m: 84.8, s: 0.04 },
    { key: 48, l: 1.0, m: 96.2, s: 0.04 },
    { key: 60, l: 1.0, m: 107.6, s: 0.04 },
  ],
};

/**
 * Illustrative Weight-for-Age LMS anchors (key = age in months, 0–60).
 */
export const WEIGHT_FOR_AGE_LMS: Readonly<Record<Sex, readonly LmsAnchor[]>> = {
  female: [
    { key: 0, l: 0.15, m: 3.4, s: 0.11 },
    { key: 6, l: 0.15, m: 4.84, s: 0.11 },
    { key: 12, l: 0.15, m: 6.28, s: 0.11 },
    { key: 18, l: 0.15, m: 7.72, s: 0.11 },
    { key: 24, l: 0.15, m: 9.16, s: 0.11 },
    { key: 36, l: 0.15, m: 12.04, s: 0.11 },
    { key: 48, l: 0.15, m: 14.92, s: 0.11 },
    { key: 60, l: 0.15, m: 17.8, s: 0.11 },
  ],
  male: [
    { key: 0, l: 0.15, m: 3.75, s: 0.11 },
    { key: 6, l: 0.15, m: 5.19, s: 0.11 },
    { key: 12, l: 0.15, m: 6.63, s: 0.11 },
    { key: 18, l: 0.15, m: 8.07, s: 0.11 },
    { key: 24, l: 0.15, m: 9.51, s: 0.11 },
    { key: 36, l: 0.15, m: 12.39, s: 0.11 },
    { key: 48, l: 0.15, m: 15.27, s: 0.11 },
    { key: 60, l: 0.15, m: 18.15, s: 0.11 },
  ],
};

/**
 * Illustrative Weight-for-Height LMS anchors (key = height in cm, 45–120).
 */
export const WEIGHT_FOR_HEIGHT_LMS: Readonly<Record<Sex, readonly LmsAnchor[]>> = {
  female: [
    { key: 45, l: -0.2, m: 2.3, s: 0.075 },
    { key: 50, l: -0.2, m: 3.4, s: 0.075 },
    { key: 55, l: -0.2, m: 4.66, s: 0.075 },
    { key: 60, l: -0.2, m: 5.93, s: 0.075 },
    { key: 65, l: -0.2, m: 7.19, s: 0.075 },
    { key: 70, l: -0.2, m: 8.45, s: 0.075 },
    { key: 75, l: -0.2, m: 9.72, s: 0.075 },
    { key: 80, l: -0.2, m: 10.98, s: 0.075 },
    { key: 85, l: -0.2, m: 12.24, s: 0.075 },
    { key: 90, l: -0.2, m: 13.51, s: 0.075 },
    { key: 95, l: -0.2, m: 14.77, s: 0.075 },
    { key: 100, l: -0.2, m: 16.03, s: 0.075 },
    { key: 105, l: -0.2, m: 17.29, s: 0.075 },
    { key: 110, l: -0.2, m: 18.56, s: 0.075 },
    { key: 115, l: -0.2, m: 19.82, s: 0.075 },
    { key: 120, l: -0.2, m: 21.08, s: 0.075 },
  ],
  male: [
    { key: 45, l: -0.2, m: 2.5, s: 0.075 },
    { key: 50, l: -0.2, m: 3.6, s: 0.075 },
    { key: 55, l: -0.2, m: 4.86, s: 0.075 },
    { key: 60, l: -0.2, m: 6.12, s: 0.075 },
    { key: 65, l: -0.2, m: 7.39, s: 0.075 },
    { key: 70, l: -0.2, m: 8.65, s: 0.075 },
    { key: 75, l: -0.2, m: 9.91, s: 0.075 },
    { key: 80, l: -0.2, m: 11.18, s: 0.075 },
    { key: 85, l: -0.2, m: 12.44, s: 0.075 },
    { key: 90, l: -0.2, m: 13.7, s: 0.075 },
    { key: 95, l: -0.2, m: 14.97, s: 0.075 },
    { key: 100, l: -0.2, m: 16.23, s: 0.075 },
    { key: 105, l: -0.2, m: 17.49, s: 0.075 },
    { key: 110, l: -0.2, m: 18.76, s: 0.075 },
    { key: 115, l: -0.2, m: 20.02, s: 0.075 },
    { key: 120, l: -0.2, m: 21.28, s: 0.075 },
  ],
};
