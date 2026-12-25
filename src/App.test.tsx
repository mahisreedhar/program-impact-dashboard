import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { clearStoredPrincipalId } from './auth';
import { ErrorBoundary } from './components/ErrorBoundary';

function ThrowingComponent(): never {
  throw new Error('Test render failure');
}

describe('App shell', () => {
  beforeEach(() => {
    clearStoredPrincipalId();
  });

  it('renders sidebar navigation, topbar, Suspense fallback, and lazy-loaded overview heading', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(screen.getByRole('navigation', { name: /primary navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/loading page/i);
    expect(await screen.findByRole('heading', { name: /program overview/i })).toBeInTheDocument();
    expect(screen.getByText(/synthetic data only/i)).toBeInTheDocument();
  });

  it('lazy-loads heavy routes (/analytics and /participants) through Suspense', async () => {
    window.history.pushState({}, '', '/analytics');
    const analyticsView = render(<App />);

    expect(
      await screen.findByRole('heading', { name: /growth & impact analytics/i }),
    ).toBeInTheDocument();
    analyticsView.unmount();

    window.history.pushState({}, '', '/participants');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /^participants$/i })).toBeInTheDocument();
  });

  it('opens a project from /projects and shows its overview', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/projects');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /open project lakeside north/i }));

    expect(await screen.findByRole('list', { name: /key metrics/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /project: lakeside north/i })).toBeInTheDocument();
  });

  it('switches roles in the topbar and updates visible navigation and active badge', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    const nav = screen.getByRole('navigation', { name: /primary navigation/i });
    expect(within(nav).getByRole('link', { name: /surveys/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /switch demo role/i }));
    await user.click(screen.getByRole('menuitemradio', { name: /central viewer/i }));

    expect(screen.getByRole('button', { name: /switch demo role/i })).toHaveTextContent(
      /central viewer/i,
    );
    expect(within(nav).queryByRole('link', { name: /surveys/i })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /group sessions/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /analytics/i })).toBeInTheDocument();
  });

  it('renders SurveysPage on /surveys and gates /sessions for Multi-Site Viewer', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/surveys');
    const first = render(<App />);

    expect(await screen.findByRole('heading', { name: /^surveys$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /question bank/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /switch demo role/i }));
    await user.click(screen.getByRole('menuitem', { name: /switch role \/ sign out/i }));
    await user.click(screen.getByRole('button', { name: /sign in as multi-site viewer/i }));
    first.unmount();

    window.history.pushState({}, '', '/sessions');
    render(<App />);

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
  });

  it('renders NotAuthorizedPage when navigating to a restricted route as Viewer', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /switch demo role/i }));
    await user.click(screen.getByRole('menuitemradio', { name: /central viewer/i }));

    window.history.pushState({}, '', '/surveys');
    render(<App />);

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
    expect(screen.getByText(/manage_question_bank or manage_questions/i)).toBeInTheDocument();
  });

  it('blocks Multi-Site Viewer on /participants and renders NotAuthorizedPage', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/participants');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /switch demo role/i }));
    await user.click(screen.getByRole('menuitem', { name: /switch role \/ sign out/i }));
    await user.click(screen.getByRole('button', { name: /sign in as multi-site viewer/i }));

    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
    expect(screen.getByText(/view_data/i)).toBeInTheDocument();
  });

  it('signs out to the role picker screen and signs back in', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /switch demo role/i }));
    await user.click(screen.getByRole('menuitem', { name: /switch role \/ sign out/i }));

    expect(
      screen.getByRole('heading', { name: /demo sign-in — select a role/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign in as north data editor/i }));

    expect(await screen.findByRole('heading', { name: /program overview/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch demo role/i })).toHaveTextContent(
      /north data editor/i,
    );
  });

  it('renders the Roles & Permissions matrix and seeded demo users on /roles', async () => {
    window.history.pushState({}, '', '/roles');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /roles & permissions/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/seeded demo users/i)).toBeInTheDocument();
    expect(screen.getByText(/multi-site viewer/i)).toBeInTheDocument();
  });

  it('renders the 404 page for unknown routes', () => {
    window.history.pushState({}, '', '/non-existent-route');
    render(<App />);

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to overview/i })).toHaveAttribute('href', '/');
  });

  it('renders ErrorBoundary fallback when a child throws', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ThrowingComponent />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/test render failure/i)).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
