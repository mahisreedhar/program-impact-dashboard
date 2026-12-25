import { DEFAULT_SEED, SCHEMA_VERSION, generateSeedData } from '../data';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  assertAnyProjectPermission,
  assertGlobalPermission,
  assertProjectPermission,
  assertSuperuser,
  hasGlobalPermission,
  hasProjectPermission,
  type DatasetSnapshot,
  type GroupSession,
  type Measurement,
  type Participant,
  type PermissionRecord,
  type Principal,
  type Project,
  type ProjectPermission,
  type StaffMember,
  type SurveyAnswer,
  type SurveyQuestion,
  type Visit,
} from '../domain';
import type {
  CreateGroupSessionInput,
  CreateMeasurementInput,
  CreateParticipantInput,
  CreateProjectInput,
  CreateStaffInput,
  CreateSurveyQuestionInput,
  CreateVisitInput,
  GroupSessionFilter,
  MeasurementFilter,
  ParticipantFilter,
  ProjectAnalyticsSnapshot,
  Repository,
  SurveyAnswerFilter,
  UpdateGroupSessionInput,
  UpdateMeasurementInput,
  UpdateParticipantInput,
  UpdateProjectInput,
  UpdateStaffInput,
  UpdateSurveyQuestionInput,
  UpsertSurveyAnswerInput,
  VisitFilter,
} from './repository';

export const STORAGE_KEY = 'lcp_impact_dashboard_v1';

export interface LocalStorageRepositoryOptions {
  storage?: Storage;
  storageKey?: string;
  seed?: number;
}

function isValidSnapshot(value: unknown): value is DatasetSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<DatasetSnapshot>;
  return (
    candidate.schemaVersion === SCHEMA_VERSION &&
    Array.isArray(candidate.projects) &&
    Array.isArray(candidate.participants) &&
    Array.isArray(candidate.visits) &&
    Array.isArray(candidate.measurements) &&
    Array.isArray(candidate.surveyQuestions) &&
    Array.isArray(candidate.surveyAnswers) &&
    Array.isArray(candidate.groupSessions) &&
    Array.isArray(candidate.staffMembers) &&
    Array.isArray(candidate.permissionRecords)
  );
}

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function generateId(prefix: string, existingIds: readonly string[]): string {
  let counter = existingIds.length + 1;
  let candidate = `${prefix}-${counter}`;
  const existing = new Set(existingIds);
  while (existing.has(candidate)) {
    counter++;
    candidate = `${prefix}-${counter}`;
  }
  return candidate;
}

function isChoiceQuestionType(type: SurveyQuestion['type']): boolean {
  return type === 'single_choice' || type === 'multi_choice';
}

function buildSurveyQuestion(
  id: string,
  projectId: string | null,
  input: CreateSurveyQuestionInput,
  defaultOrder: number,
): SurveyQuestion {
  const prompt = input.prompt.trim();
  if (!prompt) {
    throw new ValidationError('Survey question prompt is required.');
  }
  const options =
    isChoiceQuestionType(input.type) && input.options && input.options.length > 0
      ? [...input.options]
      : undefined;

  return {
    id,
    projectId,
    prompt,
    type: input.type,
    options,
    required: input.required ?? false,
    order: input.order ?? defaultOrder,
    active: input.active ?? true,
    section: input.section?.trim() || undefined,
    prefillFromBaseline: input.prefillFromBaseline ?? false,
    visibilityRule: input.visibilityRule ? { ...input.visibilityRule } : undefined,
  };
}

function applySurveyQuestionUpdate(
  existing: SurveyQuestion,
  input: UpdateSurveyQuestionInput,
): SurveyQuestion {
  if (input.prompt !== undefined && !input.prompt.trim()) {
    throw new ValidationError('Survey question prompt is required.');
  }

  const nextType = input.type ?? existing.type;
  const rawOptions =
    input.options !== undefined
      ? input.options.length > 0
        ? [...input.options]
        : undefined
      : existing.options;

  let nextVisibilityRule = existing.visibilityRule;
  if (input.visibilityRule === null) {
    nextVisibilityRule = undefined;
  } else if (input.visibilityRule !== undefined) {
    nextVisibilityRule = { ...input.visibilityRule };
  }

  return {
    ...existing,
    ...input,
    prompt: input.prompt !== undefined ? input.prompt.trim() : existing.prompt,
    type: nextType,
    options: isChoiceQuestionType(nextType) ? rawOptions : undefined,
    section: input.section !== undefined ? input.section.trim() || undefined : existing.section,
    visibilityRule: nextVisibilityRule,
  };
}

