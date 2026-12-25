import {
  GLOBAL_PERMISSIONS,
  PROJECT_PERMISSIONS,
  type DatasetSnapshot,
  type GroupSession,
  type Measurement,
  type Participant,
  type PermissionRecord,
  type Principal,
  type Project,
  type ProjectPermission,
  type Sex,
  type StaffMember,
  type SurveyAnswer,
  type SurveyAnswerValue,
  type SurveyQuestion,
  type Visit,
} from '../domain';
import { createPrng, type Prng } from './prng';

export const SCHEMA_VERSION = 1;
export const SEED_VERSION = '1.0.0';
export const DEFAULT_SEED = 20260101;

interface ProjectSeedConfig {
  id: string;
  name: string;
  code: string;
  description: string;
  siteCodes: [string, string];
  startDate: string;
  participantCount: number;
  managerStaffId: string;
}

const PROJECT_CONFIGS: readonly ProjectSeedConfig[] = [
  {
    id: 'proj-north',
    name: 'Lakeside North Community Center',
    code: 'LCP-NORTH',
    description:
      'Early childhood nutrition and caregiver support workshops at Lakeside North sites.',
    siteCodes: ['SITE-A1', 'SITE-A2'],
    startDate: '2026-01-15',
    participantCount: 44,
    managerStaffId: 'staff-03',
  },
  {
    id: 'proj-central',
    name: 'Lakeside Central Community Center',
    code: 'LCP-CENTRAL',
    description: 'Family growth monitoring and community peer sessions at Lakeside Central sites.',
    siteCodes: ['SITE-B1', 'SITE-B2'],
    startDate: '2026-02-01',
    participantCount: 40,
    managerStaffId: 'staff-04',
  },
  {
    id: 'proj-south',
    name: 'Lakeside South Community Center',
    code: 'LCP-SOUTH',
    description:
      'Community outreach, growth check-ins, and caregiver workshops at Lakeside South sites.',
    siteCodes: ['SITE-C1', 'SITE-C2'],
    startDate: '2026-02-15',
    participantCount: 36,
    managerStaffId: 'staff-05',
  },
];

const SESSION_TOPICS: readonly string[] = [
  'Balanced Meals',
  'Hydration Habits',
  'Active Play',
  'Caregiver Support',
  'Growth Check-ins',
  'Meal Planning',
  'Hygiene Routines',
  'Peer Learning',
];

