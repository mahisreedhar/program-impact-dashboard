import type { RecentVisit } from './overviewMetrics';

interface RecentVisitsTableProps {
  visits: readonly RecentVisit[];
}

/**
 * Recent baseline/endline visits listing alias-only participants.
 */
export function RecentVisitsTable({ visits }: RecentVisitsTableProps) {
  return (
    <section
      aria-labelledby="recent-visits-heading"
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <h2 id="recent-visits-heading" className="text-base font-medium text-stone-900">
        Recent visits
      </h2>
      {visits.length === 0 ? (
        <p className="mt-4 text-sm text-stone-600">No visits have been recorded yet.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Most recent participant visits</caption>
            <thead className="text-xs uppercase text-stone-500">
              <tr>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Participant
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Phase
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Date
                </th>
                <th scope="col" className="py-2 font-medium">
                  Site
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visits.map((visit) => (
                <tr key={visit.visitId}>
                  <td className="py-2 pr-4 font-medium text-stone-900">{visit.participantAlias}</td>
                  <td className="py-2 pr-4 capitalize text-stone-700">{visit.phase}</td>
                  <td className="py-2 pr-4 text-stone-700">{visit.date}</td>
                  <td className="py-2 text-stone-700">{visit.siteCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
