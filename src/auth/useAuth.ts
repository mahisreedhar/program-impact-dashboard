import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from './authContextDef';

/**
 * Returns the active authentication context or throws if used outside AuthProvider.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
