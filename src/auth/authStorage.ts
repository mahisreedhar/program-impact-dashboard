const STORAGE_KEY = 'lcp_demo_active_principal_v1';
const SIGNED_OUT_SENTINEL = '__signed_out__';

/**
 * Reads the persisted demo principal ID from sessionStorage.
 * Returns `undefined` when unset, `null` when explicitly signed out, or the principal ID string.
 */
export function readStoredPrincipalId(): string | null | undefined {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return undefined;
    }
    if (raw === SIGNED_OUT_SENTINEL) {
      return null;
    }
    return raw;
  } catch {
    return undefined;
  }
}

/**
 * Persists the active demo principal ID (or signed-out state) to sessionStorage.
 */
export function writeStoredPrincipalId(principalId: string | null): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, principalId ?? SIGNED_OUT_SENTINEL);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Clears the persisted demo principal ID from sessionStorage.
 */
export function clearStoredPrincipalId(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}
