import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export interface CustomSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  id?: string;
  label: string;
  value: string;
  options: readonly CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  labelLayout?: 'stacked' | 'inline';
  labelClassName?: string;
  buttonClassName?: string;
  containerClassName?: string;
  menuPlacement?: 'bottom' | 'top';
  menuAlign?: 'left' | 'right';
}

/**
 * Accessible custom single-select dropdown with keyboard navigation and design-system styling.
 */
export function CustomSelect({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  labelLayout = 'stacked',
  labelClassName,
  buttonClassName,
  containerClassName,
  menuPlacement = 'bottom',
  menuAlign = 'left',
}: CustomSelectProps) {
  const generatedId = useId();
  const buttonId = id ?? generatedId;
  const labelId = `${buttonId}-label`;
  const listboxId = `${buttonId}-listbox`;

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const findNextEnabledIndex = (startIndex: number, step: 1 | -1): number => {
    if (options.length === 0) return -1;
    let idx = startIndex;
    for (let i = 0; i < options.length; i += 1) {
      idx = (idx + step + options.length) % options.length;
      if (!options[idx]?.disabled) {
        return idx;
      }
    }
    return -1;
  };

  const openMenu = () => {
    const selectedIdx = options.findIndex((opt) => opt.value === value && !opt.disabled);
    const initialIdx = selectedIdx >= 0 ? selectedIdx : findNextEnabledIndex(-1, 1);
    setHighlightedIndex(initialIdx);
    setOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    setHighlightedIndex(-1);
    if (restoreFocus) {
      buttonRef.current?.focus();
    }
  };

  const selectOption = (opt: CustomSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    closeMenu(true);
  };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        closeMenu(false);
        break;
      case 'ArrowDown':
        event.preventDefault();
        setHighlightedIndex((prev) => findNextEnabledIndex(prev < 0 ? -1 : prev, 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setHighlightedIndex((prev) => findNextEnabledIndex(prev < 0 ? 0 : prev, -1));
        break;
      case 'Home':
        event.preventDefault();
        setHighlightedIndex(findNextEnabledIndex(-1, 1));
        break;
      case 'End':
        event.preventDefault();
        setHighlightedIndex(findNextEnabledIndex(0, -1));
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const highlighted = options[highlightedIndex];
        if (highlighted && !highlighted.disabled) {
          selectOption(highlighted);
        }
        break;
      }
    }
  };

  const defaultLabelClass =
    labelLayout === 'inline'
      ? 'whitespace-nowrap text-sm text-stone-600'
      : 'mb-1.5 block text-xs font-medium text-stone-700';

  const defaultButtonClass =
    'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-stone-300 bg-white px-3 text-left text-sm text-stone-900 transition-colors hover:border-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600';

  const wrapperClass =
    labelLayout === 'inline'
      ? `flex items-center gap-2 ${containerClassName ?? ''}`
      : (containerClassName ?? '');

  const menuPositionClass = menuPlacement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5';
  const menuAlignClass = menuAlign === 'right' ? 'right-0' : 'left-0';

  return (
    <div ref={containerRef} className={wrapperClass} onKeyDown={handleKeyDown}>
      <label id={labelId} htmlFor={buttonId} className={labelClassName ?? defaultLabelClass}>
        {label}
      </label>

      <div className="relative min-w-0 flex-1">
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          onClick={() => (open ? closeMenu(false) : openMenu())}
          className={buttonClassName ?? defaultButtonClass}
        >
          <span className={`truncate ${selectedOption ? 'text-stone-900' : 'text-stone-400'}`}>
            {selectedOption?.label ?? placeholder}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-stone-400 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className={`absolute ${menuPositionClass} ${menuAlignClass} z-30 max-h-60 min-w-full overflow-auto rounded-lg border border-stone-200 bg-white py-1 shadow-lg`}
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={opt.disabled || undefined}
                  onMouseEnter={() => {
                    if (!opt.disabled) setHighlightedIndex(idx);
                  }}
                  onClick={() => selectOption(opt)}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors ${
                    opt.disabled
                      ? 'cursor-not-allowed text-stone-400'
                      : isHighlighted
                        ? 'bg-stone-100 text-stone-900'
                        : isSelected
                          ? 'bg-emerald-50/60 font-medium text-emerald-800'
                          : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
