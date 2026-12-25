import type { ReactNode } from 'react';
import {
  evaluatePermissionRequirement,
  usePermissions,
  type PermissionRequirement,
} from './usePermissions';

export interface PermissionGuardProps extends PermissionRequirement {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Conditionally renders children only when the active principal satisfies the requirement.
 */
export function PermissionGuard({
  children,
  fallback = null,
  requireSuperuser,
  globalPermission,
  projectId,
  projectPermission,
  anyProjectPermission,
  requireAny,
}: PermissionGuardProps) {
  const permissions = usePermissions();
  const allowed = evaluatePermissionRequirement(permissions, {
    requireSuperuser,
    globalPermission,
    projectId,
    projectPermission,
    anyProjectPermission,
    requireAny,
  });

  return allowed ? <>{children}</> : <>{fallback}</>;
}
