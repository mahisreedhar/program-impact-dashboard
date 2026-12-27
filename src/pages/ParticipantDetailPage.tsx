import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { GrowthStatusBadge } from '../participants/GrowthStatusBadge';
import { PhaseComparisonPanel } from '../participants/PhaseComparisonPanel';
import { SurveyResponsesPanel } from '../participants/SurveyResponsesPanel';
import { useParticipantDetail } from '../participants/useParticipantDetail';

/**
 * Alias-only participant detail page displaying profile header, Baseline vs. Endline
 * measurements and z-scores, and permission-gated inline survey response editing.
 */
export function ParticipantDetailPage() {
  const { participantId } = useParams<{ participantId: string }>();
  const {
    loading,
    errorKind,
    errorMessage,
    project,
    participant,
    visits,
    baseline,
    endline,
    overallStatus,
    questions,
    answers,
    saveSurveyAnswer,
  } = useParticipantDetail(participantId);

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600"
      >
        Loading participant details…
      </div>
    );
  }

  if (errorKind === 'forbidden') {
    return (
      <section
        aria-labelledby="participant-forbidden-heading"
        className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-8 text-center"
      >
        <div className="mx-auto inline-flex rounded-full bg-rose-50 p-3 text-rose-600">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1
          id="participant-forbidden-heading"
          className="mt-3 text-xl font-semibold text-stone-900"
        >
          Access Denied
        </h1>
        <p className="mt-1 text-sm text-stone-600">{errorMessage}</p>
        <Link
          to="/participants"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Participants
        </Link>
      </section>
    );
  }

  if (errorKind === 'not_found') {
    return (
      <section
        aria-labelledby="participant-not-found-heading"
        className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-8 text-center"
      >
        <h1 id="participant-not-found-heading" className="text-xl font-semibold text-stone-900">
          Participant Not Found
        </h1>
        <p className="mt-1 text-sm text-stone-600">{errorMessage}</p>
        <Link
          to="/participants"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Participants
        </Link>
      </section>
    );
  }

  if (
    errorKind === 'error' ||
    !participant ||
    !project ||
    !baseline ||
    !endline ||
    !overallStatus
  ) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        {errorMessage ?? 'Unable to load participant details.'}
      </div>
    );
  }

  return (
    <section aria-labelledby="participant-detail-heading" className="space-y-6">
      <div>
        <Link
          to="/participants"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Participants
        </Link>
      </div>

      <header className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 id="participant-detail-heading" className="text-2xl font-semibold text-stone-900">
              {participant.alias}
            </h1>
            <GrowthStatusBadge status={overallStatus} />
          </div>
          <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
            Alias-Only Record
          </span>
        </div>

        <dl className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <dt className="text-xs text-stone-500">Caregiver</dt>
            <dd className="mt-0.5 font-medium text-stone-900">{participant.caregiverAlias}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Project</dt>
            <dd className="mt-0.5 font-medium text-stone-900">{project.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Site Code</dt>
            <dd className="mt-0.5 font-mono text-stone-900">{participant.siteCode}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Sex</dt>
            <dd className="mt-0.5 capitalize text-stone-900">{participant.sex}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Age</dt>
            <dd className="mt-0.5 text-stone-900">{participant.ageMonths} months</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Birth Cohort</dt>
            <dd className="mt-0.5 font-mono text-stone-900">{participant.birthCohort}</dd>
          </div>
        </dl>
      </header>

      <PhaseComparisonPanel baseline={baseline} endline={endline} />

      <SurveyResponsesPanel
        projectId={project.id}
        visits={visits}
        questions={questions}
        answers={answers}
        onSaveAnswer={saveSurveyAnswer}
      />
    </section>
  );
}
