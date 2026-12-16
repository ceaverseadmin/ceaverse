import { useState } from 'react'
import { X } from 'lucide-react'

export interface GalleryImageEntry {
  id: string | null
  image: string
}

export function ImageGalleryManager({
  existingImages,
  newFiles,
  onReorderExisting,
  onRemoveExisting,
  onRemoveNew,
}: {
  existingImages: GalleryImageEntry[]
  newFiles: File[]
  onReorderExisting: (fromIndex: number, toIndex: number) => void
  onRemoveExisting: (id: string) => void
  onRemoveNew: (index: number) => void
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {existingImages.map((entry, index) => (
        <div
          key={entry.id ?? entry.image}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move'
            setDragIndex(index)
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            if (dragIndex === null || dragIndex === index) return
            onReorderExisting(dragIndex, index)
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
            alt={`Gallery photo ${index + 1}`}
            className="h-full w-full object-cover"
          />
          {entry.id && (
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => onRemoveExisting(entry.id as string)}
              className="absolute top-0.5 right-0.5 hidden rounded-full bg-black/60 p-0.5 text-white group-hover:block"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
      {newFiles.map((file, index) => (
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
            onClick={() => onRemoveNew(index)}
            className="absolute top-0.5 right-0.5 hidden rounded-full bg-black/60 p-0.5 text-white group-hover:block"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  )
}
