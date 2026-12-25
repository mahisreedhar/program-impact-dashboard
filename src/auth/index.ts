export { AuthProvider, type AuthProviderProps } from './AuthContext';
export {
  DEMO_ROLE_PRINCIPAL_IDS,
  ROLE_BADGE_CLASSES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type AuthContextValue,
} from './authContextDef';
export { clearStoredPrincipalId } from './authStorage';
export { PermissionGuard, type PermissionGuardProps } from './PermissionGuard';
export { ProtectedRoute, type ProtectedRouteProps } from './ProtectedRoute';
export { useAuth } from './useAuth';
export {
  describePermissionRequirement,
  evaluatePermissionRequirement,
  usePermissions,
  type PermissionRequirement,
  type PermissionsApi,
} from './usePermissions';
