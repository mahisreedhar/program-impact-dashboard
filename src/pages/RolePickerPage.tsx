import { ShieldCheck, UserCheck } from 'lucide-react';
import {
  DEMO_ROLE_PRINCIPAL_IDS,
  ROLE_BADGE_CLASSES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  useAuth,
} from '../auth';

const DEMO_ID_SET = new Set<string>(DEMO_ROLE_PRINCIPAL_IDS);

/**
 * Demo sign-in / role picker screen shown when no active principal is selected.
 */
export function RolePickerPage() {
  const { principals, demoRolePrincipals, selectPrincipal } = useAuth();
  const additionalPrincipals = principals.filter((p) => !DEMO_ID_SET.has(p.id));

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 px-4 py-10 text-stone-900">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Lakeside Community Program — Synthetic Demo
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-stone-900">
            Demo Sign-In — Select a Role
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Choose a seeded principal to explore role-based navigation, route guards, and repository
            permission boundaries.
          </p>
        </div>

        <section aria-labelledby="primary-roles-heading">
          <h2
            id="primary-roles-heading"
            className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500"
          >
            Primary Demo Roles
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {demoRolePrincipals.map((item) => {
              const roleLabel = ROLE_LABELS[item.role];
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[item.role]}`}
                      >
                        {roleLabel}
                      </span>
                      <span className="text-xs text-stone-400">{item.id}</span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-stone-900">{item.name}</h3>
                    <p className="text-xs text-stone-500">{item.email}</p>
                    <p className="mt-2 text-sm text-stone-600">{ROLE_DESCRIPTIONS[item.role]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectPrincipal(item.id)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Sign in as {item.name}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {additionalPrincipals.length > 0 && (
          <section aria-labelledby="additional-staff-heading">
            <h2
              id="additional-staff-heading"
              className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone-500"
            >
              Additional Seeded Staff Accounts
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {additionalPrincipals.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">{item.name}</p>
                    <p className="truncate text-xs text-stone-500">{ROLE_LABELS[item.role]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectPrincipal(item.id)}
                    aria-label={`Sign in as ${item.name}`}
                    className="shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
                  >
                    Sign in
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
