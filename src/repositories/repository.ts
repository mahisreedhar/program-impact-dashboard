import type {
  GlobalPermission,
  GroupSession,
  Measurement,
  Participant,
  PermissionRecord,
  Principal,
  Project,
  ProjectPermission,
  ProjectStatus,
  RoleName,
  Sex,
  StaffMember,
  SurveyAnswer,
  SurveyAnswerValue,
  SurveyQuestion,
  SurveyQuestionType,
  SurveyVisibilityRule,
  Visit,
  VisitPhase,
} from '../domain';

export interface CreateProjectInput {
  id?: string;
  name: string;
  code: string;
  description: string;
  status?: ProjectStatus;
  siteCodes: string[];
  startDate: string;
  endDate?: string;
}

export interface UpdateProjectInput {
  name?: string;
  code?: string;
  description?: string;
  status?: ProjectStatus;
  siteCodes?: string[];
  startDate?: string;
  endDate?: string;
}

export interface CreateParticipantInput {
  id?: string;
  alias: string;
  caregiverAlias: string;
  sex: Sex;
  ageMonths: number;
  birthCohort: string;
  siteCode: string;
  enrolledAt: string;
  notes?: string;
}

export interface UpdateParticipantInput {
  alias?: string;
  caregiverAlias?: string;
  sex?: Sex;
  ageMonths?: number;
  birthCohort?: string;
  siteCode?: string;
  notes?: string;
}

export interface ParticipantFilter {
  siteCode?: string;
  sex?: Sex;
  search?: string;
}

export interface CreateVisitInput {
  id?: string;
  participantId: string;
  phase: VisitPhase;
  date: string;
  recordedByStaffId?: string;
}

export interface VisitFilter {
  participantId?: string;
  phase?: VisitPhase;
}

export interface CreateMeasurementInput {
  id?: string;
  visitId: string;
  participantId: string;
  weightKg: number;
  heightCm: number;
  muacCm: number;
  recordedAt?: string;
}

export interface UpdateMeasurementInput {
  weightKg?: number;
  heightCm?: number;
  muacCm?: number;
}

export interface MeasurementFilter {
  participantId?: string;
  visitId?: string;
}

export interface CreateSurveyQuestionInput {
  id?: string;
  prompt: string;
  type: SurveyQuestionType;
  options?: string[];
  required?: boolean;
  order?: number;
  active?: boolean;
  section?: string;
  prefillFromBaseline?: boolean;
  visibilityRule?: SurveyVisibilityRule;
}

export interface UpdateSurveyQuestionInput {
  prompt?: string;
  type?: SurveyQuestionType;
  options?: string[];
  required?: boolean;
  order?: number;
  active?: boolean;
  section?: string;
  prefillFromBaseline?: boolean;
  visibilityRule?: SurveyVisibilityRule | null;
}

export interface UpsertSurveyAnswerInput {
  visitId: string;
  participantId: string;
  questionId: string;
  value: SurveyAnswerValue;
  recordedAt?: string;
}

export interface SurveyAnswerFilter {
  participantId?: string;
  visitId?: string;
  questionId?: string;
}

export interface CreateGroupSessionInput {
  id?: string;
  title: string;
  date: string;
  siteCode: string;
  facilitatorStaffId?: string;
  topics: string[];
  attendeeParticipantIds: string[];
  notes?: string;
}

export interface UpdateGroupSessionInput {
  title?: string;
  date?: string;
  siteCode?: string;
  facilitatorStaffId?: string;
  topics?: string[];
  attendeeParticipantIds?: string[];
  notes?: string;
}

export interface GroupSessionFilter {
  siteCode?: string;
}

export interface CreateStaffInput {
  id?: string;
  name: string;
  email: string;
  role: RoleName;
  isSuperuser?: boolean;
  globalPermissions?: GlobalPermission[];
  active?: boolean;
}

export interface UpdateStaffInput {
  name?: string;
  email?: string;
  role?: RoleName;
  isSuperuser?: boolean;
  globalPermissions?: GlobalPermission[];
  active?: boolean;
}

export interface ProjectAnalyticsSnapshot {
  project: Project;
  participants: Participant[];
  visits: Visit[];
  measurements: Measurement[];
  groupSessions: GroupSession[];
}

export interface Repository {
  // Projects
  listProjects(principal: Principal): Promise<Project[]>;
  getProject(principal: Principal, projectId: string): Promise<Project>;
  createProject(principal: Principal, input: CreateProjectInput): Promise<Project>;
  updateProject(
    principal: Principal,
    projectId: string,
    input: UpdateProjectInput,
  ): Promise<Project>;
  deleteProject(principal: Principal, projectId: string): Promise<void>;

