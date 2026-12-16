import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { VoiceSubmissionsSkeleton } from '../components/AdminSkeletons'
import { EmptyState, ErrorState } from '../components/Feedback'
import { categoryLabel, formatDate } from '../lib/format'
import {
  deleteVoiceSubmission,
  fetchVoiceSubmissions,
  updateVoiceSubmission,
} from '../lib/adminServices'
import { filterPillClass } from '../lib/ui'
import { useToast } from '../lib/toast'

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'published', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
]

export default function VoiceAdminPage() {
  const [statusFilter, setStatusFilter] = useState('')
  const queryClient = useQueryClient()
  const toast = useToast()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-voice', statusFilter],
    queryFn: () => fetchVoiceSubmissions(statusFilter ? { status: statusFilter } : {}),
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-voice'] })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateVoiceSubmission(id, { status }),
    onSuccess: (_result, variables) => {
      invalidate()
      toast.success(`Marked as ${variables.status}.`)
    },
    onError: () => toast.error('Could not update the submission.'),
  })

  const removeMutation = useMutation({
    mutationFn: deleteVoiceSubmission,
    onSuccess: () => {
      invalidate()
      toast.success('Message deleted.')
    },
    onError: () => toast.error('Could not delete the message.'),
  })

  if (isLoading) return <VoiceSubmissionsSkeleton />
  if (isError || !data)
    return <ErrorState message="Could not load voice submissions." />

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">Student Voice</h1>
      <p className="mt-1 text-slate-500">Moderate the message queue.</p>

      <div className="mt-4 flex flex-wrap gap-2">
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
      </div>

      <div className="mt-6 space-y-3">
        {data.results.length === 0 && (
          <EmptyState
            title="No submissions"
            description={
              statusFilter
                ? `No ${statusFilter} messages right now.`
                : 'No submissions yet.'
            }
          />
        )}
        {data.results.map((submission) => (
          <div
            key={submission.id}
            className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-card ${
              submission.status === 'rejected' ? 'opacity-60' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {categoryLabel(submission.category)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    submission.status === 'published'
                      ? 'bg-emerald-100 text-emerald-700'
                      : submission.status === 'rejected'
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {submission.status}
                </span>
                <span className="text-xs text-slate-500">
                  {formatDate(submission.created_at)}
                </span>
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  onClick={() =>
                    statusMutation.mutate({
                      id: submission.id,
                      status: 'published',
                    })
                  }
                  disabled={submission.status === 'published'}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-40"
                >
                  Publish
                </button>
                <button
                  onClick={() =>
                    statusMutation.mutate({
                      id: submission.id,
                      status: 'rejected',
                    })
                  }
                  disabled={submission.status === 'rejected'}
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-40"
                >
                  Reject
                </button>
                <button
                  onClick={() => {
                    if (window.confirm('Delete this message?'))
                      removeMutation.mutate(submission.id)
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Delete
                </button>
              </div>
            </div>
            <p className="mt-3 text-slate-800">{submission.content}</p>
            <p className="mt-2 text-sm font-medium text-slate-500">
              — {submission.display_name}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
