import { ChevronDown } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export const SELECT_CONTROL_CLASSES =
  'h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

interface SelectFieldProps extends Omit<ComponentPropsWithoutRef<'select'>, 'className'> {
  id: string;
  label: string;
  containerClassName?: string;
  children: ReactNode;
}

/**
 * Labeled native select with consistent design-system styling and a subtle chevron.
 */
export function SelectField({
  id,
  label,
  containerClassName,
  children,
  ...selectProps
}: SelectFieldProps) {
  return (
    <div className={containerClassName}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <select id={id} className={SELECT_CONTROL_CLASSES} {...selectProps}>
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
