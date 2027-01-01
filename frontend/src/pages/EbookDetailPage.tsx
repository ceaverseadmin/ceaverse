import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ErrorState } from '../components/Feedback'
import { Modal } from '../components/Modal'
import PdfCoverThumb from '../components/PdfCoverThumb'
import PdfViewer from '../components/PdfViewer'
import { BookDetailSkeleton } from '../components/PublicSkeletons'
import { categoryLabel, formatDate } from '../lib/format'
import { fetchBook } from '../lib/services'
import { buttonPrimaryClass, cardClass } from '../lib/ui'
import { getEmbedInfo } from '../lib/embed'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function EbookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['book', id],
    queryFn: () => fetchBook(id!),
    enabled: Boolean(id),
    staleTime: 10 * 60_000,
  })
  useDocumentTitle(data?.title ?? 'Library')
  const [pdfOpen, setPdfOpen] = useState(false)

  if (isLoading) return <BookDetailSkeleton />
  if (isError || !data) {
    return <ErrorState message="This material is not available." />
  }

  const embed = getEmbedInfo(data.url)

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link
        to="/library"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 transition hover:text-brand-700"
      >
        <span aria-hidden>&larr;</span> Back to library
      </Link>
      <div className="mt-6 grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <div>
          <div
            className={`flex aspect-[3/4] items-center justify-center overflow-hidden ${cardClass}`}
          >
            {data.cover ? (
              <img
                src={data.cover}
                alt={data.title}
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : data.file ? (
              <PdfCoverThumb url={data.file} title={data.title} width={380} />
            ) : (
              <span className="text-7xl font-bold text-brand-200">
                {data.title.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
            {categoryLabel(data.category)}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{data.title}</h1>
          {data.author && <p className="mt-2 text-slate-600">by {data.author}</p>}
          {data.description && (
            <p className="mt-4 text-slate-700">{data.description}</p>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:max-w-md">
            {data.pages != null && (
              <>
                <dt className="text-slate-500">Pages</dt>
                <dd className="text-slate-900">{data.pages}</dd>
              </>
            )}
            {data.year_level && (
              <>
                <dt className="text-slate-500">Year Level</dt>
                <dd className="text-slate-900">{data.year_level}</dd>
              </>
            )}
            {data.course && (
              <>
                <dt className="text-slate-500">Program</dt>
                <dd className="text-slate-900">{data.course}</dd>
              </>
            )}
            {data.subject && (
              <>
                <dt className="text-slate-500">Subject</dt>
                <dd className="text-slate-900">{data.subject}</dd>
              </>
            )}
            <dt className="text-slate-500">Added</dt>
            <dd className="text-slate-900">{formatDate(data.created_at)}</dd>
          </dl>
          {data.url ? (
            <a
              href={data.url}
              target="_blank"
              rel="noreferrer"
              className={`${buttonPrimaryClass} mt-8 px-6`}
            >
              Open resource
            </a>
          ) : (
            data.file && (
              <a
                href={data.file}
                download
                target="_blank"
                rel="noreferrer"
                className={`${buttonPrimaryClass} mt-8 px-6`}
              >
                Download PDF
              </a>
            )
          )}
        </div>
      </div>

      {embed && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">Preview</h2>
          <div className="mt-4 aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-card">
            <iframe
              src={embed.embedUrl}
              title={`${data.title} — ${embed.providerLabel} video`}
              className="h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {data.file && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">
            {embed ? 'PDF document' : 'Preview'}
          </h2>
          <button
            type="button"
            onClick={() => setPdfOpen(true)}
            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-900/30 transition hover:brightness-110"
          >
            Preview PDF
          </button>
          {pdfOpen && (
            <Modal title={data.title} onClose={() => setPdfOpen(false)} size="xl">
              <PdfViewer url={data.file} title={data.title} />
            </Modal>
          )}
        </div>
      )}
    </div>
  )
}
