import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { CustomSelect, type CustomSelectOption } from '../components/CustomSelect';
import { GrowthStatusBadge } from './GrowthStatusBadge';
import type {
  PaginationResult,
  ParticipantPhaseStatus,
  ParticipantSortKey,
  ParticipantSummaryRow,
  SortDirection,
} from './participantUtils';

interface ParticipantsTableProps {
  sortKey: ParticipantSortKey;
  sortDirection: SortDirection;
  pagination: PaginationResult<ParticipantSummaryRow>;
  onSort: (key: ParticipantSortKey) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSelectParticipant: (participantId: string) => void;
}

const PHASE_LABELS: Readonly<Record<ParticipantPhaseStatus, string>> = {
  both: 'Baseline & Endline',
  baseline: 'Baseline only',
  endline: 'Endline only',
  pending: 'Pending',
};

const PAGE_SIZE_OPTIONS: readonly CustomSelectOption[] = [
  { value: '15', label: '15' },
  { value: '25', label: '25' },
  { value: '50', label: '50' },
];

function SortHeader({
  label,
  columnKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  columnKey: ParticipantSortKey;
  activeKey: ParticipantSortKey;
  direction: SortDirection;
  onSort: (key: ParticipantSortKey) => void;
}) {
  const isActive = activeKey === columnKey;
  const ariaSort = isActive ? (direction === 'asc' ? 'ascending' : 'descending') : 'none';
  const Icon = !isActive ? ArrowUpDown : direction === 'asc' ? ArrowUp : ArrowDown;

  return (
    <th scope="col" aria-sort={ariaSort} className="py-2.5 pr-4 font-medium">
      <button
        type="button"
        onClick={() => onSort(columnKey)}
        className="inline-flex items-center gap-1 text-left font-medium uppercase tracking-wide text-stone-600 hover:text-stone-900"
      >
        <span>{label}</span>
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
    </th>
  );
}

/**
 * Sortable, paginated table of alias-only participants linking to individual detail views.
 */
export function ParticipantsTable({
  sortKey,
  sortDirection,
  pagination,
  onSort,
  onPageChange,
  onPageSizeChange,
  onSelectParticipant,
}: ParticipantsTableProps) {
  const pageSizeId = useId();
  const { items, page, pageSize, totalItems, totalPages, startIndex, endIndex } = pagination;

  return (
    <div className="rounded-xl border border-stone-200 bg-white shadow-sm">
      <div className="overflow-x-auto px-4 pt-3">
        <table aria-label="Participants directory" className="w-full text-left text-sm">
          <caption className="sr-only">
            Alias-only list of enrolled participants, visit phases, and derived growth statuses
          </caption>
          <thead className="border-b border-stone-200 text-xs text-stone-500">
            <tr>
              <SortHeader
                label="Participant"
                columnKey="alias"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
              <th scope="col" className="py-2.5 pr-4 font-medium uppercase tracking-wide">
                Caregiver
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium uppercase tracking-wide">
                Project
              </th>
              <SortHeader
                label="Site"
                columnKey="siteCode"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
              <th scope="col" className="py-2.5 pr-4 font-medium uppercase tracking-wide">
                Sex
              </th>
              <SortHeader
                label="Age (mo)"
                columnKey="ageMonths"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
              <th scope="col" className="py-2.5 pr-4 font-medium uppercase tracking-wide">
                Phase
              </th>
              <SortHeader
                label="Latest Visit"
                columnKey="latestVisitDate"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
              <SortHeader
                label="Status"
                columnKey="status"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {items.map((row) => {
              const detailPath = `/participants/${row.participant.id}`;
              return (
                <tr
                  key={row.participant.id}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest('a, button')) {
                      return;
                    }
                    onSelectParticipant(row.participant.id);
                  }}
                  className="cursor-pointer transition-colors hover:bg-stone-50"
                >
                  <td className="py-3 pr-4 font-medium text-emerald-800">
                    <Link
                      to={detailPath}
                      className="hover:underline focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
                    >
                      {row.participant.alias}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-stone-700">{row.participant.caregiverAlias}</td>
                  <td className="py-3 pr-4 text-stone-700">{row.projectName}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-stone-700">
                    {row.participant.siteCode}
                  </td>
                  <td className="py-3 pr-4 capitalize text-stone-700">{row.participant.sex}</td>
                  <td className="py-3 pr-4 text-stone-700">{row.participant.ageMonths}</td>
                  <td className="py-3 pr-4 text-stone-700">{PHASE_LABELS[row.phaseStatus]}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-stone-700">
                    {row.latestVisitDate ?? 'Pending'}
                  </td>
                  <td className="py-3">
                    <GrowthStatusBadge status={row.scores.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-4 py-3 text-sm text-stone-600">
        <div className="flex items-center gap-3">
          <span>
            Showing {startIndex}–{endIndex} of {totalItems}
          </span>
          <CustomSelect
            id={pageSizeId}
            label="Rows per page"
            labelLayout="inline"
            labelClassName="whitespace-nowrap text-xs text-stone-600"
            value={String(pageSize)}
            options={PAGE_SIZE_OPTIONS}
            onChange={(value) => onPageSizeChange(Number(value))}
            buttonClassName="flex h-8 w-20 items-center justify-between gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 text-left text-xs text-stone-900 transition-colors hover:border-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            menuPlacement="top"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
