import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import toast from 'react-hot-toast';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSeedPrincipals } from '../data';
import { ForbiddenError } from '../domain';
import { createTestRepository, renderWithProviders } from '../test/renderWithProviders';
import { ProjectsPage } from './ProjectsPage';

const principals = getSeedPrincipals();
const superuser = principals.find((p) => p.id === 'staff-01')!;

async function cards() {
  const list = await screen.findByRole('list', { name: 'Projects' });
  return within(list).getAllByRole('listitem');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProjectsPage visibility by role', () => {
  it('shows all three projects with every management action to a superuser', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    expect(await cards()).toHaveLength(3);
    expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^edit project/i })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /^delete project/i })).toHaveLength(3);
  });

  it('shows all three projects but no edit or delete to a global admin', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-02' });
    expect(await cards()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /create project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^delete project/i })).not.toBeInTheDocument();
  });

  it('shows only the assigned project, with edit but not create/delete, to a project manager', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-03' });
    const items = await cards();
    expect(items).toHaveLength(1);
    expect(within(items[0]!).getByRole('heading', { name: /north/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^edit project/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^delete project/i })).not.toBeInTheDocument();
  });

  it('shows only the assigned project and no management actions to a data editor', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-06' });
    expect(await cards()).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /^edit project/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^delete project/i })).not.toBeInTheDocument();
  });

  it('shows card details: site label, status, participant count, and progress', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-05' });
    const [card] = await cards();
    const view = within(card!);
    expect(view.getByText(/LCP-SOUTH · SITE-C1, SITE-C2/)).toBeInTheDocument();
    expect(view.getByText('active')).toBeInTheDocument();
    expect(await view.findByText('36')).toBeInTheDocument();
    expect(view.getByRole('progressbar', { name: /baseline completion/i })).toBeInTheDocument();
    expect(view.getByRole('progressbar', { name: /endline completion/i })).toBeInTheDocument();
  });
});

describe('ProjectsPage selection', () => {
  it('marks a project Active after opening it', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    await cards();
    expect(screen.queryByText('Active')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open project lakeside central/i }));

    expect(
      within(screen.getByRole('listitem', { name: /central/i })).getByText('Active'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^open project/i })).toHaveLength(2);
  });
});

describe('ProjectsPage mutations', () => {
  it('creates a project and persists it in the repository', async () => {
    const user = userEvent.setup();
    const { repository } = renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    await cards();

    await user.click(screen.getByRole('button', { name: /create project/i }));
    const dialog = screen.getByRole('dialog', { name: /create project/i });
    await user.type(within(dialog).getByLabelText('Name'), 'Lakeside East Center');
    await user.type(within(dialog).getByLabelText('Code'), 'LCP-EAST');
    await user.type(within(dialog).getByLabelText(/site codes/i), 'SITE-D1, SITE-D2');
    await user.type(within(dialog).getByLabelText(/start date/i), '2026-06-01');
    await user.click(within(dialog).getByRole('button', { name: /create project/i }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(
      await screen.findByRole('listitem', { name: /lakeside east center/i }),
    ).toBeInTheDocument();

    const stored = await repository.listProjects(superuser);
    const created = stored.find((p) => p.code === 'LCP-EAST');
    expect(created?.siteCodes).toEqual(['SITE-D1', 'SITE-D2']);
  });

  it('edits a project and persists the change', async () => {
    const user = userEvent.setup();
    const { repository } = renderWithProviders(<ProjectsPage />, { principalId: 'staff-03' });
    await cards();

    await user.click(screen.getByRole('button', { name: /^edit project/i }));
    const dialog = screen.getByRole('dialog', { name: /edit project/i });
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Renamed North Center');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByRole('listitem', { name: /renamed north center/i }),
    ).toBeInTheDocument();
    const manager = principals.find((p) => p.id === 'staff-03')!;
    expect((await repository.getProject(manager, 'proj-north')).name).toBe('Renamed North Center');
  });

  it('deletes a project after confirmation and shows the empty state when none remain', async () => {
    const user = userEvent.setup();
    const { repository } = renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    expect(await cards()).toHaveLength(3);

    for (const label of [/north/i, /central/i, /south/i]) {
      await user.click(
        screen.getByRole('button', { name: new RegExp(`^delete project.*${label.source}`, 'i') }),
      );
      await user.click(
        within(screen.getByRole('alertdialog')).getByRole('button', { name: /delete project/i }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    }

    expect(await screen.findByText(/no projects to show/i)).toBeInTheDocument();
    expect(await repository.listProjects(superuser)).toEqual([]);
  });

  it('keeps the project when deletion is cancelled', async () => {
    const user = userEvent.setup();
    const { repository } = renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    await cards();
    await user.click(screen.getByRole('button', { name: /^delete project.*south/i }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: /cancel/i }),
    );
    expect(await cards()).toHaveLength(3);
    expect(await repository.listProjects(superuser)).toHaveLength(3);
  });

  it('shows a toast when the repository rejects a mutation with ForbiddenError', async () => {
    const user = userEvent.setup();
    const errorToast = vi.spyOn(toast, 'error').mockReturnValue('t');
    const repository = createTestRepository();
    repository.createProject = () => Promise.reject(new ForbiddenError('nope'));
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-01', repository });
    await cards();

    await user.click(screen.getByRole('button', { name: /create project/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Name'), 'X');
    await user.type(within(dialog).getByLabelText('Code'), 'X');
    await user.type(within(dialog).getByLabelText(/start date/i), '2026-06-01');
    await user.click(within(dialog).getByRole('button', { name: /create project/i }));

    await waitFor(() =>
      expect(errorToast).toHaveBeenCalledWith(expect.stringMatching(/permission denied/i)),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('ProjectsPage states', () => {
  it('shows a loading state first', async () => {
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-01' });
    expect(screen.getByRole('status')).toHaveTextContent(/loading projects/i);
    await cards();
  });

  it('shows an error state when projects fail to load', async () => {
    const repository = createTestRepository();
    repository.listProjects = () => Promise.reject(new Error('storage offline'));
    renderWithProviders(<ProjectsPage />, { principalId: 'staff-01', repository });
    expect(await screen.findByRole('alert')).toHaveTextContent(/storage offline/i);
  });
});
