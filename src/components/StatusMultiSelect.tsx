import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { GrowthStatusBadge } from '../participants/GrowthStatusBadge';
import type { GrowthStatus } from '../utils/growthScore';

const STATUS_OPTIONS: readonly GrowthStatus[] = [
  'Severe',
  'Moderate',
  'At Risk',
  'Normal',
  'Pending',
];

interface StatusMultiSelectProps {
  id?: string;
  label?: string;
  selected: readonly GrowthStatus[];
  onChange: (next: GrowthStatus[]) => void;
}

/**
 * Multi-select status filter dropdown with checkboxes and shared status badge styling.
 */
export function StatusMultiSelect({
  id,
  label = 'Status',
  selected,
  onChange,
}: StatusMultiSelectProps) {
  const generatedId = useId();
  const buttonId = id ?? generatedId;
  const labelId = `${buttonId}-label`;
  const popoverId = `${buttonId}-popover`;

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleStatus = (status: GrowthStatus) => {
    if (selected.includes(status)) {
      onChange(selected.filter((item) => item !== status));
    } else {
      onChange([...selected, status]);
    }
  };

  let triggerContent: React.ReactNode;
  if (selected.length === 0) {
    triggerContent = <span className="truncate text-stone-900">All statuses</span>;
  } else if (selected.length === 1) {
    triggerContent = <GrowthStatusBadge status={selected[0]!} />;
  } else {
    triggerContent = (
      <span className="inline-flex items-center gap-1.5 truncate text-stone-900">
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-50 px-1.5 text-xs font-semibold text-emerald-800">
          {selected.length}
        </span>{' '}
        <span className="truncate">statuses</span>
      </span>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        id={labelId}
        htmlFor={buttonId}
        className="mb-1.5 block text-xs font-medium text-stone-700"
      >
        {label}
      </label>

      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-stone-300 bg-white px-3 text-left text-sm text-stone-900 transition-colors hover:border-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
      >
        <span className="flex min-w-0 items-center">{triggerContent}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-labelledby={labelId}
          className="absolute left-0 top-full z-30 mt-1.5 w-56 rounded-lg border border-stone-200 bg-white p-2 shadow-lg"
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-stone-100 px-1.5 pb-1.5">
            <span className="text-xs font-medium text-stone-500">Filter by status</span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 focus:outline-none focus:underline"
              >
                All / Clear
              </button>
            )}
          </div>

          <ul className="space-y-0.5">
            {STATUS_OPTIONS.map((status) => {
              const checked = selected.includes(status);
              return (
                <li key={status}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-stone-50">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStatus(status)}
                      className="h-4 w-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <GrowthStatusBadge status={status} />
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
