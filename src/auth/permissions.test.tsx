import { render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from './AuthContext';
import { PermissionGuard } from './PermissionGuard';
import { ProtectedRoute } from './ProtectedRoute';
import { usePermissions } from './usePermissions';

function createWrapper(initialPrincipalId: string | null) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter>
        <AuthProvider initialPrincipalId={initialPrincipalId} disablePersistence>
          {children}
        </AuthProvider>
      </MemoryRouter>
    );
  };
}

describe('usePermissions', () => {
  it('grants superuser bypass across all global and project permissions', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-01'),
    });

    expect(result.current.isSuperuser).toBe(true);
    expect(result.current.hasGlobalPermission('manage_users')).toBe(true);
    expect(result.current.hasGlobalPermission('manage_question_bank')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'configure')).toBe(true);
    expect(result.current.hasProjectPermission('proj-any-unlisted', 'edit_data')).toBe(true);
    expect(result.current.canAccessAnyProject('manage_staff')).toBe(true);
  });

  it('grants global admin global permissions and read-only project access without edit_data', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-02'),
    });

    expect(result.current.isSuperuser).toBe(false);
    expect(result.current.hasGlobalPermission('manage_users')).toBe(true);
    expect(result.current.hasGlobalPermission('manage_question_bank')).toBe(true);
    expect(result.current.hasGlobalPermission('view_all_projects')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'view')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'view_data')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'edit_data')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'configure')).toBe(false);
    expect(result.current.canAccessAnyProject('edit_data')).toBe(false);
  });

  it('scopes project manager permissions strictly to their assigned project', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-03'),
    });

    expect(result.current.hasGlobalPermission('manage_users')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'configure')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'manage_questions')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'edit_data')).toBe(true);
    expect(result.current.hasProjectPermission('proj-central', 'view')).toBe(false);
    expect(result.current.hasProjectPermission('proj-south', 'view_data')).toBe(false);
    expect(result.current.canAccessAnyProject('manage_questions')).toBe(true);
  });

  it('grants data editor view/edit_data/view_analytics on assigned project only', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-06'),
    });

    expect(result.current.hasProjectPermission('proj-north', 'view_data')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'edit_data')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'view_analytics')).toBe(true);
    expect(result.current.hasProjectPermission('proj-north', 'manage_questions')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'configure')).toBe(false);
    expect(result.current.hasProjectPermission('proj-central', 'edit_data')).toBe(false);
    expect(result.current.canAccessAnyProject('manage_questions')).toBe(false);
  });

  it('restricts single-site viewer to read-only access on assigned project', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-07'),
    });

    expect(result.current.hasProjectPermission('proj-central', 'view')).toBe(true);
    expect(result.current.hasProjectPermission('proj-central', 'view_data')).toBe(true);
    expect(result.current.hasProjectPermission('proj-central', 'view_analytics')).toBe(true);
    expect(result.current.hasProjectPermission('proj-central', 'edit_data')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'view')).toBe(false);
  });

  it('allows multi-site viewer analytics on assigned sites without view_data', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper('staff-08'),
    });

    expect(result.current.canAccessAnyProject('view_analytics')).toBe(true);
    expect(result.current.canAccessAnyProject('view_data')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'view_analytics')).toBe(true);
    expect(result.current.hasProjectPermission('proj-south', 'view_analytics')).toBe(true);
    expect(result.current.hasProjectPermission('proj-central', 'view_analytics')).toBe(false);
  });

  it('denies all permissions when signed out', () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: createWrapper(null),
    });

    expect(result.current.principal).toBeNull();
    expect(result.current.isSuperuser).toBe(false);
    expect(result.current.hasGlobalPermission('view_all_projects')).toBe(false);
    expect(result.current.hasProjectPermission('proj-north', 'view')).toBe(false);
    expect(result.current.canAccessAnyProject('view')).toBe(false);
  });
});

describe('PermissionGuard', () => {
  it('renders children when allowed and hides or renders fallback when denied', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider initialPrincipalId="staff-06" disablePersistence>
          <PermissionGuard projectId="proj-north" projectPermission="edit_data">
            <span>Edit Enabled</span>
          </PermissionGuard>
          <PermissionGuard
            projectId="proj-north"
            projectPermission="configure"
            fallback={<span>Config Locked</span>}
          >
            <span>Configure Enabled</span>
          </PermissionGuard>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Edit Enabled')).toBeInTheDocument();
    expect(screen.queryByText('Configure Enabled')).not.toBeInTheDocument();
    expect(screen.getByText('Config Locked')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <AuthProvider initialPrincipalId="staff-07" disablePersistence>
          <PermissionGuard projectId="proj-central" projectPermission="edit_data">
            <span>Viewer Cannot Edit</span>
          </PermissionGuard>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Viewer Cannot Edit')).not.toBeInTheDocument();
  });
});

describe('ProtectedRoute', () => {
  it('renders children when authorized and NotAuthorizedPage when denied', () => {
    render(
      <MemoryRouter>
        <AuthProvider initialPrincipalId="staff-07" disablePersistence>
          <ProtectedRoute anyProjectPermission="view_analytics" resourceName="Analytics">
            <div>Analytics Content</div>
          </ProtectedRoute>
          <ProtectedRoute
            globalPermission="manage_question_bank"
            anyProjectPermission="manage_questions"
            requireAny
            resourceName="Surveys"
          >
            <div>Surveys Content</div>
          </ProtectedRoute>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Analytics Content')).toBeInTheDocument();
    expect(screen.queryByText('Surveys Content')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /no access/i })).toBeInTheDocument();
    expect(screen.getByText(/manage_question_bank or manage_questions/i)).toBeInTheDocument();
  });
});
