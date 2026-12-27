import { Check, ChevronDown, LogOut } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';
import { ROLE_BADGE_CLASSES, ROLE_DESCRIPTIONS, ROLE_LABELS, useAuth } from '../auth';

/**
 * Compact topbar dropdown allowing 1-click switching across all 5 demo roles or signing out.
 */
export function RoleSwitcher() {
  const { principal, demoRolePrincipals, selectPrincipal, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  if (!principal) {
    return null;
  }

  const totalItems = demoRolePrincipals.length + 1;

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => itemRefs.current[0]?.focus());
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }

    event.preventDefault();
    const currentIndex = itemRefs.current.findIndex((el) => el === document.activeElement);
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + delta + totalItems) % totalItems;
    itemRefs.current[nextIndex]?.focus();
  };

  const handleSelectRole = (principalId: string, name: string, roleLabel: string) => {
    selectPrincipal(principalId);
    setOpen(false);
    toast.success(`Switched to ${name} (${roleLabel})`);
    navigate('/projects');
  };

  const handleSignOut = () => {
    setOpen(false);
    signOut();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch demo role"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-700 shadow-xs hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
      >
        <span className="font-medium text-stone-900">{principal.name}</span>
        <span
          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_BADGE_CLASSES[principal.role]}`}
        >
          {ROLE_LABELS[principal.role]}
        </span>
        <ChevronDown className="h-4 w-4 text-stone-500" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Demo roles"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 z-30 mt-2 w-80 rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-2.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
            Switch Demo Role
          </div>
          {demoRolePrincipals.map((item, index) => {
            const isActive = item.id === principal.id;
            const roleLabel = ROLE_LABELS[item.role];
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => handleSelectRole(item.id, item.name, roleLabel)}
                className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors focus:bg-emerald-50 focus:outline-none ${
                  isActive ? 'bg-emerald-50/70' : 'hover:bg-stone-50'
                }`}
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-emerald-800">
                  {isActive && <Check className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-stone-900">{item.name}</span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${ROLE_BADGE_CLASSES[item.role]}`}
                    >
                      {roleLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">{ROLE_DESCRIPTIONS[item.role]}</p>
                </div>
              </button>
            );
          })}

          <div className="my-1.5 border-t border-stone-100" />

          <button
            ref={(el) => {
              itemRefs.current[demoRolePrincipals.length] = el;
            }}
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-stone-700 hover:bg-stone-100 focus:bg-stone-100 focus:outline-none"
          >
            <LogOut className="h-4 w-4 text-stone-500" aria-hidden="true" />
            <span>Switch Role / Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
}
