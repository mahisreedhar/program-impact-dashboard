const ACTIVE_PROJECT_STORAGE_KEY = 'lcp_active_project_id';

/**
 * Reads the persisted active project ID from sessionStorage.
 */
export function readStoredActiveProjectId(): string | null {
  try {
    return window.sessionStorage.getItem(ACTIVE_PROJECT_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Persists or clears the active project ID in sessionStorage.
 */
export function writeStoredActiveProjectId(projectId: string | null): void {
  try {
    if (projectId) {
      window.sessionStorage.setItem(ACTIVE_PROJECT_STORAGE_KEY, projectId);
    } else {
      window.sessionStorage.removeItem(ACTIVE_PROJECT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Clears the persisted active project ID from sessionStorage.
 */
export function clearStoredActiveProjectId(): void {
  writeStoredActiveProjectId(null);
}
