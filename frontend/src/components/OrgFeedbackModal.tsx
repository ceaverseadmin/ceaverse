import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Modal } from './Modal'
import { submitOrgFeedback } from '../lib/services'
import type { SubOrganization } from '../lib/types'

export function OrgFeedbackModal({
  org,
  onClose,
}: {
  org: SubOrganization
  onClose: () => void
}) {
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const mutation = useMutation({
    mutationFn: submitOrgFeedback,
    onSuccess: () => setSent(true),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({ org: org.id, message: message.trim() })
  }

  return (
    <Modal title={`Feedback for ${org.name}`} onClose={onClose} size="md">
      {sent ? (
        <div className="py-4 text-center">
          <p className="font-medium text-emerald-700">Message sent!</p>
          <p className="mt-1 text-sm text-slate-500">
            Your anonymous feedback was delivered to {org.name}.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <p className="text-sm text-slate-500">
            Your message is sent anonymously — the organization won't see your
            name or contact details.
          </p>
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
