import { useMemo } from 'react';
import {
  hasGlobalPermission as domainHasGlobalPermission,
  hasProjectPermission as domainHasProjectPermission,
  type GlobalPermission,
  type Principal,
  type ProjectPermission,
} from '../domain';
import { useAuth } from './useAuth';

export interface PermissionRequirement {
  requireSuperuser?: boolean;
  globalPermission?: GlobalPermission;
  projectId?: string;
  projectPermission?: ProjectPermission;
  anyProjectPermission?: ProjectPermission;
  requireAny?: boolean;
}

export interface PermissionsApi {
  principal: Principal | null;
  isSuperuser: boolean;
  hasGlobalPermission: (permission: GlobalPermission) => boolean;
  hasProjectPermission: (projectId: string, permission: ProjectPermission) => boolean;
  canAccessAnyProject: (permission?: ProjectPermission) => boolean;
}

/**
 * Evaluates a PermissionRequirement against a PermissionsApi instance.
 */
export function evaluatePermissionRequirement(
  api: PermissionsApi,
  req: PermissionRequirement,
): boolean {
  if (!api.principal) {
    return false;
  }

  const checks: boolean[] = [];

  if (req.requireSuperuser) {
    checks.push(api.isSuperuser);
  }
  if (req.globalPermission) {
    checks.push(api.hasGlobalPermission(req.globalPermission));
  }
  if (req.projectId && req.projectPermission) {
    checks.push(api.hasProjectPermission(req.projectId, req.projectPermission));
  }
  if (req.anyProjectPermission) {
    checks.push(api.canAccessAnyProject(req.anyProjectPermission));
  }

  if (checks.length === 0) {
    return true;
  }

  return req.requireAny ? checks.some(Boolean) : checks.every(Boolean);
}

/**
 * Returns a human-readable summary of the permissions required by a guard or route.
 */
export function describePermissionRequirement(req: PermissionRequirement): string {
  const parts: string[] = [];

  if (req.requireSuperuser) {
    parts.push('superuser');
  }
  if (req.globalPermission) {
    parts.push(req.globalPermission);
  }
  if (req.projectId && req.projectPermission) {
    parts.push(`${req.projectPermission} (${req.projectId})`);
  }
  if (req.anyProjectPermission) {
    parts.push(req.anyProjectPermission);
  }

  if (parts.length === 0) {
    return 'authenticated session';
  }

  return parts.join(req.requireAny ? ' or ' : ' and ');
}

/**
 * Exposes permission helpers bound to the active principal, delegating to domain rules.
 */
export function usePermissions(): PermissionsApi {
  const { principal } = useAuth();

  return useMemo<PermissionsApi>(() => {
    const isSuperuser = principal?.isSuperuser ?? false;

    const hasGlobalPermission = (permission: GlobalPermission): boolean => {
      if (!principal) {
        return false;
      }
      return domainHasGlobalPermission(principal, permission);
    };

    const hasProjectPermission = (projectId: string, permission: ProjectPermission): boolean => {
      if (!principal) {
        return false;
      }
      return domainHasProjectPermission(principal, projectId, permission);
    };

    const canAccessAnyProject = (permission: ProjectPermission = 'view'): boolean => {
      if (!principal) {
        return false;
      }
      if (principal.isSuperuser) {
        return true;
      }
      if (permission === 'view' && domainHasGlobalPermission(principal, 'view_all_projects')) {
        return true;
      }
      return Object.keys(principal.projectPermissions).some((projectId) =>
        domainHasProjectPermission(principal, projectId, permission),
      );
    };

    return {
      principal,
      isSuperuser,
      hasGlobalPermission,
      hasProjectPermission,
      canAccessAnyProject,
    };
  }, [principal]);
}
