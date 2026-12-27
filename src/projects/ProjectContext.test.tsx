import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthProvider, useAuth } from '../auth';
import { LocalStorageRepository } from '../repositories';
import { ProjectProvider } from './ProjectContext';
import { clearStoredActiveProjectId } from './projectStorage';
import { useProjects } from './useProjects';

function Probe() {
  const { projects, activeProjectId, loading, error, setActiveProject } = useProjects();
  const { selectPrincipal } = useAuth();
  return (
    <div>
      <p data-testid="state">{loading ? 'loading' : 'ready'}</p>
      <p data-testid="error">{error ?? 'none'}</p>
      <p data-testid="projects">{projects.map((p) => p.id).join(',')}</p>
      <p data-testid="active">{activeProjectId ?? 'none'}</p>
      <button onClick={() => setActiveProject('proj-south')}>pick south</button>
      <button onClick={() => setActiveProject(null)}>clear project</button>
      <button onClick={() => selectPrincipal('staff-03')}>as north manager</button>
      <button onClick={() => selectPrincipal('staff-01')}>as superuser</button>
      <button onClick={() => selectPrincipal('staff-05')}>as south manager</button>
    </div>
  );
}

function renderProbe(principalId: string) {
  const repository = new LocalStorageRepository({
    storageKey: `test-${Math.random()}`,
  });
  render(
    <AuthProvider initialPrincipalId={principalId} disablePersistence>
      <ProjectProvider repository={repository}>
        <Probe />
      </ProjectProvider>
    </AuthProvider>,
  );
  return repository;
}

describe('ProjectProvider', () => {
  beforeEach(() => {
    clearStoredActiveProjectId();
  });

  it('loads every project for a superuser and requires an explicit selection', async () => {
    renderProbe('staff-01');
    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(screen.getByTestId('projects')).toHaveTextContent('proj-north,proj-central,proj-south');
    expect(screen.getByTestId('active')).toHaveTextContent('none');
  });

  it('exposes only the assigned project and auto-selects it for a project manager', async () => {
    renderProbe('staff-03');
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(screen.getByTestId('projects')).toHaveTextContent(/^proj-north$/);
    expect(screen.getByTestId('active')).toHaveTextContent('proj-north');
  });

  it('shows both assigned projects for a multi-site viewer', async () => {
    renderProbe('staff-08');
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(screen.getByTestId('projects')).toHaveTextContent('proj-north,proj-south');
  });

  it('resets an inaccessible selection when the role changes', async () => {
    const user = userEvent.setup();
    renderProbe('staff-01');
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));

    await user.click(screen.getByRole('button', { name: 'pick south' }));
    expect(screen.getByTestId('active')).toHaveTextContent('proj-south');

    await user.click(screen.getByRole('button', { name: 'as north manager' }));
    await waitFor(() => expect(screen.getByTestId('projects')).toHaveTextContent(/^proj-north$/));
    expect(screen.getByTestId('active')).toHaveTextContent('proj-north');

    await user.click(screen.getByRole('button', { name: 'as superuser' }));
    await waitFor(() => expect(screen.getByTestId('projects')).toHaveTextContent(/proj-south/));
    expect(screen.getByTestId('active')).toHaveTextContent('none');
  });

  it('reports repository failures as an error state', async () => {
    const repository = new LocalStorageRepository({ storageKey: `test-${Math.random()}` });
    repository.listProjects = () => Promise.reject(new Error('boom'));
    render(
      <AuthProvider initialPrincipalId="staff-01" disablePersistence>
        <ProjectProvider repository={repository}>
          <Probe />
        </ProjectProvider>
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('boom'));
    expect(screen.getByTestId('state')).toHaveTextContent('ready');
  });

  it('reloads projects after a mutation when refreshProjects is called', async () => {
    const repository = new LocalStorageRepository({ storageKey: `test-${Math.random()}` });
    let refresh: () => void = () => {};
    function Capture() {
      refresh = useProjects().refreshProjects;
      return <Probe />;
    }
    render(
      <AuthProvider initialPrincipalId="staff-01" disablePersistence>
        <ProjectProvider repository={repository}>
          <Capture />
        </ProjectProvider>
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    const [superuser] = (await import('../data')).getSeedPrincipals();
    await repository.deleteProject(superuser!, 'proj-south');
    act(() => refresh());
    await waitFor(() =>
      expect(screen.getByTestId('projects')).toHaveTextContent('proj-north,proj-central'),
    );
    expect(screen.getByTestId('projects')).not.toHaveTextContent('proj-south');
  });

  it('persists activeProjectId in sessionStorage across remount and clears on reset', async () => {
    const user = userEvent.setup();
    const repository = new LocalStorageRepository({ storageKey: `test-${Math.random()}` });
    const first = render(
      <AuthProvider initialPrincipalId="staff-01" disablePersistence>
        <ProjectProvider repository={repository}>
          <Probe />
        </ProjectProvider>
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    await user.click(screen.getByRole('button', { name: 'pick south' }));
    expect(screen.getByTestId('active')).toHaveTextContent('proj-south');
    first.unmount();

    const second = render(
      <AuthProvider initialPrincipalId="staff-01" disablePersistence>
        <ProjectProvider repository={repository}>
          <Probe />
        </ProjectProvider>
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(screen.getByTestId('active')).toHaveTextContent('proj-south');

    await user.click(screen.getByRole('button', { name: 'clear project' }));
    expect(screen.getByTestId('active')).toHaveTextContent('none');
    second.unmount();

    render(
      <AuthProvider initialPrincipalId="staff-01" disablePersistence>
        <ProjectProvider repository={repository}>
          <Probe />
        </ProjectProvider>
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'));
    expect(screen.getByTestId('active')).toHaveTextContent('none');
  });
});