/**
 * Client-side Repository implementation backed by browser Storage (localStorage).
 * Enforces RBAC on every method before reading or mutating state.
 */
export class LocalStorageRepository implements Repository {
  private readonly storage: Storage;
  private readonly storageKey: string;
  private readonly seed: number;

  constructor(options: LocalStorageRepositoryOptions = {}) {
    const resolvedStorage = options.storage ?? globalThis.localStorage;
    if (!resolvedStorage) {
      throw new Error('No Storage implementation available for LocalStorageRepository.');
    }
    this.storage = resolvedStorage;
    this.storageKey = options.storageKey ?? STORAGE_KEY;
    this.seed = options.seed ?? DEFAULT_SEED;
  }

  private loadSnapshot(): DatasetSnapshot {
    const raw = this.storage.getItem(this.storageKey);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isValidSnapshot(parsed)) {
          return parsed;
        }
      } catch {
        // Corrupted JSON falls through to auto-seed
      }
    }

    const seeded = generateSeedData(this.seed);
    this.saveSnapshot(seeded);
    return seeded;
  }

  private saveSnapshot(snapshot: DatasetSnapshot): void {
    this.storage.setItem(this.storageKey, JSON.stringify(snapshot));
  }

  private requireProject(snapshot: DatasetSnapshot, projectId: string): Project {
    const project = snapshot.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError('Project', projectId);
    }
    return project;
  }

  // ---------------------------------------------------------------------------
  // Projects
  // ---------------------------------------------------------------------------

  async listProjects(principal: Principal): Promise<Project[]> {
    const snapshot = this.loadSnapshot();
    if (principal.isSuperuser || hasGlobalPermission(principal, 'view_all_projects')) {
      return cloneData(snapshot.projects);
    }
    const visible = snapshot.projects.filter((project) =>
      hasProjectPermission(principal, project.id, 'view'),
    );
    return cloneData(visible);
  }

  async getProject(principal: Principal, projectId: string): Promise<Project> {
    assertProjectPermission(principal, projectId, 'view', 'read project');
    const snapshot = this.loadSnapshot();
    return cloneData(this.requireProject(snapshot, projectId));
  }

  async createProject(principal: Principal, input: CreateProjectInput): Promise<Project> {
    assertSuperuser(principal, 'create a project');
    if (!input.name.trim() || !input.code.trim()) {
      throw new ValidationError('Project name and code are required.');
    }

    const snapshot = this.loadSnapshot();
    const id =
      input.id ??
      generateId(
        'proj',
        snapshot.projects.map((p) => p.id),
      );
    if (snapshot.projects.some((p) => p.id === id)) {
      throw new ValidationError(`Project '${id}' already exists.`);
    }

    const project: Project = {
      id,
      name: input.name.trim(),
      code: input.code.trim(),
      description: input.description,
      status: input.status ?? 'active',
      siteCodes: [...input.siteCodes],
      startDate: input.startDate,
      endDate: input.endDate,
    };
    snapshot.projects.push(project);
    this.saveSnapshot(snapshot);
    return cloneData(project);
  }

  async updateProject(
    principal: Principal,
    projectId: string,
    input: UpdateProjectInput,
  ): Promise<Project> {
    assertProjectPermission(principal, projectId, 'configure', 'update project');
    const snapshot = this.loadSnapshot();
    const index = snapshot.projects.findIndex((p) => p.id === projectId);
    const existing = snapshot.projects[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('Project', projectId);
    }

    const updated: Project = {
      ...existing,
      ...input,
      siteCodes: input.siteCodes ? [...input.siteCodes] : existing.siteCodes,
    };
    snapshot.projects[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteProject(principal: Principal, projectId: string): Promise<void> {
    assertSuperuser(principal, 'delete a project');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    snapshot.projects = snapshot.projects.filter((p) => p.id !== projectId);
    snapshot.participants = snapshot.participants.filter((p) => p.projectId !== projectId);
    snapshot.visits = snapshot.visits.filter((v) => v.projectId !== projectId);
    snapshot.measurements = snapshot.measurements.filter((m) => m.projectId !== projectId);
    snapshot.surveyQuestions = snapshot.surveyQuestions.filter((q) => q.projectId !== projectId);
    snapshot.surveyAnswers = snapshot.surveyAnswers.filter((a) => a.projectId !== projectId);
    snapshot.groupSessions = snapshot.groupSessions.filter((s) => s.projectId !== projectId);
    snapshot.permissionRecords = snapshot.permissionRecords.filter(
      (r) => r.projectId !== projectId,
    );
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Participants
  // ---------------------------------------------------------------------------

  async listParticipants(
    principal: Principal,
    projectId: string,
    filter: ParticipantFilter = {},
  ): Promise<Participant[]> {
    assertProjectPermission(principal, projectId, 'view_data', 'list participants');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const searchLower = filter.search?.trim().toLowerCase();
    const results = snapshot.participants.filter((participant) => {
      if (participant.projectId !== projectId) {
        return false;
      }
      if (filter.siteCode && participant.siteCode !== filter.siteCode) {
        return false;
      }
      if (filter.sex && participant.sex !== filter.sex) {
        return false;
      }
      if (searchLower) {
        const matchAlias = participant.alias.toLowerCase().includes(searchLower);
        const matchCaregiver = participant.caregiverAlias.toLowerCase().includes(searchLower);
        const matchSite = participant.siteCode.toLowerCase().includes(searchLower);
        if (!matchAlias && !matchCaregiver && !matchSite) {
          return false;
        }
      }
      return true;
    });

    return cloneData(results);
  }

  async getParticipant(
    principal: Principal,
    projectId: string,
    participantId: string,
  ): Promise<Participant> {
    assertProjectPermission(principal, projectId, 'view_data', 'read participant');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const participant = snapshot.participants.find(
      (p) => p.id === participantId && p.projectId === projectId,
    );
    if (!participant) {
      throw new NotFoundError('Participant', participantId);
    }
    return cloneData(participant);
  }

  async createParticipant(
    principal: Principal,
    projectId: string,
    input: CreateParticipantInput,
  ): Promise<Participant> {
    assertProjectPermission(principal, projectId, 'edit_data', 'create participant');
    if (input.ageMonths < 0 || input.ageMonths > 60) {
      throw new ValidationError('Participant ageMonths must be between 0 and 60.');
    }

    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const id =
      input.id ??
      generateId(
        'part',
        snapshot.participants.map((p) => p.id),
      );
    if (snapshot.participants.some((p) => p.id === id)) {
      throw new ValidationError(`Participant '${id}' already exists.`);
    }

    const participant: Participant = {
      id,
      projectId,
      alias: input.alias.trim(),
      caregiverAlias: input.caregiverAlias.trim(),
      sex: input.sex,
      ageMonths: input.ageMonths,
      birthCohort: input.birthCohort,
      siteCode: input.siteCode,
      enrolledAt: input.enrolledAt,
      notes: input.notes,
    };
    snapshot.participants.push(participant);
    this.saveSnapshot(snapshot);
    return cloneData(participant);
  }

  async updateParticipant(
    principal: Principal,
    projectId: string,
    participantId: string,
    input: UpdateParticipantInput,
  ): Promise<Participant> {
    assertProjectPermission(principal, projectId, 'edit_data', 'update participant');
    if (input.ageMonths !== undefined && (input.ageMonths < 0 || input.ageMonths > 60)) {
      throw new ValidationError('Participant ageMonths must be between 0 and 60.');
    }

    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const index = snapshot.participants.findIndex(
      (p) => p.id === participantId && p.projectId === projectId,
    );
    const existing = snapshot.participants[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('Participant', participantId);
    }

    const updated: Participant = { ...existing, ...input };
    snapshot.participants[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteParticipant(
    principal: Principal,
    projectId: string,
    participantId: string,
  ): Promise<void> {
    assertProjectPermission(principal, projectId, 'edit_data', 'delete participant');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const exists = snapshot.participants.some(
      (p) => p.id === participantId && p.projectId === projectId,
    );
    if (!exists) {
      throw new NotFoundError('Participant', participantId);
    }

    snapshot.participants = snapshot.participants.filter((p) => p.id !== participantId);
    snapshot.visits = snapshot.visits.filter((v) => v.participantId !== participantId);
    snapshot.measurements = snapshot.measurements.filter((m) => m.participantId !== participantId);
    snapshot.surveyAnswers = snapshot.surveyAnswers.filter(
      (a) => a.participantId !== participantId,
    );
    snapshot.groupSessions = snapshot.groupSessions.map((session) =>
      session.projectId === projectId
        ? {
            ...session,
            attendeeParticipantIds: session.attendeeParticipantIds.filter(
              (id) => id !== participantId,
            ),
          }
        : session,
    );
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Visits
  // ---------------------------------------------------------------------------

  async listVisits(
    principal: Principal,
    projectId: string,
    filter: VisitFilter = {},
  ): Promise<Visit[]> {
    assertProjectPermission(principal, projectId, 'view_data', 'list visits');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const results = snapshot.visits.filter((visit) => {
      if (visit.projectId !== projectId) {
        return false;
      }
      if (filter.participantId && visit.participantId !== filter.participantId) {
        return false;
      }
      if (filter.phase && visit.phase !== filter.phase) {
        return false;
      }
      return true;
    });
    return cloneData(results);
  }

  async getVisit(principal: Principal, projectId: string, visitId: string): Promise<Visit> {
    assertProjectPermission(principal, projectId, 'view_data', 'read visit');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const visit = snapshot.visits.find((v) => v.id === visitId && v.projectId === projectId);
    if (!visit) {
      throw new NotFoundError('Visit', visitId);
    }
    return cloneData(visit);
  }

  async createVisit(
    principal: Principal,
    projectId: string,
    input: CreateVisitInput,
  ): Promise<Visit> {
    assertProjectPermission(principal, projectId, 'edit_data', 'create visit');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const participantExists = snapshot.participants.some(
      (p) => p.id === input.participantId && p.projectId === projectId,
    );
    if (!participantExists) {
      throw new NotFoundError('Participant', input.participantId);
    }

    const id =
      input.id ??
      generateId(
        'visit',
        snapshot.visits.map((v) => v.id),
      );
    const visit: Visit = {
      id,
      projectId,
      participantId: input.participantId,
      phase: input.phase,
      date: input.date,
      recordedByStaffId: input.recordedByStaffId ?? principal.id,
    };
    snapshot.visits.push(visit);
    this.saveSnapshot(snapshot);
    return cloneData(visit);
  }

  async deleteVisit(principal: Principal, projectId: string, visitId: string): Promise<void> {
    assertProjectPermission(principal, projectId, 'edit_data', 'delete visit');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const exists = snapshot.visits.some((v) => v.id === visitId && v.projectId === projectId);
    if (!exists) {
      throw new NotFoundError('Visit', visitId);
    }

    snapshot.visits = snapshot.visits.filter((v) => v.id !== visitId);
    snapshot.measurements = snapshot.measurements.filter((m) => m.visitId !== visitId);
    snapshot.surveyAnswers = snapshot.surveyAnswers.filter((a) => a.visitId !== visitId);
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Measurements
  // ---------------------------------------------------------------------------

  async listMeasurements(
    principal: Principal,
    projectId: string,
    filter: MeasurementFilter = {},
  ): Promise<Measurement[]> {
    assertProjectPermission(principal, projectId, 'view_data', 'list measurements');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const results = snapshot.measurements.filter((m) => {
      if (m.projectId !== projectId) {
        return false;
      }
      if (filter.participantId && m.participantId !== filter.participantId) {
        return false;
      }
      if (filter.visitId && m.visitId !== filter.visitId) {
        return false;
      }
      return true;
    });
    return cloneData(results);
  }

  async createMeasurement(
    principal: Principal,
    projectId: string,
    input: CreateMeasurementInput,
  ): Promise<Measurement> {
    assertProjectPermission(principal, projectId, 'edit_data', 'create measurement');
    if (input.weightKg <= 0 || input.heightCm <= 0 || input.muacCm <= 0) {
      throw new ValidationError('Measurement values must be positive numbers.');
    }

    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const visit = snapshot.visits.find((v) => v.id === input.visitId && v.projectId === projectId);
    if (!visit) {
      throw new NotFoundError('Visit', input.visitId);
    }
    if (visit.participantId !== input.participantId) {
      throw new ValidationError(
        `Visit '${input.visitId}' does not belong to participant '${input.participantId}'.`,
      );
    }

    const id =
      input.id ??
      generateId(
        'meas',
        snapshot.measurements.map((m) => m.id),
      );
    const measurement: Measurement = {
      id,
      projectId,
      visitId: input.visitId,
      participantId: input.participantId,
      weightKg: input.weightKg,
      heightCm: input.heightCm,
      muacCm: input.muacCm,
      recordedAt: input.recordedAt ?? new Date().toISOString(),
    };
    snapshot.measurements.push(measurement);
    this.saveSnapshot(snapshot);
    return cloneData(measurement);
  }

  async updateMeasurement(
    principal: Principal,
    projectId: string,
    measurementId: string,
    input: UpdateMeasurementInput,
  ): Promise<Measurement> {
    assertProjectPermission(principal, projectId, 'edit_data', 'update measurement');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const index = snapshot.measurements.findIndex(
      (m) => m.id === measurementId && m.projectId === projectId,
    );
    const existing = snapshot.measurements[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('Measurement', measurementId);
    }

    const updated: Measurement = { ...existing, ...input };
    if (updated.weightKg <= 0 || updated.heightCm <= 0 || updated.muacCm <= 0) {
      throw new ValidationError('Measurement values must be positive numbers.');
    }

    snapshot.measurements[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteMeasurement(
    principal: Principal,
    projectId: string,
    measurementId: string,
  ): Promise<void> {
    assertProjectPermission(principal, projectId, 'edit_data', 'delete measurement');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const exists = snapshot.measurements.some(
      (m) => m.id === measurementId && m.projectId === projectId,
    );
    if (!exists) {
      throw new NotFoundError('Measurement', measurementId);
    }

    snapshot.measurements = snapshot.measurements.filter((m) => m.id !== measurementId);
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Survey Questions & Answers
  // ---------------------------------------------------------------------------

  async listGlobalSurveyQuestions(principal: Principal): Promise<SurveyQuestion[]> {
    assertGlobalPermission(principal, 'manage_question_bank', 'list global survey questions');
    const snapshot = this.loadSnapshot();
    return cloneData(snapshot.surveyQuestions.filter((q) => q.projectId === null));
  }

  async createGlobalSurveyQuestion(
    principal: Principal,
    input: CreateSurveyQuestionInput,
  ): Promise<SurveyQuestion> {
    assertGlobalPermission(principal, 'manage_question_bank', 'create global survey question');
    const snapshot = this.loadSnapshot();
    const id =
      input.id ??
      generateId(
        'q-global',
        snapshot.surveyQuestions.map((q) => q.id),
      );
    const question = buildSurveyQuestion(id, null, input, snapshot.surveyQuestions.length + 1);
    snapshot.surveyQuestions.push(question);
    this.saveSnapshot(snapshot);
    return cloneData(question);
  }

  async updateGlobalSurveyQuestion(
    principal: Principal,
    questionId: string,
    input: UpdateSurveyQuestionInput,
  ): Promise<SurveyQuestion> {
    assertGlobalPermission(principal, 'manage_question_bank', 'update global survey question');
    const snapshot = this.loadSnapshot();
    const index = snapshot.surveyQuestions.findIndex(
      (q) => q.id === questionId && q.projectId === null,
    );
    const existing = snapshot.surveyQuestions[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('SurveyQuestion', questionId);
    }

    const updated = applySurveyQuestionUpdate(existing, input);
    snapshot.surveyQuestions[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteGlobalSurveyQuestion(principal: Principal, questionId: string): Promise<void> {
    assertGlobalPermission(principal, 'manage_question_bank', 'delete global survey question');
    const snapshot = this.loadSnapshot();
    const exists = snapshot.surveyQuestions.some(
      (q) => q.id === questionId && q.projectId === null,
    );
    if (!exists) {
      throw new NotFoundError('SurveyQuestion', questionId);
    }

    snapshot.surveyQuestions = snapshot.surveyQuestions.filter((q) => q.id !== questionId);
    snapshot.surveyAnswers = snapshot.surveyAnswers.filter((a) => a.questionId !== questionId);
    this.saveSnapshot(snapshot);
  }

  async listProjectSurveyQuestions(
    principal: Principal,
    projectId: string,
  ): Promise<SurveyQuestion[]> {
    assertAnyProjectPermission(
      principal,
      projectId,
      ['view_data', 'manage_questions'],
      'list project survey questions',
    );
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const questions = snapshot.surveyQuestions.filter(
      (q) => q.projectId === null || q.projectId === projectId,
    );
    return cloneData(questions);
  }

  async createProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    input: CreateSurveyQuestionInput,
  ): Promise<SurveyQuestion> {
    assertProjectPermission(
      principal,
      projectId,
      'manage_questions',
      'create project survey question',
    );
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const id =
      input.id ??
      generateId(
        `q-${projectId}`,
        snapshot.surveyQuestions.map((q) => q.id),
      );
    const question = buildSurveyQuestion(id, projectId, input, snapshot.surveyQuestions.length + 1);
    snapshot.surveyQuestions.push(question);
    this.saveSnapshot(snapshot);
    return cloneData(question);
  }

  async updateProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    questionId: string,
    input: UpdateSurveyQuestionInput,
  ): Promise<SurveyQuestion> {
    assertProjectPermission(
      principal,
      projectId,
      'manage_questions',
      'update project survey question',
    );
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const index = snapshot.surveyQuestions.findIndex(
      (q) => q.id === questionId && q.projectId === projectId,
    );
    const existing = snapshot.surveyQuestions[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('SurveyQuestion', questionId);
    }

    const updated = applySurveyQuestionUpdate(existing, input);
    snapshot.surveyQuestions[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteProjectSurveyQuestion(
    principal: Principal,
    projectId: string,
    questionId: string,
  ): Promise<void> {
    assertProjectPermission(
      principal,
      projectId,
      'manage_questions',
      'delete project survey question',
    );
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const exists = snapshot.surveyQuestions.some(
      (q) => q.id === questionId && q.projectId === projectId,
    );
    if (!exists) {
      throw new NotFoundError('SurveyQuestion', questionId);
    }

    snapshot.surveyQuestions = snapshot.surveyQuestions.filter((q) => q.id !== questionId);
    snapshot.surveyAnswers = snapshot.surveyAnswers.filter(
      (a) => !(a.projectId === projectId && a.questionId === questionId),
    );
    this.saveSnapshot(snapshot);
  }

  async listSurveyAnswers(
    principal: Principal,
    projectId: string,
    filter: SurveyAnswerFilter = {},
  ): Promise<SurveyAnswer[]> {
    assertProjectPermission(principal, projectId, 'view_data', 'list survey answers');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const results = snapshot.surveyAnswers.filter((a) => {
      if (a.projectId !== projectId) {
        return false;
      }
      if (filter.participantId && a.participantId !== filter.participantId) {
        return false;
      }
      if (filter.visitId && a.visitId !== filter.visitId) {
        return false;
      }
      if (filter.questionId && a.questionId !== filter.questionId) {
        return false;
      }
      return true;
    });
    return cloneData(results);
  }

  async saveSurveyAnswer(
    principal: Principal,
    projectId: string,
    input: UpsertSurveyAnswerInput,
  ): Promise<SurveyAnswer> {
    assertProjectPermission(principal, projectId, 'edit_data', 'save survey answer');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const visit = snapshot.visits.find((v) => v.id === input.visitId && v.projectId === projectId);
    if (!visit) {
      throw new NotFoundError('Visit', input.visitId);
    }

    const question = snapshot.surveyQuestions.find(
      (q) => q.id === input.questionId && (q.projectId === null || q.projectId === projectId),
    );
    if (!question) {
      throw new NotFoundError('SurveyQuestion', input.questionId);
    }

    const existingIndex = snapshot.surveyAnswers.findIndex(
      (a) =>
        a.projectId === projectId &&
        a.visitId === input.visitId &&
        a.questionId === input.questionId,
    );
    const existing = snapshot.surveyAnswers[existingIndex];
    const recordedAt = input.recordedAt ?? new Date().toISOString();

    if (existingIndex !== -1 && existing) {
      const updated: SurveyAnswer = {
        ...existing,
        value: cloneData(input.value),
        recordedAt,
      };
      snapshot.surveyAnswers[existingIndex] = updated;
      this.saveSnapshot(snapshot);
      return cloneData(updated);
    }

    const answer: SurveyAnswer = {
      id: generateId(
        'ans',
        snapshot.surveyAnswers.map((a) => a.id),
      ),
      projectId,
      visitId: input.visitId,
      participantId: input.participantId,
      questionId: input.questionId,
      value: cloneData(input.value),
      recordedAt,
    };
    snapshot.surveyAnswers.push(answer);
    this.saveSnapshot(snapshot);
    return cloneData(answer);
  }

  // ---------------------------------------------------------------------------
  // Group Sessions
  // ---------------------------------------------------------------------------

  async listGroupSessions(
    principal: Principal,
    projectId: string,
    filter: GroupSessionFilter = {},
  ): Promise<GroupSession[]> {
    assertProjectPermission(principal, projectId, 'view_data', 'list group sessions');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const results = snapshot.groupSessions.filter((s) => {
      if (s.projectId !== projectId) {
        return false;
      }
      if (filter.siteCode && s.siteCode !== filter.siteCode) {
        return false;
      }
      return true;
    });
    return cloneData(results);
  }

  async getGroupSession(
    principal: Principal,
    projectId: string,
    sessionId: string,
  ): Promise<GroupSession> {
    assertProjectPermission(principal, projectId, 'view_data', 'read group session');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const session = snapshot.groupSessions.find(
      (s) => s.id === sessionId && s.projectId === projectId,
    );
    if (!session) {
      throw new NotFoundError('GroupSession', sessionId);
    }
    return cloneData(session);
  }

  async createGroupSession(
    principal: Principal,
    projectId: string,
    input: CreateGroupSessionInput,
  ): Promise<GroupSession> {
    assertProjectPermission(principal, projectId, 'edit_data', 'create group session');
    if (!input.title.trim()) {
      throw new ValidationError('Session title is required.');
    }
    if (!input.date.trim() || !input.siteCode.trim()) {
      throw new ValidationError('Session date and site code are required.');
    }
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const id =
      input.id ??
      generateId(
        'sess',
        snapshot.groupSessions.map((s) => s.id),
      );
    const session: GroupSession = {
      id,
      projectId,
      title: input.title.trim(),
      date: input.date.trim(),
      siteCode: input.siteCode.trim(),
      facilitatorStaffId: input.facilitatorStaffId ?? principal.id,
      topics: [...input.topics],
      attendeeParticipantIds: [...input.attendeeParticipantIds],
      notes: input.notes,
    };
    snapshot.groupSessions.push(session);
    this.saveSnapshot(snapshot);
    return cloneData(session);
  }

  async updateGroupSession(
    principal: Principal,
    projectId: string,
    sessionId: string,
    input: UpdateGroupSessionInput,
  ): Promise<GroupSession> {
    assertProjectPermission(principal, projectId, 'edit_data', 'update group session');
    if (input.title !== undefined && !input.title.trim()) {
      throw new ValidationError('Session title is required.');
    }
    if (
      (input.date !== undefined && !input.date.trim()) ||
      (input.siteCode !== undefined && !input.siteCode.trim())
    ) {
      throw new ValidationError('Session date and site code are required.');
    }
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const index = snapshot.groupSessions.findIndex(
      (s) => s.id === sessionId && s.projectId === projectId,
    );
    const existing = snapshot.groupSessions[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('GroupSession', sessionId);
    }

    const updated: GroupSession = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      date: input.date !== undefined ? input.date.trim() : existing.date,
      siteCode: input.siteCode !== undefined ? input.siteCode.trim() : existing.siteCode,
      topics: input.topics ? [...input.topics] : existing.topics,
      attendeeParticipantIds: input.attendeeParticipantIds
        ? [...input.attendeeParticipantIds]
        : existing.attendeeParticipantIds,
    };
    snapshot.groupSessions[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  async deleteGroupSession(
    principal: Principal,
    projectId: string,
    sessionId: string,
  ): Promise<void> {
    assertProjectPermission(principal, projectId, 'edit_data', 'delete group session');
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const exists = snapshot.groupSessions.some(
      (s) => s.id === sessionId && s.projectId === projectId,
    );
    if (!exists) {
      throw new NotFoundError('GroupSession', sessionId);
    }

    snapshot.groupSessions = snapshot.groupSessions.filter((s) => s.id !== sessionId);
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Staff & Permissions
  // ---------------------------------------------------------------------------

  async listStaff(principal: Principal): Promise<StaffMember[]> {
    assertGlobalPermission(principal, 'manage_users', 'list staff members');
    const snapshot = this.loadSnapshot();
    return cloneData(snapshot.staffMembers);
  }

  async getStaffMember(principal: Principal, staffId: string): Promise<StaffMember> {
    if (principal.id !== staffId) {
      assertGlobalPermission(principal, 'manage_users', 'read staff member');
    }
    const snapshot = this.loadSnapshot();
    const staff = snapshot.staffMembers.find((s) => s.id === staffId);
    if (!staff) {
      throw new NotFoundError('StaffMember', staffId);
    }
    return cloneData(staff);
  }

  async createStaffMember(principal: Principal, input: CreateStaffInput): Promise<StaffMember> {
    assertGlobalPermission(principal, 'manage_users', 'create staff member');
    if (input.isSuperuser && !principal.isSuperuser) {
      throw new ForbiddenError('Only a superuser can create another superuser.', {
        principalId: principal.id,
        requiredPermission: 'superuser',
      });
    }

    const snapshot = this.loadSnapshot();
    const id =
      input.id ??
      generateId(
        'staff',
        snapshot.staffMembers.map((s) => s.id),
      );
    const staff: StaffMember = {
      id,
      name: input.name.trim(),
      email: input.email.trim(),
      role: input.role,
      isSuperuser: input.isSuperuser ?? false,
      globalPermissions: [...(input.globalPermissions ?? [])],
      active: input.active ?? true,
    };
    snapshot.staffMembers.push(staff);
    this.saveSnapshot(snapshot);
    return cloneData(staff);
  }

  async updateStaffMember(
    principal: Principal,
    staffId: string,
    input: UpdateStaffInput,
  ): Promise<StaffMember> {
    assertGlobalPermission(principal, 'manage_users', 'update staff member');
    if (input.isSuperuser && !principal.isSuperuser) {
      throw new ForbiddenError('Only a superuser can grant superuser status.', {
        principalId: principal.id,
        requiredPermission: 'superuser',
      });
    }

    const snapshot = this.loadSnapshot();
    const index = snapshot.staffMembers.findIndex((s) => s.id === staffId);
    const existing = snapshot.staffMembers[index];
    if (index === -1 || !existing) {
      throw new NotFoundError('StaffMember', staffId);
    }

    const updated: StaffMember = {
      ...existing,
      ...input,
      globalPermissions: input.globalPermissions
        ? [...input.globalPermissions]
        : existing.globalPermissions,
    };
    snapshot.staffMembers[index] = updated;
    this.saveSnapshot(snapshot);
    return cloneData(updated);
  }

  private assertCanManageProjectStaff(principal: Principal, projectId: string): void {
    const allowed =
      hasGlobalPermission(principal, 'manage_users') ||
      hasProjectPermission(principal, projectId, 'manage_staff');
    if (!allowed) {
      throw new ForbiddenError(
        `Principal '${principal.id}' lacks permission to manage staff on project '${projectId}'.`,
        {
          principalId: principal.id,
          requiredPermission: 'manage_staff|manage_users',
          projectId,
        },
      );
    }
  }

  async listProjectPermissions(
    principal: Principal,
    projectId: string,
  ): Promise<PermissionRecord[]> {
    this.assertCanManageProjectStaff(principal, projectId);
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    return cloneData(snapshot.permissionRecords.filter((record) => record.projectId === projectId));
  }

  async setProjectPermissions(
    principal: Principal,
    projectId: string,
    staffId: string,
    permissions: readonly ProjectPermission[],
  ): Promise<PermissionRecord> {
    this.assertCanManageProjectStaff(principal, projectId);
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    const staffExists = snapshot.staffMembers.some((s) => s.id === staffId);
    if (!staffExists) {
      throw new NotFoundError('StaffMember', staffId);
    }

    const existingIndex = snapshot.permissionRecords.findIndex(
      (r) => r.projectId === projectId && r.staffId === staffId,
    );
    const existing = snapshot.permissionRecords[existingIndex];
    const deduped = Array.from(new Set(permissions));

    if (existingIndex !== -1 && existing) {
      const updated: PermissionRecord = {
        ...existing,
        permissions: deduped,
      };
      snapshot.permissionRecords[existingIndex] = updated;
      this.saveSnapshot(snapshot);
      return cloneData(updated);
    }

    const record: PermissionRecord = {
      id: generateId(
        'perm',
        snapshot.permissionRecords.map((r) => r.id),
      ),
      staffId,
      projectId,
      permissions: deduped,
    };
    snapshot.permissionRecords.push(record);
    this.saveSnapshot(snapshot);
    return cloneData(record);
  }

  async removeProjectPermissions(
    principal: Principal,
    projectId: string,
    staffId: string,
  ): Promise<void> {
    this.assertCanManageProjectStaff(principal, projectId);
    const snapshot = this.loadSnapshot();
    this.requireProject(snapshot, projectId);

    snapshot.permissionRecords = snapshot.permissionRecords.filter(
      (r) => !(r.projectId === projectId && r.staffId === staffId),
    );
    this.saveSnapshot(snapshot);
  }

  // ---------------------------------------------------------------------------
  // Analytics & Maintenance
  // ---------------------------------------------------------------------------

  async getProjectAnalyticsSnapshot(
    principal: Principal,
    projectId: string,
  ): Promise<ProjectAnalyticsSnapshot> {
    assertProjectPermission(principal, projectId, 'view_analytics', 'read project analytics');
    const snapshot = this.loadSnapshot();
    const project = this.requireProject(snapshot, projectId);

    return cloneData({
      project,
      participants: snapshot.participants.filter((p) => p.projectId === projectId),
      visits: snapshot.visits.filter((v) => v.projectId === projectId),
      measurements: snapshot.measurements.filter((m) => m.projectId === projectId),
      groupSessions: snapshot.groupSessions.filter((s) => s.projectId === projectId),
    });
  }

  async resetToSeed(principal: Principal): Promise<void> {
    assertSuperuser(principal, 'reset dataset to seed');
    const seeded = generateSeedData(this.seed);
    this.saveSnapshot(seeded);
  }
}
