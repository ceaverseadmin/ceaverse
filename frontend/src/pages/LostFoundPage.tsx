import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { ErrorState, EmptyState, PageHeader } from '../components/Feedback'
import { ImageLightbox } from '../components/ImageLightbox'
import { Modal } from '../components/Modal'
import { LostFoundPageSkeleton } from '../components/PublicSkeletons'
import { useToast } from '../lib/toast'
import { categoryLabel, formatDate, titleCase } from '../lib/format'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import {
  claimLostFound,
  fetchLostFound,
  reportLostFoundItemFound,
  requestLostFoundTurnover,
} from '../lib/services'
import type { LostFoundItem } from '../lib/types'
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
  filterPillClass,
  inputClass,
  modalBackdropClass,
} from '../lib/ui'

const filters = [
  { value: '', label: 'All', params: {} },
  { value: 'lost', label: 'Lost', params: { item_type: 'lost' } },
  { value: 'found', label: 'Found', params: { item_type: 'found' } },
  { value: 'claimed', label: 'Claimed', params: { status: 'resolved' } },
  { value: 'turned_over', label: 'Turned over', params: { turned_over: 'true' } },
]

const founderCourses = [
  { value: '', label: 'Course (optional)' },
  { value: 'BSCpE', label: 'BSCpE' },
  { value: 'BSCE', label: 'BSCE' },
  { value: 'BSARCHI', label: 'BSARCHI' },
  { value: 'BSECE', label: 'BSECE' },
]

const founderYearLevels = [
  { value: '', label: 'Year level (optional)' },
  { value: '1st', label: '1st Year' },
  { value: '2nd', label: '2nd Year' },
  { value: '3rd', label: '3rd Year' },
  { value: '4th', label: '4th Year' },
  { value: '5th', label: '5th Year' },
]

