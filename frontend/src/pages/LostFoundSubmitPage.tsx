import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { ErrorState, PageHeader } from '../components/Feedback'
import { submitLostFound } from '../lib/services'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../lib/toast'
import { toUploadableImages } from '../lib/images'
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass as baseInputClass,
  modalBackdropClass,
} from '../lib/ui'

const MAX_IMAGES = 5

const categories = [
  { value: 'id_card', label: 'ID Card' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'gadget', label: 'Gadget' },
  { value: 'book', label: 'Book' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'other', label: 'Other' },
]

const initialForm = {
  item_type: 'lost',
  category: 'id_card',
  title: '',
  description: '',
  location: '',
  date: '',
  contact_name: '',
  contact_email: '',
}

const inputClass = `${baseInputClass} mt-1`

export default function LostFoundSubmitPage() {
  useDocumentTitle('Report an item')
  const [form, setForm] = useState(initialForm)
  const [images, setImages] = useState<File[]>([])
  const [submitted, setSubmitted] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: submitLostFound,
    onSuccess: () => {
      setSubmitted(true)
      queryClient.invalidateQueries({ queryKey: ['lost-found'] })
      toast.success('Report submitted — it is now visible in Lost & Found.')
    },
    onError: () => {
      toast.error('Could not submit your report. Please try again.')
    },
  })

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const resetForm = () => {
    setForm(initialForm)
    setImages([])
    setSubmitted(false)
  }

  const handleImagesChange = async (files: FileList | null) => {
    if (!files) return
    const converted = await toUploadableImages(Array.from(files))
    setImages((prev) => {
      const next = [...prev]
      for (const file of converted) {
        if (next.length >= MAX_IMAGES) break
        if (!next.some((f) => f.name === file.name && f.size === file.size)) {
          next.push(file)
        }
      }
      return next
    })
  }

  const removeImage = (index: number) =>
    setImages((prev) => prev.filter((_, i) => i !== index))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const payload = new FormData()
    Object.entries(form).forEach(([key, value]) => payload.append(key, value))
    images.forEach((file) => payload.append('images', file))
    mutation.mutate(payload)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link
        to="/lost-found"
        className="text-sm font-medium text-brand-600 transition hover:text-brand-700"
      >
        ← Back to Lost &amp; Found
      </Link>
      <PageHeader
        title="Report an item"
        subtitle="Tell us what happened so we can help others find or return your item."
      />

      {mutation.isError && (
        <div className="mt-4">
          <ErrorState message="Could not submit your report. Please try again." />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Item details
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Report type
            </label>
            <select
              value={form.item_type}
              onChange={(e) => update('item_type', e.target.value)}
              className={inputClass}
            >
              <option value="lost">I lost an item</option>
              <option value="found">I found an item</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              className={inputClass}
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Title</label>
          <input
            required
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="e.g. Black wallet near the canteen"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            rows={3}
            placeholder="Any distinguishing details that could help identify it."
            className={inputClass}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">Location</label>
            <input
              value={form.location}
              onChange={(e) => update('location', e.target.value)}
              placeholder="Where?"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => update('date', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Photos (optional, up to {MAX_IMAGES})
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              handleImagesChange(e.target.files)
              e.target.value = ''
            }}
            className={inputClass}
          />
          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {images.map((file, index) => (
                <div key={`${file.name}-${index}`} className="relative">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="h-20 w-full rounded-lg border border-slate-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label={`Remove ${file.name}`}
                    className="absolute -top-1.5 -right-1.5 rounded-full bg-slate-900 p-0.5 text-white shadow-sm transition hover:bg-brand-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Contact
        </p>
        <p className="-mt-3 text-xs text-slate-500">
          Shown only inside the item's detail view — never on the public list.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Your name
            </label>
            <input
              value={form.contact_name}
              onChange={(e) => update('contact_name', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Your email
            </label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => update('contact_email', e.target.value)}
              placeholder="So people can reach you"
              className={inputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className={`${buttonPrimaryClass} mt-2 w-full py-3`}
        >
          {mutation.isPending ? 'Submitting…' : 'Submit report'}
        </button>
      </form>

      {submitted && (
        <div className={modalBackdropClass} onClick={resetForm}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-soft sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                onClick={resetForm}
                aria-label="Close"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-emerald-900">Report received!</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your item is now visible in the Lost &amp; Found list.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={() => navigate('/lost-found')}
                className={buttonPrimaryClass}
              >
                View in Lost &amp; Found
              </button>
              <button onClick={resetForm} className={buttonSecondaryClass}>
                Report another
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
