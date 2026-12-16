import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { GripVertical, X } from 'lucide-react'
import {
  ContentFormSkeleton,
  DownloadableLinksSkeleton,
} from '../components/AdminSkeletons'
import { ErrorState } from '../components/Feedback'
import { Modal } from '../components/Modal'
import {
  createDownloadableLink,
  createSubOrganization,
  deleteDownloadableLink,
  deleteSubOrganization,
  fetchDownloadableLinks,
  fetchSection,
  fetchSubOrganizationsAdmin,
  updateDownloadableLink,
  updateSection,
  updateSubOrganization,
} from '../lib/adminServices'
import { toUploadableImage } from '../lib/images'
import type {
  AboutSection,
  AdminSubOrganization,
  DownloadableLink,
  SimpleSection,
} from '../lib/types'

const inputClass =
  'rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

const primaryButtonClass =
  'rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50'

const secondaryButtonClass =
  'rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'

const tabs = [
  'About',
  'Mission',
  'Vision',
  'Downloadable Links',
  'Partner/Sub-Orgs',
]

export default function ContentPage() {
  const [tab, setTab] = useState('About')

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">Site Content</h1>
      <p className="mt-1 text-slate-500">Edit landing page sections and resources.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              tab === t
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'About' && <SectionForm path="about" />}
        {tab === 'Mission' && <SectionForm path="mission" simple />}
        {tab === 'Vision' && <SectionForm path="vision" simple />}
        {tab === 'Downloadable Links' && <DownloadableLinksManager />}
        {tab === 'Partner/Sub-Orgs' && <SubOrganizationsManager />}
      </div>
    </div>
  )
}

function SectionForm({ path, simple }: { path: string; simple?: boolean }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['section', path],
    queryFn: () =>
      fetchSection<AboutSection | SimpleSection>(path),
  })

  if (isLoading) return <ContentFormSkeleton />
  if (isError || !data)
    return <ErrorState message={`Could not load ${path} section.`} />

  return <SectionFormBody key={path} path={path} simple={simple} data={data} />
}

const aboutFields = ['title', 'content']
const simpleFields = ['content']

function SectionFormBody({
  path,
  simple,
  data,
}: {
  path: string
  simple?: boolean
  data: AboutSection | SimpleSection
}) {
  const queryClient = useQueryClient()
  const fields = simple ? simpleFields : aboutFields

  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      fields.map((f) => [
        f,
        String((data as unknown as Record<string, unknown>)[f] ?? ''),
      ]),
    ),
  )

  const imageField = path === 'about' ? 'image' : null
  const existingImage = imageField
    ? (((data as unknown as Record<string, unknown>)[imageField] as
        string | null | undefined) ?? null)
    : null

  const [image, setImage] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [preview, setPreview] = useState<string | null>(existingImage)

  useEffect(() => {
    if (!image) {
      setPreview(removeImage ? null : existingImage)
      return
    }
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image, removeImage, existingImage])

  const mutation = useMutation({
    mutationFn: (payload: FormData) => updateSection(path, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['section', path] })
      setImage(null)
      setRemoveImage(false)
      setFileInputKey((key) => key + 1)
    },
  })

  const update = (key: string, value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(values).forEach(([key, value]) => fd.append(key, value))
    if (imageField) {
      if (image) fd.append(imageField, image)
      else if (removeImage) fd.append('remove_image', 'true')
    }
    mutation.mutate(fd)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 className="font-semibold capitalize text-slate-900">{path} section</h2>
      {mutation.isSuccess && (
        <p className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Saved.
        </p>
      )}
      {mutation.isError && (
        <p className="mt-2 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          Could not save.
        </p>
      )}
      <div className="mt-4 grid gap-4">
        {fields.map((key) => (
          <div key={key}>
            <label className="block text-sm font-medium capitalize text-slate-700">
              {key.replace(/_/g, ' ')}
            </label>
            <textarea
              rows={key === 'content' ? 4 : 2}
              value={values[key]}
              onChange={(e) => update(key, e.target.value)}
              className={`${inputClass} mt-1 w-full`}
            />
          </div>
        ))}
        {imageField && (
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Image
            </label>
            {preview && (
              <div className="relative mt-2 inline-block">
                <img
                  src={preview}
                  alt="Current section image"
                  className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null)
                    setRemoveImage(true)
                    setFileInputKey((key) => key + 1)
                  }}
                  aria-label="Remove image"
                  title="Remove image"
                  className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white shadow hover:bg-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            )}
            {removeImage && (
              <p className="mt-1 text-xs text-brand-700">
                Image will be removed when you save.
              </p>
            )}
            <input
              key={fileInputKey}
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                setImage(file ? await toUploadableImage(file) : null)
                setRemoveImage(false)
              }}
              className={`${inputClass} mt-2 w-full`}
            />
            {preview && (
              <p className="mt-1 text-xs text-slate-500">
                Choose a new file to replace it, or use the X to remove it.
              </p>
            )}
          </div>
        )}
      </div>
      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={mutation.isPending}
          className={primaryButtonClass}
        >
          Save changes
        </button>
      </div>
    </form>
  )
}