type NutritionTier = 'normal' | 'at_risk' | 'moderate' | 'severe';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function addDaysIso(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function computeBirthCohort(referenceDate: string, ageMonths: number): string {
  const date = new Date(`${referenceDate}T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() - ageMonths);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function pickNutritionTier(prng: Prng): NutritionTier {
  const roll = prng.next();
  if (roll < 0.55) {
    return 'normal';
  }
  if (roll < 0.77) {
    return 'at_risk';
  }
  if (roll < 0.92) {
    return 'moderate';
  }
  return 'severe';
}

function buildBaselineMeasurement(
  prng: Prng,
  ageMonths: number,
  sex: Sex,
  tier: NutritionTier,
): { weightKg: number; heightCm: number; muacCm: number } {
  // Illustrative synthetic formulas (not clinical reference norms)
  const sexOffset = sex === 'male' ? 0.35 : 0;
  const baseWeight = 3.4 + ageMonths * 0.24 + sexOffset;
  const baseHeight = 50 + ageMonths * 0.95 + (sex === 'male' ? 0.6 : 0);

  let weightFactor = 1.0;
  let heightFactor = 1.0;
  let muacRange: [number, number] = [13.7, 17.8];

  switch (tier) {
    case 'normal':
      weightFactor = prng.float(0.96, 1.08);
      heightFactor = prng.float(0.98, 1.04);
      muacRange = [13.6, 17.8];
      break;
    case 'at_risk':
      weightFactor = prng.float(0.86, 0.95);
      heightFactor = prng.float(0.94, 0.99);
      muacRange = [12.5, 13.4];
      break;
    case 'moderate':
      weightFactor = prng.float(0.76, 0.85);
      heightFactor = prng.float(0.9, 0.96);
      muacRange = [11.5, 12.4];
      break;
    case 'severe':
      weightFactor = prng.float(0.64, 0.75);
      heightFactor = prng.float(0.85, 0.93);
      muacRange = [9.8, 11.4];
      break;
  }

  const weightKg = roundTo(clamp(baseWeight * weightFactor, 2.5, 25), 2);
  const heightCm = roundTo(clamp(baseHeight * heightFactor, 45, 120), 1);
  const muacCm = roundTo(clamp(prng.float(muacRange[0], muacRange[1]), 9.5, 19.0), 1);

  return { weightKg, heightCm, muacCm };
}

function buildEndlineMeasurement(
  prng: Prng,
  baseline: { weightKg: number; heightCm: number; muacCm: number },
  tier: NutritionTier,
): { weightKg: number; heightCm: number; muacCm: number } {
  const weightGain =
    tier === 'normal'
      ? prng.float(0.4, 1.3)
      : tier === 'at_risk'
        ? prng.float(0.6, 1.6)
        : prng.float(0.8, 2.1);
  const heightGain = prng.float(1.6, 3.8);
  const muacDelta = tier === 'normal' ? prng.float(-0.1, 0.5) : prng.float(0.3, 1.4);

  return {
    weightKg: roundTo(clamp(baseline.weightKg + weightGain, 2.5, 25), 2),
    heightCm: roundTo(clamp(baseline.heightCm + heightGain, 45, 120), 1),
    muacCm: roundTo(clamp(baseline.muacCm + muacDelta, 9.5, 19.0), 1),
  };
}

function buildStaffAndPermissions(): {
  staffMembers: StaffMember[];
  permissionRecords: PermissionRecord[];
} {
  const staffMembers: StaffMember[] = [
    {
      id: 'staff-01',
      name: 'Demo Superuser',
      email: 'staff01@lakeside.example',
      role: 'superuser',
      isSuperuser: true,
      globalPermissions: [...GLOBAL_PERMISSIONS],
      active: true,
    },
    {
      id: 'staff-02',
      name: 'Demo Global Admin',
      email: 'staff02@lakeside.example',
      role: 'global_admin',
      isSuperuser: false,
      globalPermissions: ['manage_users', 'manage_question_bank', 'view_all_projects'],
      active: true,
    },
    {
      id: 'staff-03',
      name: 'North Project Manager',
      email: 'staff03@lakeside.example',
      role: 'project_manager',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
    {
      id: 'staff-04',
      name: 'Central Project Manager',
      email: 'staff04@lakeside.example',
      role: 'project_manager',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
    {
      id: 'staff-05',
      name: 'South Project Manager',
      email: 'staff05@lakeside.example',
      role: 'project_manager',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
    {
      id: 'staff-06',
      name: 'North Data Editor',
      email: 'staff06@lakeside.example',
      role: 'data_editor',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
    {
      id: 'staff-07',
      name: 'Central Viewer',
      email: 'staff07@lakeside.example',
      role: 'viewer',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
    {
      id: 'staff-08',
      name: 'Multi-Site Viewer',
      email: 'staff08@lakeside.example',
      role: 'viewer',
      isSuperuser: false,
      globalPermissions: [],
      active: true,
    },
  ];

  const permissionRecords: PermissionRecord[] = [
    {
      id: 'perm-01',
      staffId: 'staff-02',
      projectId: 'proj-north',
      permissions: ['view', 'view_data', 'view_analytics'],
    },
    {
      id: 'perm-02',
      staffId: 'staff-02',
      projectId: 'proj-central',
      permissions: ['view', 'view_data', 'view_analytics'],
    },
    {
      id: 'perm-03',
      staffId: 'staff-02',
      projectId: 'proj-south',
      permissions: ['view', 'view_data', 'view_analytics'],
    },
    {
      id: 'perm-04',
      staffId: 'staff-03',
      projectId: 'proj-north',
      permissions: [...PROJECT_PERMISSIONS],
    },
    {
      id: 'perm-05',
      staffId: 'staff-04',
      projectId: 'proj-central',
      permissions: [...PROJECT_PERMISSIONS],
    },
    {
      id: 'perm-06',
      staffId: 'staff-05',
      projectId: 'proj-south',
      permissions: [...PROJECT_PERMISSIONS],
    },
    {
      id: 'perm-07',
      staffId: 'staff-06',
      projectId: 'proj-north',
      permissions: ['view', 'view_data', 'edit_data', 'view_analytics'],
    },
    {
      id: 'perm-08',
      staffId: 'staff-07',
      projectId: 'proj-central',
      permissions: ['view', 'view_data', 'view_analytics'],
    },
    {
      id: 'perm-09',
      staffId: 'staff-08',
      projectId: 'proj-north',
      permissions: ['view', 'view_analytics'],
    },
    {
      id: 'perm-10',
      staffId: 'staff-08',
      projectId: 'proj-south',
      permissions: ['view', 'view_analytics'],
    },
  ];

  return { staffMembers, permissionRecords };
}

function buildSurveyQuestions(): SurveyQuestion[] {
  const globalQuestions: SurveyQuestion[] = [
    {
      id: 'q-global-1',
      projectId: null,
      prompt: 'How many meals did the participant have yesterday?',
      type: 'number',
      required: true,
      order: 1,
      active: true,
      section: 'Nutrition & Meals',
      prefillFromBaseline: false,
    },
    {
      id: 'q-global-2',
      projectId: null,
      prompt: 'Primary caregiver attended a community workshop in the past 30 days?',
      type: 'boolean',
      required: true,
      order: 2,
      active: true,
      section: 'Caregiver Engagement',
      prefillFromBaseline: false,
    },
    {
      id: 'q-global-3',
      projectId: null,
      prompt: 'Household access to clean drinking water',
      type: 'single_choice',
      options: ['Consistent', 'Intermittent', 'Limited'],
      required: true,
      order: 3,
      active: true,
      section: 'Household Context',
      prefillFromBaseline: true,
    },
    {
      id: 'q-global-4',
      projectId: null,
      prompt: 'Food groups included in yesterday meals',
      type: 'multi_choice',
      options: ['Grains', 'Legumes', 'Vegetables', 'Fruit', 'Dairy'],
      required: false,
      order: 4,
      active: true,
      section: 'Nutrition & Meals',
      prefillFromBaseline: false,
    },
  ];

  const projectQuestions: SurveyQuestion[] = PROJECT_CONFIGS.flatMap((cfg) => [
    {
      id: `q-${cfg.id}-1`,
      projectId: cfg.id,
      prompt: `Preferred check-in window at ${cfg.name}`,
      type: 'single_choice',
      options: ['Morning', 'Midday', 'Afternoon'],
      required: false,
      order: 5,
      active: true,
      section: 'Project Follow-up',
      prefillFromBaseline: true,
    },
    {
      id: `q-${cfg.id}-2`,
      projectId: cfg.id,
      prompt: 'Caregiver requested follow-up home support note',
      type: 'boolean',
      required: false,
      order: 6,
      active: true,
      section: 'Project Follow-up',
      prefillFromBaseline: false,
      visibilityRule: {
        dependsOnQuestionId: 'q-global-2',
        equalsValue: false,
      },
    },
  ]);

  return [...globalQuestions, ...projectQuestions];
}

function generateAnswerValue(prng: Prng, question: SurveyQuestion): SurveyAnswerValue {
  switch (question.type) {
    case 'number':
      return prng.int(1, 5);
    case 'boolean':
      return prng.chance(0.65);
    case 'single_choice':
      return prng.pick(question.options ?? ['Option A']);
    case 'multi_choice':
      return prng.pickMany(question.options ?? ['Grains', 'Vegetables'], prng.int(1, 3));
    case 'text':
      return 'Synthetic caregiver observation note';
  }
}

/**
 * Converts a StaffMember and their PermissionRecords into an authorization Principal.
 */
export function buildPrincipalFromStaff(
  staffMember: StaffMember,
  permissionRecords: readonly PermissionRecord[],
): Principal {
  const projectPermissions: Record<string, ProjectPermission[]> = {};
  for (const record of permissionRecords) {
    if (record.staffId === staffMember.id) {
      projectPermissions[record.projectId] = [...record.permissions];
    }
  }

  return {
    id: staffMember.id,
    name: staffMember.name,
    email: staffMember.email,
    role: staffMember.role,
    isSuperuser: staffMember.isSuperuser,
    globalPermissions: [...staffMember.globalPermissions],
    projectPermissions,
  };
}

/**
 * Returns Principal objects for all staff members in a snapshot (or the default seed).
 */
export function getSeedPrincipals(snapshot?: DatasetSnapshot): Principal[] {
  const data = snapshot ?? generateSeedData();
  return data.staffMembers.map((staff) => buildPrincipalFromStaff(staff, data.permissionRecords));
}

/**
 * Generates a 100% deterministic, fictional DatasetSnapshot for Lakeside Community Program.
 */
export function generateSeedData(seed = DEFAULT_SEED): DatasetSnapshot {
  const prng = createPrng(seed);
  const { staffMembers, permissionRecords } = buildStaffAndPermissions();
  const surveyQuestions = buildSurveyQuestions();

  const projects: Project[] = PROJECT_CONFIGS.map((cfg) => ({
    id: cfg.id,
    name: cfg.name,
    code: cfg.code,
    description: cfg.description,
    status: 'active',
    siteCodes: [...cfg.siteCodes],
    startDate: cfg.startDate,
  }));

  const participants: Participant[] = [];
  const visits: Visit[] = [];
  const measurements: Measurement[] = [];
  const surveyAnswers: SurveyAnswer[] = [];
  const groupSessions: GroupSession[] = [];

  let aliasNumber = 101;
  let visitCounter = 1;
  let measurementCounter = 1;
  let answerCounter = 1;
  let sessionCounter = 1;

  for (const cfg of PROJECT_CONFIGS) {
    const projectParticipantIds: string[] = [];
    const projectQuestions = surveyQuestions.filter(
      (q) => q.projectId === null || q.projectId === cfg.id,
    );

    for (let i = 0; i < cfg.participantCount; i++) {
      const num = aliasNumber++;
      const participantId = `part-${num}`;
      const sex: Sex = prng.chance(0.5) ? 'female' : 'male';
      const ageMonths = prng.int(0, 60);
      const enrolledAt = addDaysIso(cfg.startDate, prng.int(0, 20));
      const siteCode = prng.pick(cfg.siteCodes);

      const participant: Participant = {
        id: participantId,
        projectId: cfg.id,
        alias: `Participant ${num}`,
        caregiverAlias: `Caregiver ${num}`,
        sex,
        ageMonths,
        birthCohort: computeBirthCohort(enrolledAt, ageMonths),
        siteCode,
        enrolledAt,
      };
      participants.push(participant);
      projectParticipantIds.push(participantId);

      const tier = pickNutritionTier(prng);
      const baselineDate = addDaysIso(enrolledAt, prng.int(0, 7));
      const baselineVisitId = `visit-${String(visitCounter++).padStart(4, '0')}`;
      const recordedBy =
        cfg.id === 'proj-north' && prng.chance(0.5) ? 'staff-06' : cfg.managerStaffId;

      visits.push({
        id: baselineVisitId,
        projectId: cfg.id,
        participantId,
        phase: 'baseline',
        date: baselineDate,
        recordedByStaffId: recordedBy,
      });

      const baselineMetrics = buildBaselineMeasurement(prng, ageMonths, sex, tier);
      measurements.push({
        id: `meas-${String(measurementCounter++).padStart(4, '0')}`,
        projectId: cfg.id,
        visitId: baselineVisitId,
        participantId,
        ...baselineMetrics,
        recordedAt: `${baselineDate}T09:30:00.000Z`,
      });

      for (const question of projectQuestions) {
        surveyAnswers.push({
          id: `ans-${String(answerCounter++).padStart(4, '0')}`,
          projectId: cfg.id,
          visitId: baselineVisitId,
          participantId,
          questionId: question.id,
          value: generateAnswerValue(prng, question),
          recordedAt: `${baselineDate}T09:45:00.000Z`,
        });
      }

      // ~82% receive an endline visit; ~18% remain baseline-only/pending
      if (prng.chance(0.82)) {
        const endlineDate = addDaysIso(baselineDate, prng.int(75, 110));
        const endlineVisitId = `visit-${String(visitCounter++).padStart(4, '0')}`;

        visits.push({
          id: endlineVisitId,
          projectId: cfg.id,
          participantId,
          phase: 'endline',
          date: endlineDate,
          recordedByStaffId: recordedBy,
        });

        const endlineMetrics = buildEndlineMeasurement(prng, baselineMetrics, tier);
        measurements.push({
          id: `meas-${String(measurementCounter++).padStart(4, '0')}`,
          projectId: cfg.id,
          visitId: endlineVisitId,
          participantId,
          ...endlineMetrics,
          recordedAt: `${endlineDate}T10:15:00.000Z`,
        });

        for (const question of projectQuestions) {
          surveyAnswers.push({
            id: `ans-${String(answerCounter++).padStart(4, '0')}`,
            projectId: cfg.id,
            visitId: endlineVisitId,
            participantId,
            questionId: question.id,
            value: generateAnswerValue(prng, question),
            recordedAt: `${endlineDate}T10:30:00.000Z`,
          });
        }
      }
    }

    // 4 group sessions per project (12 total)
    for (let s = 0; s < 4; s++) {
      const sessionDate = addDaysIso(cfg.startDate, 14 + s * 21);
      const topics = prng.pickMany(SESSION_TOPICS, prng.int(2, 3));
      const attendeeParticipantIds = prng.pickMany(projectParticipantIds, prng.int(8, 16));

      groupSessions.push({
        id: `sess-${String(sessionCounter++).padStart(3, '0')}`,
        projectId: cfg.id,
        title: `${cfg.code} Caregiver Workshop ${s + 1}`,
        date: sessionDate,
        siteCode: cfg.siteCodes[s % 2] ?? cfg.siteCodes[0],
        facilitatorStaffId: cfg.managerStaffId,
        topics,
        attendeeParticipantIds,
        notes: 'Synthetic group session attendance record.',
      });
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    seedVersion: SEED_VERSION,
    projects,
    participants,
    visits,
    measurements,
    surveyQuestions,
    surveyAnswers,
    groupSessions,
    staffMembers,
    permissionRecords,
  };
}
