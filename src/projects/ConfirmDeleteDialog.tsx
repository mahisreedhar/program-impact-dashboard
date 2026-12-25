import { useId, useState } from 'react';
import type { Project } from '../domain';

interface ConfirmDeleteDialogProps {
  project: Project;
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
}

/**
 * Confirmation modal for deleting a project and all of its data.
 */
export function ConfirmDeleteDialog({ project, onConfirm, onClose }: ConfirmDeleteDialogProps) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);

  const handleConfirm = async (): Promise<void> => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          Delete {project.name}?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          This permanently removes the project with its participants, visits, sessions, and survey
          data from the demo dataset.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            Delete project
          </button>
        </div>
      </div>
    </div>
  );
}
