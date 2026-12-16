import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AdminTablePageSkeleton } from '../components/AdminSkeletons'
import { EmptyState, ErrorState } from '../components/Feedback'
import { categoryLabel, formatDate, titleCase } from '../lib/format'
import {
  deleteLostFoundItem,
  fetchLostFoundAdmin,
  updateLostFoundItem,
} from '../lib/adminServices'
import type { AdminLostFoundItem } from '../lib/adminServices'
import { filterPillClass, inputClass, tableContainerClass } from '../lib/ui'
import { useToast } from '../lib/toast'

const statuses = ['open', 'matched', 'resolved', 'closed']

const statusFilters = [
  { value: '', label: 'All' },
  ...statuses.map((s) => ({ value: s, label: titleCase(s) })),
]

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function TurnoverControl({
  item,
  pending,
  onMark,
}: {
  item: AdminLostFoundItem
  pending: boolean
  onMark: (id: string, turnedOverAt: string) => void
}) {
  const [date, setDate] = useState(() => toLocalInputValue(new Date()))

  if (item.turned_over_at) {
    return (
      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
        Turned Over · {formatDate(item.turned_over_at)}
      </span>
    )
  }
  if (!item.turnover_requested_at) {
    return <span className="text-xs text-slate-300">—</span>
  }
  return (
    <div className="flex flex-col items-end gap-1.5">
      <span className="text-xs text-amber-600">
        Requested {formatDate(item.turnover_requested_at)}
      </span>
      <div className="flex items-center gap-1.5">
        <input
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs outline-none"
        />
        <button
          onClick={() => onMark(item.id, new Date(date).toISOString())}
          disabled={pending || !date}
          className="rounded-md bg-sky-600 px-2 py-1 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
        >
          {pending ? '…' : 'Mark Turned Over'}
        </button>
      </div>
    </div>
  )
}

export default function LostFoundAdminPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-lost-found', statusFilter, typeFilter],
    queryFn: () =>
      fetchLostFoundAdmin({
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(typeFilter ? { item_type: typeFilter } : {}),
      }),
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['admin-lost-found'] })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateLostFoundItem(id, { status }),
    onSuccess: invalidate,
  })

  const turnoverMutation = useMutation({
    mutationFn: ({ id, turnedOverAt }: { id: string; turnedOverAt: string }) =>
      updateLostFoundItem(id, { turned_over_at: turnedOverAt }),
    onSuccess: () => {
      invalidate()
      toast.success('Marked as turned over.')
    },
    onError: () => toast.error('Could not mark as turned over.'),
  })

  const removeMutation = useMutation({
    mutationFn: deleteLostFoundItem,
    onSuccess: () => {
      invalidate()
      toast.success('Report deleted.')
    },
    onError: () => toast.error('Could not delete the report.'),
  })

  if (isLoading) return <AdminTablePageSkeleton columns={6} rows={6} />
  if (isError || !data)
    return <ErrorState message="Could not load lost & found reports." />

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">Lost &amp; Found</h1>
      <p className="mt-1 text-slate-500">Review and manage student reports.</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {statusFilters.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setStatusFilter(option.value)}
            className={filterPillClass(statusFilter === option.value)}
          >
            {option.label}
          </button>
        ))}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={`${inputClass} w-auto`}
          aria-label="Filter by type"
        >
          <option value="">All types</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </div>

      <div className={`mt-6 ${tableContainerClass}`}>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Title
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Type</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Date</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Status
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Turnover
              </th>
              <th className="px-4 py-3 text-right font-semibold text-slate-600">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.results.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-400">
                    {categoryLabel(item.category)}
                  </p>
                  {(item.founder_name ||
                    item.founder_contact ||
                    item.founder_course ||
                    item.founder_year_level ||
                    item.founder_location) && (
                    <p className="mt-1 text-xs text-emerald-700">
                      Founder:{' '}
                      {[
                        item.founder_name,
                        item.founder_contact,
                        [item.founder_course, item.founder_year_level]
                          .filter(Boolean)
                          .join(' '),
                        item.founder_location,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.item_type === 'lost'
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {titleCase(item.item_type)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{formatDate(item.date)}</td>
                <td className="px-4 py-3">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      statusMutation.mutate({ id: item.id, status: e.target.value })
                    }
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs outline-none"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {titleCase(s)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <TurnoverControl
                    item={item}
                    pending={turnoverMutation.isPending}
                    onMark={(id, turnedOverAt) =>
                      turnoverMutation.mutate({ id, turnedOverAt })
                    }
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => {
                      if (window.confirm('Delete this report?'))
                        removeMutation.mutate(item.id)
                    }}
                    className="rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.results.length === 0 && (
          <EmptyState
            title="No reports"
            description={
              statusFilter || typeFilter
                ? 'No reports match the current filters.'
                : 'No reports yet.'
            }
          />
        )}
      </div>
    </div>
  )
}
