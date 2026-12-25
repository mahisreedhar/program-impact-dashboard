import { beforeEach, describe, expect, it } from 'vitest';
import { getSeedPrincipals } from '../data';
import { ForbiddenError, NotFoundError, ValidationError, type Principal } from '../domain';
import { LocalStorageRepository, STORAGE_KEY } from './localStorageRepository';

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

function getPrincipalById(principals: Principal[], id: string): Principal {
  const found = principals.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Missing seed principal ${id}`);
  }
  return found;
}

describe('LocalStorageRepository', () => {
  let storage: MemoryStorage;
  let repo: LocalStorageRepository;
  let principals: Principal[];
  let superuser: Principal;
  let globalAdmin: Principal;
  let northManager: Principal;
  let northEditor: Principal;
  let centralViewer: Principal;
  let multiViewer: Principal;

  beforeEach(() => {
    storage = new MemoryStorage();
    repo = new LocalStorageRepository({ storage });
    principals = getSeedPrincipals();
    superuser = getPrincipalById(principals, 'staff-01');
    globalAdmin = getPrincipalById(principals, 'staff-02');
    northManager = getPrincipalById(principals, 'staff-03');
    northEditor = getPrincipalById(principals, 'staff-06');
    centralViewer = getPrincipalById(principals, 'staff-07');
    multiViewer = getPrincipalById(principals, 'staff-08');
  });

  describe('seeding, persistence, and recovery', () => {
    it('auto-seeds when storage is empty and persists across instances', async () => {
      expect(storage.getItem(STORAGE_KEY)).toBeNull();

      const projects = await repo.listProjects(superuser);
      expect(projects).toHaveLength(3);
      expect(storage.getItem(STORAGE_KEY)).not.toBeNull();

      const created = await repo.createParticipant(northEditor, 'proj-north', {
        alias: 'Participant 999',
        caregiverAlias: 'Caregiver 999',
        sex: 'female',
        ageMonths: 18,
        birthCohort: '2024-06',
        siteCode: 'SITE-A1',
        enrolledAt: '2026-03-01',
      });

      const secondRepo = new LocalStorageRepository({ storage });
      const fetched = await secondRepo.getParticipant(northManager, 'proj-north', created.id);
      expect(fetched.alias).toBe('Participant 999');
    });

    it('recovers by re-seeding when storage contains corrupted JSON or wrong schemaVersion', async () => {
      storage.setItem(STORAGE_KEY, '{not-valid-json');
      const recovered = await repo.listProjects(superuser);
      expect(recovered).toHaveLength(3);

      storage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 999, projects: [] }));
      const reseeded = await repo.listProjects(superuser);
      expect(reseeded).toHaveLength(3);
    });

    it('allows superuser to resetToSeed and forbids non-superusers', async () => {
      await repo.createParticipant(northEditor, 'proj-north', {
        alias: 'Participant 998',
        caregiverAlias: 'Caregiver 998',
        sex: 'male',
        ageMonths: 24,
        birthCohort: '2024-01',
        siteCode: 'SITE-A2',
        enrolledAt: '2026-03-01',
      });

      await expect(repo.resetToSeed(northManager)).rejects.toThrow(ForbiddenError);
      await expect(repo.resetToSeed(globalAdmin)).rejects.toThrow(ForbiddenError);

      await repo.resetToSeed(superuser);
      const participants = await repo.listParticipants(superuser, 'proj-north');
      expect(participants.some((p) => p.alias === 'Participant 998')).toBe(false);
    });
  });

  describe('CRUD and cascading deletes', () => {
    it('creates, updates, and cascades delete for participants, visits, and measurements', async () => {
      const participant = await repo.createParticipant(northEditor, 'proj-north', {
        alias: 'Participant 501',
        caregiverAlias: 'Caregiver 501',
        sex: 'female',
        ageMonths: 12,
        birthCohort: '2025-01',
        siteCode: 'SITE-A1',
        enrolledAt: '2026-03-05',
      });

      const updated = await repo.updateParticipant(northEditor, 'proj-north', participant.id, {
        notes: 'Follow-up scheduled',
      });
      expect(updated.notes).toBe('Follow-up scheduled');

      const visit = await repo.createVisit(northEditor, 'proj-north', {
        participantId: participant.id,
        phase: 'baseline',
        date: '2026-03-06',
      });

      const measurement = await repo.createMeasurement(northEditor, 'proj-north', {
        visitId: visit.id,
        participantId: participant.id,
        weightKg: 9.2,
        heightCm: 74.5,
        muacCm: 13.8,
      });

      const updatedMeas = await repo.updateMeasurement(northEditor, 'proj-north', measurement.id, {
        weightKg: 9.4,
      });
      expect(updatedMeas.weightKg).toBe(9.4);

      await repo.saveSurveyAnswer(northEditor, 'proj-north', {
        visitId: visit.id,
        participantId: participant.id,
        questionId: 'q-global-1',
        value: 3,
      });

      await repo.deleteParticipant(northManager, 'proj-north', participant.id);

      await expect(repo.getParticipant(northManager, 'proj-north', participant.id)).rejects.toThrow(
        NotFoundError,
      );
      const visits = await repo.listVisits(northManager, 'proj-north', {
        participantId: participant.id,
      });
      const measurements = await repo.listMeasurements(northManager, 'proj-north', {
        participantId: participant.id,
      });
      expect(visits).toHaveLength(0);
      expect(measurements).toHaveLength(0);
    });

    it('supports global and project-scoped survey questions and group sessions', async () => {
      const globalQ = await repo.createGlobalSurveyQuestion(globalAdmin, {
        prompt: 'Synthetic global question',
        type: 'boolean',
        required: true,
      });
      const projectQ = await repo.createProjectSurveyQuestion(northManager, 'proj-north', {
        prompt: 'Synthetic north question',
        type: 'text',
      });

      const northQuestions = await repo.listProjectSurveyQuestions(northEditor, 'proj-north');
      expect(northQuestions.some((q) => q.id === globalQ.id)).toBe(true);
      expect(northQuestions.some((q) => q.id === projectQ.id)).toBe(true);

      const session = await repo.createGroupSession(northEditor, 'proj-north', {
        title: 'Extra Workshop',
        date: '2026-04-01',
        siteCode: 'SITE-A1',
        topics: ['Balanced Meals'],
        attendeeParticipantIds: ['part-101'],
      });
      const updatedSession = await repo.updateGroupSession(northEditor, 'proj-north', session.id, {
        notes: 'Well attended',
      });
      expect(updatedSession.notes).toBe('Well attended');

      await repo.deleteGroupSession(northEditor, 'proj-north', session.id);
      await expect(repo.getGroupSession(northEditor, 'proj-north', session.id)).rejects.toThrow(
        NotFoundError,
      );
    });

    it('persists survey section, prefill, visibilityRule (including null clear), and validates empty inputs', async () => {
      const globalQ = await repo.createGlobalSurveyQuestion(globalAdmin, {
        prompt: 'Household meal schedule',
        type: 'single_choice',
        options: ['Regular', 'Irregular'],
        section: 'Nutrition & Meals',
        prefillFromBaseline: true,
      });
      expect(globalQ.section).toBe('Nutrition & Meals');
      expect(globalQ.prefillFromBaseline).toBe(true);
      expect(globalQ.options).toEqual(['Regular', 'Irregular']);

      const updatedGlobal = await repo.updateGlobalSurveyQuestion(globalAdmin, globalQ.id, {
        type: 'text',
        prefillFromBaseline: false,
      });
      expect(updatedGlobal.type).toBe('text');
      expect(updatedGlobal.options).toBeUndefined();
      expect(updatedGlobal.prefillFromBaseline).toBe(false);

      const projQ = await repo.createProjectSurveyQuestion(northManager, 'proj-north', {
        prompt: 'Follow-up details',
        type: 'text',
        section: 'Project Follow-up',
        prefillFromBaseline: true,
        visibilityRule: { dependsOnQuestionId: 'q-global-2', equalsValue: false },
      });
      expect(projQ.visibilityRule).toEqual({
        dependsOnQuestionId: 'q-global-2',
        equalsValue: false,
      });

      const clearedProjQ = await repo.updateProjectSurveyQuestion(
        northManager,
        'proj-north',
        projQ.id,
        { visibilityRule: null },
      );
      expect(clearedProjQ.visibilityRule).toBeUndefined();

      await expect(
        repo.createGlobalSurveyQuestion(globalAdmin, { prompt: '   ', type: 'text' }),
      ).rejects.toThrow(ValidationError);

      await expect(
        repo.createGroupSession(northEditor, 'proj-north', {
          title: '   ',
          date: '2026-04-01',
          siteCode: 'SITE-A1',
          topics: ['Balanced Meals'],
          attendeeParticipantIds: [],
        }),
      ).rejects.toThrow(ValidationError);

      await expect(
        repo.createGroupSession(northEditor, 'proj-north', {
          title: 'Valid Title',
          date: '',
          siteCode: 'SITE-A1',
          topics: ['Balanced Meals'],
          attendeeParticipantIds: [],
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('RBAC, superuser bypass, and cross-project isolation', () => {
    it('enforces project visibility and cross-project isolation', async () => {
      const northProjects = await repo.listProjects(northManager);
      expect(northProjects.map((p) => p.id)).toEqual(['proj-north']);

      const allProjectsForGlobalAdmin = await repo.listProjects(globalAdmin);
      expect(allProjectsForGlobalAdmin).toHaveLength(3);

      // North manager cannot read or mutate Central or South
      await expect(repo.getProject(northManager, 'proj-central')).rejects.toThrow(ForbiddenError);
      await expect(repo.listParticipants(northManager, 'proj-central')).rejects.toThrow(
        ForbiddenError,
      );
      await expect(
        repo.createParticipant(northManager, 'proj-south', {
          alias: 'Participant 900',
          caregiverAlias: 'Caregiver 900',
          sex: 'female',
          ageMonths: 10,
          birthCohort: '2025-05',
          siteCode: 'SITE-C1',
          enrolledAt: '2026-03-01',
        }),
      ).rejects.toThrow(ForbiddenError);

      // Querying a Central participant under proj-north throws NotFoundError
      const centralParticipants = await repo.listParticipants(superuser, 'proj-central');
      const centralParticipant = centralParticipants[0];
      expect(centralParticipant).toBeDefined();
      if (centralParticipant) {
        await expect(
          repo.getParticipant(northManager, 'proj-north', centralParticipant.id),
        ).rejects.toThrow(NotFoundError);
      }
    });

    it('blocks unauthorized mutations by viewers and data editors', async () => {
      // Viewer (centralViewer) can read Central data & analytics, but cannot edit
      const centralParticipants = await repo.listParticipants(centralViewer, 'proj-central');
      expect(centralParticipants.length).toBeGreaterThan(0);
      await expect(
        repo.getProjectAnalyticsSnapshot(centralViewer, 'proj-central'),
      ).resolves.toBeDefined();

      await expect(
        repo.createParticipant(centralViewer, 'proj-central', {
          alias: 'Participant 888',
          caregiverAlias: 'Caregiver 888',
          sex: 'male',
          ageMonths: 15,
          birthCohort: '2024-11',
          siteCode: 'SITE-B1',
          enrolledAt: '2026-03-01',
        }),
      ).rejects.toThrow(ForbiddenError);

      // Multi-site viewer has view + view_analytics only (no view_data)
      await expect(
        repo.getProjectAnalyticsSnapshot(multiViewer, 'proj-north'),
      ).resolves.toBeDefined();
      await expect(repo.listParticipants(multiViewer, 'proj-north')).rejects.toThrow(
        ForbiddenError,
      );

      // Data editor cannot configure project, manage questions, or manage staff
      await expect(
        repo.updateProject(northEditor, 'proj-north', { status: 'completed' }),
      ).rejects.toThrow(ForbiddenError);
      await expect(
        repo.createProjectSurveyQuestion(northEditor, 'proj-north', {
          prompt: 'Unauthorized question',
          type: 'text',
        }),
      ).rejects.toThrow(ForbiddenError);
      await expect(repo.listProjectPermissions(northEditor, 'proj-north')).rejects.toThrow(
        ForbiddenError,
      );
    });

    it('enforces global permission boundaries and ForbiddenError metadata', async () => {
      // Project manager cannot access global question bank or global staff list
      await expect(repo.listGlobalSurveyQuestions(northManager)).rejects.toThrow(ForbiddenError);
      await expect(repo.listStaff(northManager)).rejects.toThrow(ForbiddenError);

      // Global admin can manage staff & global question bank, but cannot create superuser or delete projects
      const staffList = await repo.listStaff(globalAdmin);
      expect(staffList).toHaveLength(8);

      await expect(
        repo.createStaffMember(globalAdmin, {
          name: 'Blocked Superuser',
          email: 'staff99@lakeside.example',
          role: 'superuser',
          isSuperuser: true,
        }),
      ).rejects.toThrow(ForbiddenError);

      await expect(repo.deleteProject(globalAdmin, 'proj-south')).rejects.toThrow(ForbiddenError);

      try {
        await repo.listStaff(centralViewer);
        expect.unreachable('Expected ForbiddenError');
      } catch (err) {
        expect(err).toBeInstanceOf(ForbiddenError);
        expect((err as ForbiddenError).code).toBe('FORBIDDEN');
      }
    });

    it('allows superuser to bypass all project and global checks', async () => {
      const created = await repo.createProject(superuser, {
        name: 'Lakeside East Pilot',
        code: 'LCP-EAST',
        description: 'Synthetic pilot center',
        siteCodes: ['SITE-D1'],
        startDate: '2026-04-01',
      });
      expect(created.code).toBe('LCP-EAST');

      const staffMember = await repo.createStaffMember(superuser, {
        name: 'East Coordinator',
        email: 'staff09@lakeside.example',
        role: 'project_manager',
      });
      const perm = await repo.setProjectPermissions(superuser, created.id, staffMember.id, [
        'view',
        'view_data',
        'edit_data',
      ]);
      expect(perm.permissions).toEqual(['view', 'view_data', 'edit_data']);

      await repo.deleteProject(superuser, created.id);
      await expect(repo.getProject(superuser, created.id)).rejects.toThrow(NotFoundError);
    });
  });
});
