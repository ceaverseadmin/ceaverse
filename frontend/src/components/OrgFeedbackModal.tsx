import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Modal } from './Modal'
import { fetchSubOrganizations, submitOrgFeedback } from '../lib/services'
import type { SubOrganization } from '../lib/types'

export function OrgFeedbackModal({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useState<SubOrganization | null>(null)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const { data } = useQuery({
    queryKey: ['sub-organizations'],
    queryFn: fetchSubOrganizations,
    staleTime: 300_000,
  })
  const orgs = (data?.results ?? []).filter((org) => org.can_receive_feedback)

  const mutation = useMutation({
    mutationFn: submitOrgFeedback,
    onSuccess: () => setSent(true),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected) return
    mutation.mutate({
      org: selected.id,
      message: message.trim(),
      name: name.trim() || undefined,
    })
  }

  const resetToPicker = () => {
    setSelected(null)
    setMessage('')
    setName('')
    mutation.reset()
  }

  return (
    <Modal
      title={sent ? 'Message sent' : selected ? `Feedback for ${selected.name}` : 'Send feedback'}
      onClose={onClose}
      size="md"
    >
      {sent ? (
        <div className="py-4 text-center">
          <p className="font-medium text-emerald-700">Message sent!</p>
          <p className="mt-1 text-sm text-slate-500">
            Your feedback was delivered to {selected?.name}.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Done
          </button>
        </div>
      ) : !selected ? (
        orgs.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            Feedback is not available right now. Please try again later.
          </p>
        ) : (
          <div>
            <p className="text-sm text-slate-500">
              Choose an organization to send anonymous feedback to.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {orgs.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => {
                    setSelected(org)
                    mutation.reset()
                  }}
                  className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center transition hover:border-brand-300 hover:shadow-card"
                >
                  <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                    {org.logo ? (
                      <img
                        src={org.logo}
                        alt={org.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-bold text-slate-300">
                        {org.name.charAt(0)}
                      </span>
                    )}
                  </span>
                  <span className="mt-2 line-clamp-2 text-xs font-medium text-slate-700">
                    {org.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )
      ) : (
        <form onSubmit={handleSubmit}>
          <button
            type="button"
            onClick={resetToPicker}
            className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Choose a different organization
          </button>
          <p className="text-sm text-slate-500">
            Your message is sent anonymously — no contact details are shared.
          </p>
          <label
            htmlFor="org-feedback-name"
            className="mt-4 mb-1 block text-sm font-medium text-slate-700"
          >
            Name <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="org-feedback-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Anonymous if left blank"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <label
            htmlFor="org-feedback-message"
            className="mt-4 mb-1 block text-sm font-medium text-slate-700"
          >
            Message
          </label>
          <textarea
            id="org-feedback-message"
            required
            rows={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your thoughts, suggestions, or concerns..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          {mutation.isError && (
            <p className="mt-2 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
              Could not send your feedback. Please try again later.
            </p>
          )}
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !message.trim()}
              className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'Sending...' : 'Send feedback'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
