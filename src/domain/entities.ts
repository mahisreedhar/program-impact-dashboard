import type { GlobalPermission, ProjectPermission, RoleName } from './permissions';

export type Sex = 'female' | 'male';
export type VisitPhase = 'baseline' | 'endline';
export type ProjectStatus = 'active' | 'planning' | 'completed';
export type SurveyQuestionType = 'single_choice' | 'multi_choice' | 'number' | 'text' | 'boolean';

export interface Project {
  id: string;
  name: string;
  code: string;
  description: string;
  status: ProjectStatus;
  siteCodes: string[];
  startDate: string;
  endDate?: string;
}

export interface Participant {
  id: string;
  projectId: string;
  alias: string;
  caregiverAlias: string;
  sex: Sex;
  ageMonths: number;
  birthCohort: string;
  siteCode: string;
  enrolledAt: string;
  notes?: string;
}

export interface Visit {
  id: string;
  projectId: string;
  participantId: string;
  phase: VisitPhase;
  date: string;
  recordedByStaffId: string;
}

export interface Measurement {
  id: string;
  projectId: string;
  visitId: string;
  participantId: string;
  weightKg: number;
  heightCm: number;
  muacCm: number;
  recordedAt: string;
}

export interface SurveyVisibilityRule {
  dependsOnQuestionId: string;
  equalsValue: string | number | boolean;
}

export interface SurveyQuestion {
  id: string;
  projectId: string | null;
  prompt: string;
  type: SurveyQuestionType;
  options?: string[];
  required: boolean;
  order: number;
  active: boolean;
  section?: string;
  prefillFromBaseline?: boolean;
  visibilityRule?: SurveyVisibilityRule;
}

export type SurveyAnswerValue = string | number | boolean | string[];

export interface SurveyAnswer {
  id: string;
  projectId: string;
  visitId: string;
  participantId: string;
  questionId: string;
  value: SurveyAnswerValue;
  recordedAt: string;
}

export interface GroupSession {
  id: string;
  projectId: string;
  title: string;
  date: string;
  siteCode: string;
  facilitatorStaffId: string;
  topics: string[];
  attendeeParticipantIds: string[];
  notes?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  isSuperuser: boolean;
  globalPermissions: GlobalPermission[];
  active: boolean;
}

export interface PermissionRecord {
  id: string;
  staffId: string;
  projectId: string;
  permissions: ProjectPermission[];
}

export interface DatasetSnapshot {
  schemaVersion: number;
  seedVersion: string;
  projects: Project[];
  participants: Participant[];
  visits: Visit[];
  measurements: Measurement[];
  surveyQuestions: SurveyQuestion[];
  surveyAnswers: SurveyAnswer[];
  groupSessions: GroupSession[];
  staffMembers: StaffMember[];
  permissionRecords: PermissionRecord[];
}
