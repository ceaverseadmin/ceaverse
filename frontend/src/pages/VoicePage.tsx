import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Megaphone, Plus } from 'lucide-react'
import { EmptyState, ErrorState, PageHeader } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { VoicePageSkeleton } from '../components/PublicSkeletons'
import { categoryLabel, formatDate } from '../lib/format'
import { fetchVoiceWall, submitVoice } from '../lib/services'
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
  filterPillClass,
  inputClass,
  textareaClass,
} from '../lib/ui'

const categories = [
  { value: 'ccf', label: 'CCF (Cea Confession File)' },
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'compliment', label: 'Compliment' },
  { value: 'concern', label: 'Concern' },
  { value: 'shoutout', label: 'Shoutout' },
]

const categoryColors: Record<string, string> = {
  ccf: 'bg-rose-100 text-rose-700',
  suggestion: 'bg-brand-100 text-brand-700',
  compliment: 'bg-emerald-100 text-emerald-700',
  concern: 'bg-amber-100 text-amber-700',
  shoutout: 'bg-violet-100 text-violet-700',
}

export default function VoicePage() {
  const [category, setCategory] = useState('suggestion')
  const [composeOpen, setComposeOpen] = useState(false)
  const [composeCategory, setComposeCategory] = useState('suggestion')
  const [composeName, setComposeName] = useState('')
  const [composeContent, setComposeContent] = useState('')
  const [posted, setPosted] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading, isError } = useQuery({
    queryKey: ['voice', category],
    queryFn: () => fetchVoiceWall(category || undefined),
    staleTime: 60_000,
  })

  const mutation = useMutation({
    mutationFn: submitVoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voice'] })
      setComposeOpen(false)
      setPosted(true)
      setComposeName('')
      setComposeContent('')
      mutation.reset()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({
      category: composeCategory,
      content: composeContent,
      name: composeName,
    })
  }

  const openCompose = () => {
    mutation.reset()
    setComposeOpen(true)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageHeader
        eyebrow="Community"
        title="Student Voice"
        subtitle="Share your thoughts with the council. Messages appear after review."
        actions={
          <button type="button" onClick={openCompose} className={buttonPrimaryClass}>
            <Plus className="h-4 w-4" aria-hidden />
            New
          </button>
        }
      />

      {posted && (
        <p className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <Megaphone className="h-4 w-4 shrink-0" aria-hidden />
          Message received! It will appear on the wall after review.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {[{ value: '', label: 'All' }, ...categories].map((c) => (
          <button
            key={c.value}
            onClick={() => setCategory(c.value)}
            className={filterPillClass(category === c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading && <VoicePageSkeleton />}
      {isError && <ErrorState message="Could not load the wall." />}
      {data && data.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="No published messages yet"
            description="Your message could be the first — share what's on your mind."
          />
        </div>
      )}
      <div className="mt-6 space-y-4">
        {data?.map((message) => (
          <div
            key={message.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition-colors duration-200 hover:border-brand-100"
          >
            <div className="flex items-center justify-between">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  categoryColors[message.category] ?? 'bg-slate-100 text-slate-600'
                }`}
              >
                {categoryLabel(message.category)}
              </span>
              <span className="text-xs text-slate-400">
                {formatDate(message.created_at)}
              </span>
            </div>
            <p className="mt-3 leading-relaxed text-slate-800">{message.content}</p>
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-500">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 ring-1 ring-brand-100">
                {message.display_name.charAt(0).toUpperCase()}
              </span>
              {message.display_name}
            </p>
          </div>
        ))}
      </div>

      {composeOpen && (
        <Modal title="New message" onClose={() => setComposeOpen(false)} size="md">
          <form onSubmit={handleSubmit} className="space-y-4">
            {mutation.isError && (
              <ErrorState
                message={
                  mutation.error instanceof Error
                    ? mutation.error.message
                    : 'Could not submit your message. Please try again.'
                }
              />
            )}
            <div>
              <p className="text-sm font-medium text-slate-700">Category</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c.value}
                    onClick={() => setComposeCategory(c.value)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                      composeCategory === c.value
                        ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label
                htmlFor="voice-content"
                className="block text-sm font-medium text-slate-700"
              >
                Message
              </label>
              <textarea
                id="voice-content"
                required
                value={composeContent}
                onChange={(e) => setComposeContent(e.target.value)}
                rows={4}
                placeholder="Write your message…"
                className={`${textareaClass} mt-1`}
              />
            </div>
            <div>
              <label
                htmlFor="voice-name"
                className="block text-sm font-medium text-slate-700"
              >
                Name <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="voice-name"
                value={composeName}
                onChange={(e) => setComposeName(e.target.value)}
                placeholder="Stays anonymous if blank"
                className={`${inputClass} mt-1`}
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className={buttonSecondaryClass}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!composeContent.trim() || mutation.isPending}
                className={buttonPrimaryClass}
              >
                {mutation.isPending ? 'Submitting…' : 'Share'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
