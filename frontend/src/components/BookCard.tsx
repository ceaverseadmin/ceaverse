import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Book } from '../lib/types'
import { categoryLabel } from '../lib/format'
import { getEmbedInfo } from '../lib/embed'
import PdfCoverThumb from './PdfCoverThumb'

export default function BookCard({ book }: { book: Book }) {
  const embed = getEmbedInfo(book.url)

  return (
    <Link
      to={`/library/${book.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-slate-50 to-slate-100 p-4">
        {embed ? (
          <EmbedPreview embed={embed} title={book.title} />
        ) : book.cover ? (
          <img
            src={book.cover}
            alt={book.title}
            className="h-full w-full rounded object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : book.file ? (
          <PdfCoverThumb url={book.file} title={book.title} width={280} />
        ) : (
          <span className="text-5xl font-bold text-brand-200 transition group-hover:text-brand-300">
            {book.title.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <span className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-600">
          {categoryLabel(book.category)}
        </span>
        <h3 className="font-semibold break-words text-slate-900 transition-colors group-hover:text-brand-700">
          {book.title}
        </h3>
        {book.author && (
          <p className="mt-1 text-sm break-words text-slate-500">{book.author}</p>
        )}
        {book.description && (
          <p className="mt-2 line-clamp-2 text-sm break-words text-slate-500">
            {book.description}
          </p>
        )}
        {book.pages != null && (
          <p className="mt-2 text-xs text-slate-400">{book.pages} pages</p>
        )}
      </div>
    </Link>
  )
}

function EmbedPreview({
  embed,
  title,
}: {
  embed: NonNullable<ReturnType<typeof getEmbedInfo>>
  title: string
}) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      {embed.thumbnailUrl ? (
        <img
          src={embed.thumbnailUrl}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-900">
          <span className="text-sm font-semibold tracking-wide text-white/90">
            {embed.providerLabel}
          </span>
          <span className="text-[11px] uppercase tracking-widest text-white/50">
            Video resource
          </span>
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/35">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg transition group-hover:scale-110">
          <Play className="ml-0.5 h-5 w-5 fill-brand-700 text-brand-700" aria-hidden />
        </span>
      </div>
      {embed.providerLabel !== 'YouTube' && embed.thumbnailUrl && (
        <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {embed.providerLabel}
        </span>
      )}
    </div>
  )
}
