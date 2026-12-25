import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { getSeedPrincipals } from '../data';
import type { Principal } from '../domain';
import { AuthContext, DEMO_ROLE_PRINCIPAL_IDS, type AuthContextValue } from './authContextDef';
import { readStoredPrincipalId, writeStoredPrincipalId } from './authStorage';

const DEFAULT_PRINCIPAL_ID = 'staff-01';

export interface AuthProviderProps {
  children: ReactNode;
  initialPrincipalId?: string | null;
  disablePersistence?: boolean;
}

function resolveInitialPrincipalId(
  principals: readonly Principal[],
  initialPrincipalId: string | null | undefined,
  disablePersistence: boolean,
): string | null {
  if (initialPrincipalId !== undefined) {
    if (initialPrincipalId === null) {
      return null;
    }
    return principals.some((p) => p.id === initialPrincipalId)
      ? initialPrincipalId
      : DEFAULT_PRINCIPAL_ID;
  }

  if (!disablePersistence) {
    const stored = readStoredPrincipalId();
    if (stored === null) {
      return null;
    }
    if (stored !== undefined) {
      return principals.some((p) => p.id === stored) ? stored : DEFAULT_PRINCIPAL_ID;
    }
  }

  return DEFAULT_PRINCIPAL_ID;
}

/**
 * Provides the active demo Principal and role-switching actions to the application.
 */
export function AuthProvider({
  children,
  initialPrincipalId,
  disablePersistence = false,
}: AuthProviderProps) {
  const principals = useMemo(() => getSeedPrincipals(), []);

  const demoRolePrincipals = useMemo(
    () =>
      DEMO_ROLE_PRINCIPAL_IDS.map((id) => principals.find((p) => p.id === id)).filter(
        (p): p is Principal => p !== undefined,
      ),
    [principals],
  );

  const [activePrincipalId, setActivePrincipalId] = useState<string | null>(() =>
    resolveInitialPrincipalId(principals, initialPrincipalId, disablePersistence),
  );

  const principal = useMemo(
    () => principals.find((p) => p.id === activePrincipalId) ?? null,
    [principals, activePrincipalId],
  );

  const selectPrincipal = useCallback(
    (principalId: string) => {
      if (!principals.some((p) => p.id === principalId)) {
        return;
      }
      setActivePrincipalId(principalId);
      if (!disablePersistence) {
        writeStoredPrincipalId(principalId);
      }
    },
    [principals, disablePersistence],
  );

  const signOut = useCallback(() => {
    setActivePrincipalId(null);
    if (!disablePersistence) {
      writeStoredPrincipalId(null);
    }
  }, [disablePersistence]);

  const value = useMemo<AuthContextValue>(
    () => ({
      principal,
      principals,
      demoRolePrincipals,
      selectPrincipal,
      signOut,
    }),
    [principal, principals, demoRolePrincipals, selectPrincipal, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
