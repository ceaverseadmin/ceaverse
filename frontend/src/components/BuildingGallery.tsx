import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ImageLightbox } from './ImageLightbox'

const arrowClass =
  'absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70'

export function BuildingGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const touchStartX = useRef<number | null>(null)

  if (images.length === 0) return null

  const safeIndex = Math.min(index, images.length - 1)
  const go = (delta: number) =>
    setIndex((prev) => (prev + delta + images.length) % images.length)

  const onTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0].clientX
  }

  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null || images.length < 2) return
    const dx = event.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }

  return (
    <div
      data-no-swipe
      className="relative mb-4 overflow-hidden rounded-xl"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="relative h-40 w-full bg-slate-100 sm:h-56">
        <img
          src={images[safeIndex]}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-contain"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className={`${arrowClass} left-2`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className={`${arrowClass} right-2`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, dot) => (
                <button
                  key={dot}
                  type="button"
                  aria-label={`Photo ${dot + 1}`}
                  onClick={() => setIndex(dot)}
                  className={`h-1.5 rounded-full transition ${
                    dot === safeIndex
                      ? 'w-4 bg-white'
                      : 'w-1.5 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
        <button
          type="button"
          aria-label="View full photo"
          onClick={() => setLightbox(safeIndex)}
          className="absolute right-2 bottom-2 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-black/70"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          View full
        </button>
      </div>
      {lightbox !== null && (
        <ImageLightbox
          urls={images}
          index={lightbox}
          alt={alt}
          onNavigate={setLightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  )
}
