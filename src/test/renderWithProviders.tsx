import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../auth';
import { ProjectProvider } from '../projects';
import { LocalStorageRepository, type Repository } from '../repositories';

/**
 * Creates a repository backed by an isolated, freshly seeded localStorage key.
 */
export function createTestRepository(): LocalStorageRepository {
  return new LocalStorageRepository({ storageKey: `test-${Math.random()}` });
}

/**
 * Renders UI inside Auth, Project, and Router providers for the given demo principal.
 */
export function renderWithProviders(
  ui: ReactElement,
  options: { principalId: string; repository?: Repository; route?: string },
) {
  const repository = options.repository ?? createTestRepository();
  const result = render(
    <MemoryRouter initialEntries={[options.route ?? '/']}>
      <AuthProvider initialPrincipalId={options.principalId} disablePersistence>
        <ProjectProvider repository={repository}>{ui}</ProjectProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
  return { ...result, repository };
}
