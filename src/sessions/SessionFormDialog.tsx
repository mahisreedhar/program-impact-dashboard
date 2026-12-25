import { useId, useMemo, useState, type FormEvent } from 'react';
import { CustomSelect } from '../components/CustomSelect';
import type { GroupSession, Participant } from '../domain';
import type { CreateGroupSessionInput, UpdateGroupSessionInput } from '../repositories';
import { SUGGESTED_SESSION_TOPICS } from './useGroupSessions';

interface SessionFormDialogProps {
  session?: GroupSession;
  siteCodes: readonly string[];
  participants: readonly Participant[];
  onSubmit: (input: CreateGroupSessionInput & UpdateGroupSessionInput) => Promise<boolean>;
  onClose: () => void;
}

function parseTopics(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
}

/**
 * Modal form dialog for creating or editing a group session with alias-only attendee selection.
 */
export function SessionFormDialog({
  session,
  siteCodes,
  participants,
  onSubmit,
  onClose,
}: SessionFormDialogProps) {
  const titleId = useId();
  const sessionTitleId = useId();
  const dateId = useId();
  const topicsId = useId();
  const searchId = useId();
  const notesId = useId();

  const [title, setTitle] = useState(session?.title ?? '');
  const [date, setDate] = useState(session?.date ?? '2026-04-01');
  const [siteCode, setSiteCode] = useState(session?.siteCode ?? siteCodes[0] ?? '');
  const [topicsText, setTopicsText] = useState(session?.topics.join(', ') ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(session?.attendeeParticipantIds ?? []);
  const [attendeeSearch, setAttendeeSearch] = useState('');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const siteOptions = useMemo(
    () => siteCodes.map((code) => ({ value: code, label: code })),
    [siteCodes],
  );

  const currentTopics = useMemo(() => parseTopics(topicsText), [topicsText]);

  const filteredParticipants = useMemo(() => {
    const q = attendeeSearch.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) => p.alias.toLowerCase().includes(q) || p.siteCode.toLowerCase().includes(q),
    );
  }, [participants, attendeeSearch]);

  const toggleTopic = (topic: string) => {
    const exists = currentTopics.includes(topic);
    const next = exists ? currentTopics.filter((t) => t !== topic) : [...currentTopics, topic];
    setTopicsText(next.join(', '));
  };

  const toggleAttendee = (participantId: string) => {
    setSelectedIds((prev) =>
      prev.includes(participantId)
        ? prev.filter((id) => id !== participantId)
        : [...prev, participantId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Session title is required.');
      return;
    }
    if (!date.trim() || !siteCode.trim()) {
      setError('Session date and site code are required.');
      return;
    }
    if (currentTopics.length === 0) {
      setError('Add at least one session topic.');
      return;
    }

    setError(null);
    setBusy(true);
    const ok = await onSubmit({
      title: trimmedTitle,
      date: date.trim(),
      siteCode: siteCode.trim(),
      topics: currentTopics,
      attendeeParticipantIds: selectedIds,
      notes: notes.trim() || undefined,
    });
    setBusy(false);
    if (ok) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-stone-900/40 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(e) => void handleSubmit(e)}
        onKeyDown={(e) => e.key === 'Escape' && !busy && onClose()}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-semibold text-stone-900">
          {session ? 'Edit Group Session' : 'New Group Session'}
        </h2>

        <div>
          <label
            htmlFor={sessionTitleId}
            className="mb-1.5 block text-xs font-medium text-stone-700"
          >
            Session title
          </label>
          <input
            id={sessionTitleId}
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Caregiver Peer Workshop"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={dateId} className="mb-1.5 block text-xs font-medium text-stone-700">
              Session date
            </label>
            <input
              id={dateId}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-stone-300 px-3 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <CustomSelect
            label="Site code"
            value={siteCode}
            options={siteOptions}
            onChange={setSiteCode}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor={topicsId} className="block text-xs font-medium text-stone-700">
            Topics (comma separated)
          </label>
          <input
            id={topicsId}
            type="text"
            value={topicsText}
            onChange={(e) => setTopicsText(e.target.value)}
            placeholder="Balanced Meals, Hydration Habits"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_SESSION_TOPICS.map((topic) => {
              const active = currentTopics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleTopic(topic)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                    active
                      ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-800'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor={searchId} className="text-xs font-medium text-stone-700">
              Attendees ({selectedIds.length} selected, alias-only)
            </label>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Clear attendees
              </button>
            )}
          </div>
          <input
            id={searchId}
            type="search"
            value={attendeeSearch}
            onChange={(e) => setAttendeeSearch(e.target.value)}
            placeholder="Filter participants by alias or site…"
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
          <fieldset
            aria-label="Attendee checklist"
            className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-stone-200 bg-stone-50 p-2"
          >
            {filteredParticipants.length === 0 ? (
              <p className="p-2 text-xs text-stone-500">No participants match your search.</p>
            ) : (
              filteredParticipants.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-sm text-stone-800 hover:bg-white"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleAttendee(p.id)}
                      className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>{p.alias}</span>
                  </span>
                  <span className="text-xs text-stone-500">{p.siteCode}</span>
                </label>
              ))
            )}
          </fieldset>
        </div>

        <div>
          <label htmlFor={notesId} className="mb-1.5 block text-xs font-medium text-stone-700">
            Notes (optional)
          </label>
          <textarea
            id={notesId}
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Synthetic group session observation notes"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {session ? 'Save changes' : 'Create session'}
          </button>
        </div>
      </form>
    </div>
  );
}
