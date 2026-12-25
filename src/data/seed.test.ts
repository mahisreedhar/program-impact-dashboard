import { describe, expect, it } from 'vitest';
import { generateSeedData, getSeedPrincipals } from './seed';

describe('generateSeedData', () => {
  it('is deterministic across repeated calls with the same seed', () => {
    const first = generateSeedData();
    const second = generateSeedData();

    expect(first).toEqual(second);
  });

  it('produces distinct datasets for different seeds', () => {
    const first = generateSeedData(20260101);
    const second = generateSeedData(20260102);

    expect(first.participants).not.toEqual(second.participants);
    expect(first.measurements).not.toEqual(second.measurements);
  });

  it('generates expected entity counts across 3 projects and 8 staff', () => {
    const data = generateSeedData();

    expect(data.projects).toHaveLength(3);
    expect(data.participants).toHaveLength(120);
    expect(data.staffMembers).toHaveLength(8);
    expect(data.groupSessions).toHaveLength(12);
    expect(data.surveyQuestions.length).toBeGreaterThanOrEqual(10);

    const baselineVisits = data.visits.filter((v) => v.phase === 'baseline');
    const endlineVisits = data.visits.filter((v) => v.phase === 'endline');

    expect(baselineVisits).toHaveLength(120);
    expect(endlineVisits.length).toBeGreaterThanOrEqual(85);
    expect(endlineVisits.length).toBeLessThanOrEqual(110);
    expect(data.measurements).toHaveLength(data.visits.length);
    expect(data.surveyAnswers.length).toBeGreaterThan(0);

    const principals = getSeedPrincipals(data);
    const roles = new Set(principals.map((p) => p.role));
    expect(roles).toEqual(
      new Set(['superuser', 'global_admin', 'project_manager', 'data_editor', 'viewer']),
    );
  });

  it('uses strictly fictional aliases, site codes, and emails', () => {
    const data = generateSeedData();

    for (const participant of data.participants) {
      expect(participant.alias).toMatch(/^Participant \d+$/);
      expect(participant.caregiverAlias).toMatch(/^Caregiver \d+$/);
      expect(participant.siteCode).toMatch(/^SITE-[A-Z]\d+$/);
      expect(participant.ageMonths).toBeGreaterThanOrEqual(0);
      expect(participant.ageMonths).toBeLessThanOrEqual(60);
      expect(Number.isInteger(participant.ageMonths)).toBe(true);
    }

    for (const staff of data.staffMembers) {
      expect(staff.email).toMatch(/@lakeside\.example$/);
    }
  });

  it('produces valid measurement ranges and meaningful MUAC tiers for analytics', () => {
    const data = generateSeedData();

    let severeCount = 0;
    let moderateCount = 0;
    let atRiskCount = 0;
    let normalCount = 0;

    for (const m of data.measurements) {
      expect(m.weightKg).toBeGreaterThanOrEqual(2.5);
      expect(m.weightKg).toBeLessThanOrEqual(25);
      expect(m.heightCm).toBeGreaterThanOrEqual(45);
      expect(m.heightCm).toBeLessThanOrEqual(120);
      expect(m.muacCm).toBeGreaterThanOrEqual(9.5);
      expect(m.muacCm).toBeLessThanOrEqual(19.0);

      if (m.muacCm < 11.5) {
        severeCount++;
      } else if (m.muacCm < 12.5) {
        moderateCount++;
      } else if (m.muacCm < 13.5) {
        atRiskCount++;
      } else {
        normalCount++;
      }
    }

    expect(severeCount).toBeGreaterThan(0);
    expect(moderateCount).toBeGreaterThan(0);
    expect(atRiskCount).toBeGreaterThan(0);
    expect(normalCount).toBeGreaterThan(0);
  });
});
