import { useId, useState, type FormEvent } from 'react';
import type { Project, ProjectStatus } from '../domain';
import type { CreateProjectInput } from '../repositories';

interface ProjectFormDialogProps {
  /** Existing project when editing; omit to create. */
  project?: Project;
  onSubmit: (input: CreateProjectInput) => Promise<boolean>;
  onClose: () => void;
}

const STATUSES: readonly ProjectStatus[] = ['active', 'planning', 'completed'];
const FIELD = 'mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900';

/**
 * Modal form for creating or editing a project.
 */
export function ProjectFormDialog({ project, onSubmit, onClose }: ProjectFormDialogProps) {
  const titleId = useId();
  const [name, setName] = useState(project?.name ?? '');
  const [code, setCode] = useState(project?.code ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'active');
  const [siteCodes, setSiteCodes] = useState(project?.siteCodes.join(', ') ?? '');
  const [startDate, setStartDate] = useState(project?.startDate ?? '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);
    const ok = await onSubmit({
      name,
      code,
      description,
      status,
      siteCodes: siteCodes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      startDate,
    });
    setSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold text-stone-900">
          {project ? 'Edit project' : 'Create project'}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <label className="block text-sm font-medium text-stone-700">
            Name
            <input
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Code
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className={FIELD}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-stone-700">
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className={FIELD}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-stone-700">
              Start date
              <input
                required
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={FIELD}
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-stone-700">
            Site codes (comma-separated)
            <input
              value={siteCodes}
              onChange={(e) => setSiteCodes(e.target.value)}
              placeholder="SITE-A1, SITE-A2"
              className={FIELD}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              {project ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
