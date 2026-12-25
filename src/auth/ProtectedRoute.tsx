import type { ReactNode } from 'react';
import { NotAuthorizedPage } from '../pages/NotAuthorizedPage';
import {
  describePermissionRequirement,
  evaluatePermissionRequirement,
  usePermissions,
  type PermissionRequirement,
} from './usePermissions';

export interface ProtectedRouteProps extends PermissionRequirement {
  children: ReactNode;
  resourceName?: string;
}

/**
 * Route guard that renders NotAuthorizedPage when the active principal lacks required permissions.
 */
export function ProtectedRoute({
  children,
  resourceName,
  requireSuperuser,
  globalPermission,
  projectId,
  projectPermission,
  anyProjectPermission,
  requireAny,
}: ProtectedRouteProps) {
  const permissions = usePermissions();
  const requirement: PermissionRequirement = {
    requireSuperuser,
    globalPermission,
    projectId,
    projectPermission,
    anyProjectPermission,
    requireAny,
  };

  if (!evaluatePermissionRequirement(permissions, requirement)) {
    return (
      <NotAuthorizedPage
        requiredPermission={describePermissionRequirement(requirement)}
        resourceName={resourceName}
      />
    );
  }

  return <>{children}</>;
}
