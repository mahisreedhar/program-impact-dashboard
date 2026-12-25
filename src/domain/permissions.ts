import { ForbiddenError } from './errors';

export const GLOBAL_PERMISSIONS = [
  'manage_users',
  'manage_question_bank',
  'view_all_projects',
] as const;

export type GlobalPermission = (typeof GLOBAL_PERMISSIONS)[number];

export const PROJECT_PERMISSIONS = [
  'view',
  'configure',
  'manage_questions',
  'manage_staff',
  'view_data',
  'edit_data',
  'view_analytics',
] as const;

export type ProjectPermission = (typeof PROJECT_PERMISSIONS)[number];

export type RoleName = 'superuser' | 'global_admin' | 'project_manager' | 'data_editor' | 'viewer';

export interface Principal {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: RoleName;
  readonly isSuperuser: boolean;
  readonly globalPermissions: readonly GlobalPermission[];
  readonly projectPermissions: Readonly<Record<string, readonly ProjectPermission[]>>;
}

/**
 * Returns true if the principal is a superuser or holds the specified global permission.
 */
export function hasGlobalPermission(principal: Principal, permission: GlobalPermission): boolean {
  return principal.isSuperuser || principal.globalPermissions.includes(permission);
}

/**
 * Returns true if the principal is a superuser, holds a global view-all-projects grant
 * (for 'view'), or holds the specified permission on the given project.
 */
export function hasProjectPermission(
  principal: Principal,
  projectId: string,
  permission: ProjectPermission,
): boolean {
  if (principal.isSuperuser) {
    return true;
  }
  if (permission === 'view' && hasGlobalPermission(principal, 'view_all_projects')) {
    return true;
  }
  const perms = principal.projectPermissions[projectId];
  return perms ? perms.includes(permission) : false;
}

/**
 * Throws ForbiddenError unless the principal is a superuser.
 */
export function assertSuperuser(principal: Principal, action = 'perform this action'): void {
  if (!principal.isSuperuser) {
    throw new ForbiddenError(`Principal '${principal.id}' must be a superuser to ${action}.`, {
      principalId: principal.id,
      requiredPermission: 'superuser',
    });
  }
}

/**
 * Throws ForbiddenError unless the principal holds the required global permission.
 */
export function assertGlobalPermission(
  principal: Principal,
  permission: GlobalPermission,
  action = `exercise global permission '${permission}'`,
): void {
  if (!hasGlobalPermission(principal, permission)) {
    throw new ForbiddenError(
      `Principal '${principal.id}' lacks global permission '${permission}' to ${action}.`,
      { principalId: principal.id, requiredPermission: permission },
    );
  }
}

/**
 * Throws ForbiddenError unless the principal holds the required project-scoped permission.
 */
export function assertProjectPermission(
  principal: Principal,
  projectId: string,
  permission: ProjectPermission,
  action = `perform '${permission}' on project '${projectId}'`,
): void {
  if (!hasProjectPermission(principal, projectId, permission)) {
    throw new ForbiddenError(
      `Principal '${principal.id}' lacks '${permission}' permission on project '${projectId}' to ${action}.`,
      { principalId: principal.id, requiredPermission: permission, projectId },
    );
  }
}

/**
 * Throws ForbiddenError unless the principal holds at least one of the listed project permissions.
 */
export function assertAnyProjectPermission(
  principal: Principal,
  projectId: string,
  permissions: readonly ProjectPermission[],
  action = `access project '${projectId}'`,
): void {
  const allowed = permissions.some((permission) =>
    hasProjectPermission(principal, projectId, permission),
  );
  if (!allowed) {
    throw new ForbiddenError(
      `Principal '${principal.id}' lacks required permissions (${permissions.join(', ')}) on project '${projectId}' to ${action}.`,
      {
        principalId: principal.id,
        requiredPermission: permissions.join('|'),
        projectId,
      },
    );
  }
}