export default function LostFoundPage() {
  useDocumentTitle('Lost & Found')
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<LostFoundItem | null>(null)
  const [reportingFound, setReportingFound] = useState<LostFoundItem | null>(null)
  const [turnoverTarget, setTurnoverTarget] = useState<LostFoundItem | null>(null)
  const [lightbox, setLightbox] = useState<{
    urls: string[]
    index: number
  } | null>(null)
  const queryClient = useQueryClient()
  const toast = useToast()
  const active = filters.find((f) => f.value === filter) ?? filters[0]
  const isResolvedFilter = filter === 'claimed' || filter === 'turned_over'
  const { data, isLoading, isError } = useQuery({
    queryKey: ['lost-found', active.value],
    queryFn: () => fetchLostFound(active.params),
    staleTime: 60_000,
  })

  // Claimed and turned-over items live under their own filters, not "All".
  const visibleItems = data?.filter(
    (item) => isResolvedFilter || (item.status !== 'resolved' && !item.turned_over_at),
  )

  const claimMutation = useMutation({
    mutationFn: claimLostFound,
    onSuccess: () => {
      setSelected(null)
      queryClient.invalidateQueries({ queryKey: ['lost-found'] })
      toast.success('Marked as claimed.')
    },
    onError: () => {
      toast.error('Could not mark this item as claimed. Please try again.')
    },
  })

  const foundMutation = useMutation({
    mutationFn: ({
      id,
      founder_name,
      founder_contact,
      founder_location,
      founder_course,
      founder_year_level,
    }: {
      id: string
      founder_name: string
      founder_contact: string
      founder_location?: string
      founder_course?: string
      founder_year_level?: string
    }) =>
      reportLostFoundItemFound(id, {
        founder_name,
        founder_contact,
        founder_location,
        founder_course,
        founder_year_level,
      }),
    onSuccess: (updated) => {
      setReportingFound(null)
      if (selected?.id === updated.id) setSelected(updated)
      queryClient.invalidateQueries({ queryKey: ['lost-found'] })
      toast.success('Founder details saved.')
    },
    onError: () => {
      toast.error('Could not submit founder details. Please try again.')
    },
  })

  const turnoverMutation = useMutation({
    mutationFn: requestLostFoundTurnover,
    onSuccess: () => {
      setTurnoverTarget(null)
      queryClient.invalidateQueries({ queryKey: ['lost-found'] })
      toast.success('Turnover request received.')
    },
    onError: () => {
      toast.error('Could not submit the turnover request. Please try again.')
    },
  })

  const handleTurnover = () => {
    if (!turnoverTarget) return
    turnoverMutation.mutate(turnoverTarget.id)
  }

  const handleClaim = () => {
    if (!selected) return
    if (window.confirm('Mark this item as claimed?')) claimMutation.mutate(selected.id)
  }

  const openFoundModal = (item: LostFoundItem) => {
    foundMutation.reset()
    setReportingFound(item)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageHeader
        eyebrow="Community"
        title="Lost &amp; Found"
        subtitle="Lost something? Found something? Help the community reunite."
        actions={
          <Link to="/lost-found/submit" className={buttonPrimaryClass}>
            Report an item
          </Link>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((option) => (
          <button
            key={option.value}
            onClick={() => setFilter(option.value)}
            className={filterPillClass(filter === option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading && <LostFoundPageSkeleton />}
      {isError && <ErrorState message="Could not load reports." />}
      {visibleItems && visibleItems.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="No reports yet"
            description="Be the first to lend a hand — report a lost or found item."
            action={
              <Link to="/lost-found/submit" className={buttonPrimaryClass}>
                Report an item
              </Link>
            }
          />
        </div>
      )}
      {visibleItems && visibleItems.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const claimed = item.status === 'resolved'
            const isMatched = item.status === 'matched'
            const canReportFound = item.item_type === 'lost' && item.status === 'open'
            const isTurnedOver = Boolean(item.turned_over_at)
            const canRequestTurnover =
              item.item_type === 'found' && !isTurnedOver && !item.turnover_requested_at
            const images = itemImages(item)
            const statusBadges = (
              <>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    item.item_type === 'lost'
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {titleCase(item.item_type)}
                </span>
                {isMatched && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    Founder Reported
                  </span>
                )}
                {claimed && (
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Claimed
                    {item.claimed_at ? ` · ${formatDate(item.claimed_at)}` : ''}
                  </span>
                )}
                {isTurnedOver && (
                  <span className="rounded-full bg-sky-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Turned Over
                    {item.turned_over_at ? ` · ${formatDate(item.turned_over_at)}` : ''}
                  </span>
                )}
              </>
            )
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelected(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelected(item)
                  }
                }}
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  claimed
                    ? 'opacity-60 transition hover:opacity-80'
                    : 'transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover'
                }`}
              >
                {images.length > 0 && (
                  <ItemImageCarousel
                    urls={images}
                    badges={statusBadges}
                    onView={(index) => setLightbox({ urls: images, index })}
                  />
                )}
                <div className="flex flex-1 flex-col p-5">
                  {images.length === 0 && (
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      {statusBadges}
                    </div>
                  )}
                  <h3 className="font-semibold text-slate-900 transition group-hover:text-brand-700">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{formatDate(item.date)}</p>
                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Description:</span>{' '}
                      {item.description}
                    </p>
                  )}
                  <ItemDetailsList
                    item={item}
                    showContact={false}
                    className="mt-auto space-y-1 border-t border-slate-100 pt-3"
                  />
                  {canReportFound && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          openFoundModal(item)
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        Found
                      </button>
                    </div>
                  )}
                  {canRequestTurnover && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setTurnoverTarget(item)
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700"
                      >
                        Turn over to EA-CSC Office
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selected && (
        <ItemDetailModal
          item={selected}
          claiming={claimMutation.isPending}
          onClose={() => setSelected(null)}
          onClaim={handleClaim}
          onReportFound={() => openFoundModal(selected)}
          onRequestTurnover={() => setTurnoverTarget(selected)}
          onViewImage={(index) => setLightbox({ urls: itemImages(selected), index })}
        />
      )}

      {reportingFound && (
        <FoundReportModal
          item={reportingFound}
          submitting={foundMutation.isPending}
          error={foundMutation.isError}
          onClose={() => setReportingFound(null)}
          onSubmit={(values) =>
            foundMutation.mutate({ id: reportingFound.id, ...values })
          }
        />
      )}

      {lightbox && (
        <ImageLightbox
          urls={lightbox.urls}
          index={lightbox.index}
          onNavigate={(index) => setLightbox({ urls: lightbox.urls, index })}
          onClose={() => setLightbox(null)}
        />
      )}

      {turnoverTarget && (
        <Modal
          title="Turn over to EA-CSC Office"
          onClose={() => setTurnoverTarget(null)}
          size="md"
        >
          <p className="text-sm text-slate-600">
            Confirm that <span className="font-medium">{turnoverTarget.title}</span>{' '}
            will be turned over to the EA-CSC office. An administrator will verify and
            mark it as turned over.
          </p>
          {turnoverMutation.isError && (
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
              Could not submit the turnover request. Please try again.
            </p>
          )}
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setTurnoverTarget(null)}
              className={buttonSecondaryClass}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTurnover}
              disabled={turnoverMutation.isPending}
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
            >
              {turnoverMutation.isPending ? 'Submitting…' : 'Confirm turnover'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function itemImages(item: LostFoundItem): string[] {
  const urls = (item.images ?? []).map((img) => img.image).filter(Boolean)
  if (urls.length === 0 && item.image) urls.push(item.image)
  return urls
}

function ItemImageCarousel({
  urls,
  badges,
  onView,
}: {
  urls: string[]
  badges?: ReactNode
  onView: (index: number) => void
}) {
  const [index, setIndex] = useState(0)
  const safeIndex = Math.min(index, urls.length - 1)
  const go = (delta: number) => setIndex((i) => (i + delta + urls.length) % urls.length)

  return (
    <div className="relative h-44 w-full overflow-hidden bg-slate-100">
      {badges && (
        <div className="absolute top-2 left-2 z-10 flex max-w-[calc(100%-3rem)] flex-wrap gap-1.5">
          {badges}
        </div>
      )}
      <img
        src={urls[safeIndex]}
        alt=""
        loading="lazy"
        onClick={(e) => {
          e.stopPropagation()
          onView(safeIndex)
        }}
        className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      {urls.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation()
              go(-1)
            }}
            className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation()
              go(1)
            }}
            className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
            {safeIndex + 1}/{urls.length}
          </span>
        </>
      )}
    </div>
  )
}

function ItemDetailsList({
  item,
  linkContact = false,
  showContact = true,
  className = '',
}: {
  item: LostFoundItem
  linkContact?: boolean
  showContact?: boolean
  className?: string
}) {
  const locationLabel = item.item_type === 'lost' ? 'Lost at' : 'Found at'
  const ownerLabel = item.item_type === 'lost' ? 'Owner' : 'Reporter'
  const founderText = [
    item.founder_name,
    item.founder_contact,
    [item.founder_course, item.founder_year_level].filter(Boolean).join(' '),
    item.founder_location,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className={`space-y-3 text-sm ${className}`}>
      {showContact && (item.contact_name || item.contact_email) && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {ownerLabel}
          </p>
          <p className="mt-0.5 text-slate-700">
            {item.contact_name && (
              <span className="font-medium text-slate-800">
                {item.contact_name}
                {item.contact_email ? ' · ' : ''}
              </span>
            )}
            {item.contact_email &&
              (linkContact ? (
                <a
                  href={`mailto:${item.contact_email}`}
                  className="text-brand-600 transition hover:text-brand-700"
                >
                  {item.contact_email}
                </a>
              ) : (
                <span className="text-brand-600">{item.contact_email}</span>
              ))}
          </p>
        </div>
      )}
      {showContact && founderText && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Founder
          </p>
          <p className="mt-0.5 text-emerald-800">{founderText}</p>
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Other Details
        </p>
        <dl className="mt-0.5 space-y-1">
          <div className="flex items-baseline gap-1.5">
            <dt className="shrink-0 font-medium text-slate-700">Item:</dt>
            <dd className={linkContact ? 'text-slate-600' : 'truncate text-slate-600'}>
              {categoryLabel(item.category)}
            </dd>
          </div>
          {item.location && (
            <div className="flex items-baseline gap-1.5">
              <dt className="shrink-0 font-medium text-slate-700">{locationLabel}:</dt>
              <dd
                className={linkContact ? 'text-slate-600' : 'truncate text-slate-600'}
              >
                {item.location}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  )
}

function FoundReportModal({
  item,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  item: LostFoundItem
  submitting: boolean
  error: boolean
  onClose: () => void
  onSubmit: (values: {
    founder_name: string
    founder_contact: string
    founder_location?: string
    founder_course?: string
    founder_year_level?: string
  }) => void
}) {
  const [founderName, setFounderName] = useState('')
  const [founderContact, setFounderContact] = useState('')
  const [founderLocation, setFounderLocation] = useState('')
  const [founderCourse, setFounderCourse] = useState('')
  const [founderYearLevel, setFounderYearLevel] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      founder_name: founderName.trim(),
      founder_contact: founderContact.trim(),
      founder_location: founderLocation.trim() || undefined,
      founder_course: founderCourse || undefined,
      founder_year_level: founderYearLevel || undefined,
    })
  }

  return (
    <Modal title={`Found: ${item.title}`} onClose={onClose} size="md">
      <p className="text-sm text-slate-600">
        Enter your contact details so the owner can reach out to claim their item.
      </p>
      {error && (
        <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
          Could not submit founder details. Please check the fields and try again.
        </p>
      )}
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="founder-name"
            className="block text-sm font-medium text-slate-700"
          >
            Name
          </label>
          <input
            id="founder-name"
            type="text"
            required
            maxLength={120}
            value={founderName}
            onChange={(e) => setFounderName(e.target.value)}
            placeholder="Your full name"
            className={`${inputClass} mt-1`}
          />
        </div>
        <div>
          <label
            htmlFor="founder-contact"
            className="block text-sm font-medium text-slate-700"
          >
            Email / FB Account / Mobile #
          </label>
          <input
            id="founder-contact"
            type="text"
            required
            maxLength={200}
            value={founderContact}
            onChange={(e) => setFounderContact(e.target.value)}
            placeholder="e.g. email, fb.com/username, or 09XXXXXXXXX"
            className={`${inputClass} mt-1`}
          />
        </div>
        <div>
          <label
            htmlFor="founder-location"
            className="block text-sm font-medium text-slate-700"
          >
            Location <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="founder-location"
            type="text"
            maxLength={200}
            value={founderLocation}
            onChange={(e) => setFounderLocation(e.target.value)}
            placeholder="e.g. where you are or where you found it"
            className={`${inputClass} mt-1`}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="founder-course"
              className="block text-sm font-medium text-slate-700"
            >
              Course <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <select
              id="founder-course"
              value={founderCourse}
              onChange={(e) => setFounderCourse(e.target.value)}
              className={`${inputClass} mt-1`}
            >
              {founderCourses.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="founder-year"
              className="block text-sm font-medium text-slate-700"
            >
              Year Level <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <select
              id="founder-year"
              value={founderYearLevel}
              onChange={(e) => setFounderYearLevel(e.target.value)}
              className={`${inputClass} mt-1`}
            >
              {founderYearLevels.map((y) => (
                <option key={y.value} value={y.value}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={buttonSecondaryClass}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit Founder Details'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ItemDetailModal({
  item,
  claiming,
  onClose,
  onClaim,
  onReportFound,
  onRequestTurnover,
  onViewImage,
}: {
  item: LostFoundItem
  claiming: boolean
  onClose: () => void
  onClaim: () => void
  onReportFound: () => void
  onRequestTurnover: () => void
  onViewImage: (index: number) => void
}) {
  const claimed = item.status === 'resolved'
  const canReportFound = item.item_type === 'lost' && item.status === 'open'
  const isTurnedOver = Boolean(item.turned_over_at)
  const canRequestTurnover =
    item.item_type === 'found' && !isTurnedOver && !item.turnover_requested_at

  return (
    <div className={modalBackdropClass} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                item.item_type === 'lost'
                  ? 'bg-brand-100 text-brand-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {titleCase(item.item_type)}
            </span>
            {claimed && (
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                Claimed
              </span>
            )}
            {isTurnedOver && (
              <span className="rounded-full bg-sky-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                Turned Over
                {item.turned_over_at ? ` · ${formatDate(item.turned_over_at)}` : ''}
              </span>
            )}
            <span className="text-xs text-slate-400">{formatDate(item.date)}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(() => {
          const images = itemImages(item)
          if (images.length === 0) return null
          if (images.length === 1) {
            return (
              <img
                src={images[0]}
                alt={item.title}
                loading="lazy"
                onClick={() => onViewImage(0)}
                className={`h-64 w-full cursor-zoom-in object-cover sm:h-80 ${
                  claimed ? 'opacity-60' : ''
                }`}
              />
            )
          }
          return (
            <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3">
              {images.map((url, i) => (
                <img
                  key={url}
                  src={url}
                  alt={`${item.title} ${i + 1}`}
                  loading="lazy"
                  onClick={() => onViewImage(i)}
                  className={`aspect-[4/3] w-full cursor-zoom-in rounded-lg object-cover ${
                    claimed ? 'opacity-60' : ''
                  }`}
                />
              ))}
            </div>
          )
        })()}

        <div className="p-6">
          <h2 className="text-xl font-bold text-slate-900">{item.title}</h2>
          {item.description && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              <span className="font-medium text-slate-700">Description:</span>{' '}
              {item.description}
            </p>
          )}
          <ItemDetailsList
            item={item}
            linkContact
            className="mt-4 space-y-1.5 rounded-xl bg-slate-50 px-4 py-3"
          />

          {claimed && item.claimed_at && (
            <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              Claimed on {formatDate(item.claimed_at)}
            </p>
          )}
          {isTurnedOver && item.turned_over_at && (
            <p className="mt-4 rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-700">
              Turned over to EA-CSC Office on {formatDate(item.turned_over_at)}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
            <button onClick={onClose} className={buttonSecondaryClass}>
              Close
            </button>
            {canReportFound && (
              <button
                type="button"
                onClick={onReportFound}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Found
              </button>
            )}
            {canRequestTurnover && (
              <button
                type="button"
                onClick={onRequestTurnover}
                className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                Turn over to EA-CSC Office
              </button>
            )}
            {!claimed ? (
              <button
                onClick={onClaim}
                disabled={claiming}
                className={buttonPrimaryClass}
              >
                {claiming ? 'Claiming…' : 'Mark as claimed'}
              </button>
            ) : (
              <button
                disabled
                className="cursor-not-allowed rounded-xl bg-emerald-100 px-4 py-2 text-sm font-medium text-emerald-700"
              >
                Already claimed
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
