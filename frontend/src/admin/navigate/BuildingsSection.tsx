import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useState } from 'react'
import { AdminTableSkeleton } from '../../components/AdminSkeletons'
import { ErrorState } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import { Skeleton, SkeletonStatus } from '../../components/Skeleton'
import { apiErrorMessage } from '../../lib/api'
import { toUploadableImage, toUploadableImages } from '../../lib/images'
import {
  createBuilding,
  deleteBuilding,
  fetchBuildingsAdmin,
  updateBuilding,
} from '../../lib/adminServices'
import type { Building } from '../../lib/types'

const inputClass =
  'rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export function BuildingsSection() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-buildings'],
    queryFn: fetchBuildingsAdmin,
  })
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Building | null>(null)

  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
  }

  const removeMutation = useMutation({
    mutationFn: deleteBuilding,
    onSuccess: () => {
      for (const queryKey of [
        ['admin-buildings'],
        ['admin-floor-plans'],
        ['admin-locations'],
        ['buildings'],
        ['building'],
        ['locations'],
      ]) {
        queryClient.invalidateQueries({ queryKey })
      }
    },
  })

  if (isLoading)
    return (
      <div>
        <div className="flex justify-end">
          <Skeleton className="h-9 w-32" />
        </div>
        <SkeletonStatus label="Loading buildings" className="mt-4">
          <AdminTableSkeleton columns={4} rows={5} />
        </SkeletonStatus>
      </div>
    )
  if (isError || !data) return <ErrorState message="Could not load buildings." />

  return (
    <div>
      <div className="flex justify-end">
        <button
          onClick={() => {
            setEditing(null)
            setShowForm(true)
          }}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Add building
        </button>
      </div>
      {(showForm || editing) && (
        <Modal title={editing ? 'Edit building' : 'Add building'} onClose={closeForm}>
          <BuildingForm building={editing} onDone={closeForm} />
        </Modal>
      )}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Name</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Code</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Status
              </th>
              <th className="px-4 py-3 text-right font-semibold text-slate-600">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.results.map((building) => (
              <tr key={building.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {building.name}
                </td>
                <td className="px-4 py-3 text-slate-500">{building.code || '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      building.is_active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {building.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      onClick={() => {
                        setEditing(building)
                        setShowForm(true)
                      }}
                      className="rounded-md px-2 py-1 font-medium text-brand-600 hover:bg-brand-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${building.name}" and its floor plans and rooms?`,
                          )
                        )
                          removeMutation.mutate(building.id)
                      }}
                      className="rounded-md px-2 py-1 font-medium text-brand-600 hover:bg-brand-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.results.length === 0 && (
          <p className="p-6 text-center text-slate-500">No buildings yet.</p>
        )}
      </div>
    </div>
  )
}

function BuildingForm({
  building,
  onDone,
}: {
  building: Building | null
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    name: building?.name ?? '',
    code: building?.code ?? '',
    description: building?.description ?? '',
    order: building?.order?.toString() ?? '0',
    is_active: building?.is_active ?? true,
  })
  const [image, setImage] = useState<File | null>(null)
  const [galleryFiles, setGalleryFiles] = useState<File[]>([])
  const existingGallery = (building?.images ?? []).filter(
    (entry) => entry.id !== null,
  )
  const [orderedGallery, setOrderedGallery] = useState(existingGallery)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const mutation = useMutation({
    mutationFn: (payload: FormData) =>
      building ? updateBuilding(building.id, payload) : createBuilding(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-buildings'] })
      queryClient.invalidateQueries({ queryKey: ['buildings'] })
      queryClient.invalidateQueries({ queryKey: ['building'] })
      onDone()
    },
  })

  const update = (key: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(form).forEach(([key, value]) => fd.append(key, String(value)))
    if (image) fd.append('image', image)
    galleryFiles.forEach((file) => fd.append('gallery_images', file))
    if (building) {
      const keptIds = new Set(
        orderedGallery.map((entry) => entry.id as string),
      )
      existingGallery.forEach((entry) => {
        if (!keptIds.has(entry.id as string))
          fd.append('delete_image_ids', entry.id as string)
      })
      orderedGallery.forEach((entry) =>
        fd.append('image_order', entry.id as string),
      )
    }
    mutation.mutate(fd)
  }

  return (
    <form onSubmit={handleSubmit}>
      {mutation.isError && (
        <p className="mb-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          {apiErrorMessage(mutation.error)}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <input
          required
          placeholder="Building name"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          className={inputClass}
        />
        <input
          placeholder="Code (e.g. ENG)"
          value={form.code}
          onChange={(e) => update('code', e.target.value)}
          className={inputClass}
        />
        <div>
          <label
            htmlFor="building-order"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Display order
          </label>
          <input
            id="building-order"
            type="number"
            placeholder="0"
            value={form.order}
            onChange={(e) => update('order', e.target.value)}
            className={`${inputClass} w-full`}
          />
          <p className="mt-1 text-xs text-slate-500">Lower numbers appear first.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:mt-6">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => update('is_active', e.target.checked)}
            className="h-4 w-4 accent-brand-600"
          />
          Visible to students
        </label>
        <div className="sm:col-span-2">
          <textarea
            placeholder="Description"
            rows={2}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-700">
            Cover image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              setImage(file ? await toUploadableImage(file) : null)
            }}
            className={`${inputClass} w-full`}
          />
          <p className="mt-1 text-xs text-slate-500">
            Shown first in the photo gallery on the Navigate page. iPhone HEIC
            photos are converted automatically.
          </p>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-700">
            Additional photos
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? [])
              setGalleryFiles(await toUploadableImages(files))
            }}
            className={`${inputClass} w-full`}
          />
          {galleryFiles.length > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              {galleryFiles.length} new photo
              {galleryFiles.length === 1 ? '' : 's'} will be added.
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-medium text-slate-700">
            Photos ·{' '}
            {(building?.image || image
              ? 1
              : 0) +
              orderedGallery.length +
              galleryFiles.length}{' '}
            total
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(building?.image || image) && (
              <div className="relative">
                <img
                  src={
                    image
                      ? URL.createObjectURL(image)
                      : (building?.image ?? '')
                  }
                  alt="Cover"
                  className="h-16 w-16 rounded-lg object-cover ring-2 ring-brand-500"
                />
                <span className="absolute bottom-0 left-0 rounded-tr-lg bg-brand-600 px-1 text-[9px] font-semibold text-white">
                  Cover
                </span>
              </div>
            )}
            {orderedGallery.map((entry, index) => (
              <div
                key={entry.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move'
                  setDragIndex(index)
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragIndex === null || dragIndex === index) return
                  setOrderedGallery((prev) => {
                    const next = [...prev]
                    const [moved] = next.splice(dragIndex, 1)
                    next.splice(index, 0, moved)
                    return next
                  })
                  setDragIndex(null)
                }}
                onDragEnd={() => setDragIndex(null)}
                title="Drag to reorder"
                className={`group relative h-16 w-16 cursor-grab overflow-hidden rounded-lg ring-2 transition active:cursor-grabbing ${
                  dragIndex === index
                    ? 'opacity-50 ring-brand-500'
                    : 'ring-transparent hover:ring-slate-300'
                }`}
              >
                <img
                  src={entry.image}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() =>
                    setOrderedGallery((prev) =>
                      prev.filter((item) => item.id !== entry.id),
                    )
                  }
                  className="absolute top-0.5 right-0.5 hidden rounded-full bg-black/60 p-0.5 text-white group-hover:block"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {galleryFiles.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="group relative h-16 w-16 overflow-hidden rounded-lg ring-2 ring-dashed ring-slate-300"
              >
                <img
                  src={URL.createObjectURL(file)}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-0 left-0 rounded-tr-lg bg-slate-600 px-1 text-[9px] font-semibold text-white">
                  New
                </span>
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() =>
                    setGalleryFiles((prev) =>
                      prev.filter((_, i) => i !== index),
                    )
                  }
                  className="absolute top-0.5 right-0.5 hidden rounded-full bg-black/60 p-0.5 text-white group-hover:block"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Drag photos to reorder them. Hover a photo and click × to remove it.
            New uploads appear last.
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {building ? 'Save changes' : 'Add building'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
