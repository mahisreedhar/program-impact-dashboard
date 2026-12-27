import { createContext } from 'react';
import type { Principal, RoleName } from '../domain';

export const ROLE_LABELS: Record<RoleName, string> = {
  superuser: 'Superuser',
  global_admin: 'Global Admin',
  project_manager: 'Project Manager',
  data_editor: 'Data Editor',
  viewer: 'Viewer',
};

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  superuser: 'Full system access across all projects, users, and seed controls.',
  global_admin: 'Manages users, global question bank, and views all projects.',
  project_manager: 'Full configuration, staff, survey, and data access on assigned project.',
  data_editor: 'Views and edits participant data and views analytics on assigned project.',
  viewer: 'Read-only access to participant data and analytics on assigned project.',
};

export const ROLE_BADGE_CLASSES: Record<RoleName, string> = {
  superuser: 'bg-stone-900 text-stone-50 border-stone-900',
  global_admin: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  project_manager: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  data_editor: 'bg-amber-100 text-amber-800 border-amber-200',
  viewer: 'bg-stone-100 text-stone-700 border-stone-200',
};

export const DEMO_ROLE_PRINCIPAL_IDS = [
  'staff-01',
  'staff-02',
  'staff-03',
  'staff-06',
  'staff-07',
] as const;

export interface AuthContextValue {
  principal: Principal | null;
  principals: readonly Principal[];
  demoRolePrincipals: readonly Principal[];
  selectPrincipal: (principalId: string) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