function DownloadableLinksManager() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['downloadable-links'],
    queryFn: fetchDownloadableLinks,
  })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DownloadableLink | null>(null)

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (link: DownloadableLink) => {
    setEditing(link)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditing(null)
  }

  const removeMutation = useMutation({
    mutationFn: deleteDownloadableLink,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['downloadable-links'] }),
  })

  if (isLoading) return <DownloadableLinksSkeleton />
  if (isError || !data)
    return <ErrorState message="Could not load downloadable links." />

  return (
    <div>
      <div className="flex justify-end">
        <button
          onClick={() => (formOpen ? closeForm() : openCreate())}
          className={primaryButtonClass}
        >
          {formOpen ? 'Close' : 'Add link'}
        </button>
      </div>
      {formOpen && (
        <DownloadableLinkForm
          key={editing?.id ?? 'new'}
          link={editing}
          onDone={closeForm}
        />
      )}
      <div className="mt-4 space-y-3">
        {data.results.map((link) => (
          <div
            key={link.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-slate-900">{link.label}</p>
                {!link.is_active && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    Hidden
                  </span>
                )}
              </div>
              {link.description && (
                <p className="text-sm break-words text-slate-600">{link.description}</p>
              )}
              <p className="mt-1 truncate text-xs text-slate-400">
                {link.external_url
                  ? `External: ${link.external_url}`
                  : link.file
                    ? 'PDF attachment'
                    : 'No file or URL'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                onClick={() => openEdit(link)}
                className="rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Delete this link?'))
                    removeMutation.mutate(link.id)
                }}
                className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {data.results.length === 0 && (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
            No downloadable links yet.
          </p>
        )}
      </div>
    </div>
  )
}

function DownloadableLinkForm({
  link,
  onDone,
}: {
  link: DownloadableLink | null
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (payload: FormData) =>
      link ? updateDownloadableLink(link.id, payload) : createDownloadableLink(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['downloadable-links'] })
      onDone()
    },
  })
  const [form, setForm] = useState({
    label: link?.label ?? '',
    description: link?.description ?? '',
    external_url: link?.external_url ?? '',
    order: link?.order?.toString() ?? '0',
    is_active: link?.is_active ?? true,
  })
  const [file, setFile] = useState<File | null>(null)
  const update = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData()
        fd.append('label', form.label)
        fd.append('description', form.description)
        fd.append('external_url', form.external_url)
        fd.append('order', form.order)
        fd.append('is_active', String(form.is_active))
        if (file) fd.append('file', file)
        mutation.mutate(fd)
      }}
      className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h3 className="font-semibold text-slate-900">
        {link ? 'Edit downloadable link' : 'Add downloadable link'}
      </h3>
      {mutation.isError && (
        <p className="mt-2 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          Could not save this link. Provide a PDF file or an external URL.
        </p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Label</label>
          <input
            required
            placeholder="Label"
            value={form.label}
            onChange={(e) => update('label', e.target.value)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Description
          </label>
          <input
            placeholder="Description"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            External URL
          </label>
          <input
            placeholder="https://example.com"
            value={form.external_url}
            onChange={(e) => update('external_url', e.target.value)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Display order
          </label>
          <input
            type="number"
            placeholder="0"
            value={form.order}
            onChange={(e) => update('order', e.target.value)}
            className={`${inputClass} w-full`}
          />
          <p className="mt-1 text-xs text-slate-500">Lower numbers appear first.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-700">
            PDF file{link ? ' (optional)' : ' (or external URL)'}
          </label>
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className={`${inputClass} mt-1 w-full`}
          />
          {link && (
            <p className="mt-1 text-xs text-slate-500">
              {link.file ? (
                <>
                  Leave empty to keep the current PDF.{' '}
                  <a
                    href={link.file}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-600 hover:text-brand-700"
                  >
                    View current PDF
                  </a>
                </>
              ) : (
                'Leave empty to keep using the external URL.'
              )}
            </p>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, is_active: e.target.checked }))
            }
            className="h-4 w-4 accent-brand-600"
          />
          Visible on the site
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={mutation.isPending}
          className={primaryButtonClass}
        >
          {link ? 'Save changes' : 'Add link'}
        </button>
        <button type="button" onClick={onDone} className={secondaryButtonClass}>
          Cancel
        </button>
      </div>
    </form>
  )
}
function SubOrganizationsManager() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['sub-organizations-admin'],
    queryFn: fetchSubOrganizationsAdmin,
  })
  const [editing, setEditing] = useState<AdminSubOrganization | 'new' | null>(
    null,
  )
  const [orderedOrgs, setOrderedOrgs] = useState<AdminSubOrganization[] | null>(
    null,
  )
  const [dragId, setDragId] = useState<number | null>(null)
  const [dragOverId, setDragOverId] = useState<number | null>(null)
  const [orderError, setOrderError] = useState<string | null>(null)

  const orgs = orderedOrgs ?? data?.results ?? []

  const removeMutation = useMutation({
    mutationFn: deleteSubOrganization,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sub-organizations-admin'] })
      queryClient.invalidateQueries({ queryKey: ['sub-organizations'] })
    },
  })

  const saveOrder = async (reordered: AdminSubOrganization[]) => {
    setOrderError(null)
    try {
      await Promise.all(
        reordered.map((org, index) => {
          if (org.order === index) return Promise.resolve()
          const fd = new FormData()
          fd.append('order', String(index))
          return updateSubOrganization(org.id, fd)
        }),
      )
      setOrderedOrgs(null)
      queryClient.invalidateQueries({ queryKey: ['sub-organizations-admin'] })
      queryClient.invalidateQueries({ queryKey: ['sub-organizations'] })
    } catch {
      setOrderedOrgs(null)
      setOrderError('Could not save the new order. Please try again.')
    }
  }

  const handleDrop = (targetId: number) => {
    setDragOverId(null)
    if (dragId === null || dragId === targetId) {
      setDragId(null)
      return
    }
    const from = orgs.findIndex((org) => org.id === dragId)
    const to = orgs.findIndex((org) => org.id === targetId)
    setDragId(null)
    if (from === -1 || to === -1) return
    const next = [...orgs]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setOrderedOrgs(next)
    void saveOrder(next)
  }

  if (isLoading) return <DownloadableLinksSkeleton />
  if (isError || !data)
    return <ErrorState message="Could not load sub-organizations." />

  return (
    <div>
      <p className="mb-4 text-sm text-slate-500">
        Organizations listed on the homepage marquee. The <strong>Email
        </strong> field is where anonymous visitor feedback is sent — leave it
        blank to hide the organization from the feedback picker. Drag the
        handle to reorder.
      </p>
      {orderError && (
        <p className="mb-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          {orderError}
        </p>
      )}
      <div className="flex justify-end">
        <button onClick={() => setEditing('new')} className={primaryButtonClass}>
          Add organization
        </button>
      </div>
      <div className="mt-4 space-y-2">
        {orgs.map((org) => (
          <div
            key={org.id}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOverId(org.id)
            }}
            onDragLeave={() =>
              setDragOverId((current) =>
                current === org.id ? null : current,
              )
            }
            onDrop={(e) => {
              e.preventDefault()
              handleDrop(org.id)
            }}
            className={`flex items-center gap-3 rounded-xl border bg-white p-3 shadow-sm transition ${
              dragOverId === org.id && dragId !== org.id
                ? 'border-brand-400 ring-2 ring-brand-100'
                : 'border-slate-200'
            } ${dragId === org.id ? 'opacity-50' : ''}`}
          >
            <span
              draggable
              onDragStart={(e) => {
                setDragId(org.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragEnd={() => {
                setDragId(null)
                setDragOverId(null)
              }}
              aria-label={`Drag to reorder ${org.name}`}
              className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing"
            >
              <GripVertical className="h-5 w-5" aria-hidden />
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
              {org.logo || org.logo_url ? (
                <img
                  src={org.logo ?? org.logo_url}
                  alt={org.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-base font-bold text-slate-300">
                  {org.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-slate-900">{org.name}</p>
                {!org.is_active && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    Hidden
                  </span>
                )}
                {!org.email && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                    No feedback email
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-400">
                {org.email || 'No email'}
                {org.facebook_url ? ' · Has Facebook page' : ''}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => setEditing(org)}
                className="rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Delete this organization?'))
                    removeMutation.mutate(org.id)
                }}
                className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        {orgs.length === 0 && (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
            No sub-organizations yet.
          </p>
        )}
      </div>

      {editing !== null && (
        <SubOrganizationForm
          key={editing === 'new' ? 'new' : editing.id}
          org={editing === 'new' ? null : editing}
          onDone={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function SubOrganizationForm({
  org,
  onDone,
}: {
  org: AdminSubOrganization | null
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (payload: FormData) =>
      org
        ? updateSubOrganization(org.id, payload)
        : createSubOrganization(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sub-organizations-admin'] })
      queryClient.invalidateQueries({ queryKey: ['sub-organizations'] })
      onDone()
    },
  })
  const [form, setForm] = useState({
    name: org?.name ?? '',
    logo_url: org?.logo_url ?? '',
    email: org?.email ?? '',
    url: org?.url ?? '',
    facebook_url: org?.facebook_url ?? '',
    is_active: org?.is_active ?? true,
  })
  const [file, setFile] = useState<File | null>(null)
  const [removeLogo, setRemoveLogo] = useState(false)
  const update = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const existingLogo = org?.logo ?? org?.logo_url ?? null

  return (
    <Modal
      title={org ? 'Edit organization' : 'Add organization'}
      onClose={onDone}
      size="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const fd = new FormData()
          fd.append('name', form.name)
          fd.append('logo_url', form.logo_url)
          fd.append('email', form.email)
          fd.append('url', form.url)
          fd.append('facebook_url', form.facebook_url)
          fd.append('is_active', String(form.is_active))
          if (file) fd.append('logo', file)
          else if (removeLogo) fd.append('remove_logo', 'true')
          mutation.mutate(fd)
        }}
      >
        {mutation.isError && (
          <p className="mb-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
            {mutation.error instanceof Error && mutation.error.message
              ? mutation.error.message
              : 'Could not save this organization.'}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              required
              placeholder="e.g. ICpEP"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              className={`${inputClass} w-full`}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Feedback email
            </label>
            <input
              type="email"
              placeholder="org@example.com"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className={`${inputClass} w-full`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Receives anonymous visitor feedback. Blank = no feedback option.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Logo URL or path
            </label>
            <input
              placeholder="/logos/eacsc.png or https://..."
              value={form.logo_url}
              onChange={(e) => update('logo_url', e.target.value)}
              className={`${inputClass} w-full`}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Website URL
            </label>
            <input
              placeholder="https://example.com"
              value={form.url}
              onChange={(e) => update('url', e.target.value)}
              className={`${inputClass} w-full`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Must be a full URL including https://
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Facebook page URL
            </label>
            <input
              placeholder="https://facebook.com/..."
              value={form.facebook_url}
              onChange={(e) => update('facebook_url', e.target.value)}
              className={`${inputClass} w-full`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Clicking the logo on the homepage opens this page.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Logo image{org ? ' (optional)' : ''}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                setFile(file ? await toUploadableImage(file) : null)
                setRemoveLogo(false)
              }}
              className={`${inputClass} mt-1 w-full`}
            />
            {existingLogo && !file && !removeLogo && (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={existingLogo}
                  alt="Current logo"
                  className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setRemoveLogo(true)}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Remove logo
                </button>
              </div>
            )}
            {removeLogo && (
              <p className="mt-1 text-xs text-brand-700">
                Logo will be removed when you save.
              </p>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-600"
            />
            Visible on the site
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onDone}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className={primaryButtonClass}
          >
            {org ? 'Save changes' : 'Add organization'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