  // Participants
  listParticipants(
    principal: Principal,
    projectId: string,
    filter?: ParticipantFilter,
  ): Promise<Participant[]>;
  getParticipant(
    principal: Principal,
    projectId: string,
    participantId: string,
  ): Promise<Participant>;
  createParticipant(
    principal: Principal,
    projectId: string,
    input: CreateParticipantInput,
  ): Promise<Participant>;
  updateParticipant(
    principal: Principal,
    projectId: string,
    participantId: string,
    input: UpdateParticipantInput,
  ): Promise<Participant>;
  deleteParticipant(principal: Principal, projectId: string, participantId: string): Promise<void>;

  // Visits
  listVisits(principal: Principal, projectId: string, filter?: VisitFilter): Promise<Visit[]>;
  getVisit(principal: Principal, projectId: string, visitId: string): Promise<Visit>;
  createVisit(principal: Principal, projectId: string, input: CreateVisitInput): Promise<Visit>;
  deleteVisit(principal: Principal, projectId: string, visitId: string): Promise<void>;

  // Measurements
  listMeasurements(
    principal: Principal,
    projectId: string,
    filter?: MeasurementFilter,
  ): Promise<Measurement[]>;
  createMeasurement(
    principal: Principal,
    projectId: string,
    input: CreateMeasurementInput,
  ): Promise<Measurement>;
  updateMeasurement(
    principal: Principal,
    projectId: string,
    measurementId: string,
    input: UpdateMeasurementInput,
  ): Promise<Measurement>;
  deleteMeasurement(principal: Principal, projectId: string, measurementId: string): Promise<void>;

  // Survey Questions & Answers
  listGlobalSurveyQuestions(principal: Principal): Promise<SurveyQuestion[]>;
  createGlobalSurveyQuestion(
    principal: Principal,
    input: CreateSurveyQuestionInput,
  ): Promise<SurveyQuestion>;
  updateGlobalSurveyQuestion(
    principal: Principal,
    questionId: string,
    input: UpdateSurveyQuestionInput,
  ): Promise<SurveyQuestion>;
  deleteGlobalSurveyQuestion(principal: Principal, questionId: string): Promise<void>;

  listProjectSurveyQuestions(principal: Principal, projectId: string): Promise<SurveyQuestion[]>;
  createProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    input: CreateSurveyQuestionInput,
  ): Promise<SurveyQuestion>;
  updateProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    questionId: string,
    input: UpdateSurveyQuestionInput,
  ): Promise<SurveyQuestion>;
  deleteProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    questionId: string,
  ): Promise<void>;

  listSurveyAnswers(
    principal: Principal,
    projectId: string,
    filter?: SurveyAnswerFilter,
  ): Promise<SurveyAnswer[]>;
  saveSurveyAnswer(
    principal: Principal,
    projectId: string,
    input: UpsertSurveyAnswerInput,
  ): Promise<SurveyAnswer>;

  // Group Sessions
  listGroupSessions(
    principal: Principal,
    projectId: string,
    filter?: GroupSessionFilter,
  ): Promise<GroupSession[]>;
  getGroupSession(
    principal: Principal,
    projectId: string,
    sessionId: string,
  ): Promise<GroupSession>;
  createGroupSession(
    principal: Principal,
    projectId: string,
    input: CreateGroupSessionInput,
  ): Promise<GroupSession>;
  updateGroupSession(
    principal: Principal,
    projectId: string,
    sessionId: string,
    input: UpdateGroupSessionInput,
  ): Promise<GroupSession>;
  deleteGroupSession(principal: Principal, projectId: string, sessionId: string): Promise<void>;

  // Staff & Permissions
  listStaff(principal: Principal): Promise<StaffMember[]>;
  getStaffMember(principal: Principal, staffId: string): Promise<StaffMember>;
  createStaffMember(principal: Principal, input: CreateStaffInput): Promise<StaffMember>;
  updateStaffMember(
    principal: Principal,
    staffId: string,
    input: UpdateStaffInput,
  ): Promise<StaffMember>;
  listProjectPermissions(principal: Principal, projectId: string): Promise<PermissionRecord[]>;
  setProjectPermissions(
    principal: Principal,
    projectId: string,
    staffId: string,
    permissions: readonly ProjectPermission[],
  ): Promise<PermissionRecord>;
  removeProjectPermissions(principal: Principal, projectId: string, staffId: string): Promise<void>;

  // Analytics & Maintenance
  getProjectAnalyticsSnapshot(
    principal: Principal,
    projectId: string,
  ): Promise<ProjectAnalyticsSnapshot>;
  resetToSeed(principal: Principal): Promise<void>;
}
