import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { AdminTablePageSkeleton } from '../components/AdminSkeletons'
import { ErrorState } from '../components/Feedback'
import { Modal } from '../components/Modal'
import {
  categoryLabel,
  formatDate,
  formatDuration,
  formatViewCount,
  formatYear,
  mergeCategoryOptions,
  type CategoryOption,
} from '../lib/format'
import { fetchEmbedMetadata, getEmbedInfo } from '../lib/embed'
import {
  createBook,
  deleteBook,
  fetchBookCategoriesAdmin,
  fetchBooksAdmin,
  fetchBooksResults,
  fetchCuratedListResults,
  fetchYoutubeResults,
  updateBook,
} from '../lib/adminServices'
import { apiErrorMessage } from '../lib/api'
import { toUploadableImage } from '../lib/images'
import { useToast } from '../lib/toast'
import type { Book, BookSearchResult, YoutubeSearchResult } from '../lib/types'
import {
  buttonPrimaryClass,
  buttonSecondaryClass,
  inputClass,
  tableContainerClass,
} from '../lib/ui'

const yearLevels = ['1st', '2nd', '3rd', '4th', '5th']
const courses = ['BSCpE', 'BSCE', 'BSARCHI', 'BSECE']

export default function EbooksAdminPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Book | 'new' | null>(null)

  const pageSize = 100

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      'admin-books',
      search,
      categoryFilter,
      yearFilter,
      courseFilter,
      statusFilter,
      page,
    ],
    queryFn: () =>
      fetchBooksAdmin({
        search: search || undefined,
        category: categoryFilter || undefined,
        year_level: yearFilter || undefined,
        course: courseFilter || undefined,
        is_active: statusFilter === '' ? undefined : statusFilter === 'true',
        page,
        page_size: pageSize,
      }),
  })

  const { data: dynamicCategories } = useQuery({
    queryKey: ['admin-book-categories'],
    queryFn: fetchBookCategoriesAdmin,
  })
  const categoryOptions = mergeCategoryOptions(dynamicCategories)

  const saveMutation = useMutation({
    mutationFn: ({ id, form }: { id?: string; form: FormData }) =>
      id ? updateBook(id, form) : createBook(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-books'] })
      queryClient.invalidateQueries({ queryKey: ['admin-book-categories'] })
      queryClient.invalidateQueries({ queryKey: ['book-categories'] })
      queryClient.invalidateQueries({ queryKey: ['library'] })
      setEditing(null)
    },
  })

  const removeMutation = useMutation({
    mutationFn: deleteBook,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-books'] })
      queryClient.invalidateQueries({ queryKey: ['admin-book-categories'] })
      queryClient.invalidateQueries({ queryKey: ['book-categories'] })
      queryClient.invalidateQueries({ queryKey: ['library'] })
    },
  })

  if (isLoading)
    return <AdminTablePageSkeleton columns={7} rows={6} filters={5} actions />
  if (isError || !data) return <ErrorState message="Could not load the library." />

  const totalPages = Math.max(1, Math.ceil(data.count / pageSize))

  const openEditor = (target: Book | 'new') => {
    saveMutation.reset()
    setEditing(target)
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Library</h1>
          <p className="mt-1 text-slate-500">Manage the library catalog.</p>
        </div>
        <button onClick={() => openEditor('new')} className={buttonPrimaryClass}>
          Add material
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)] [&>*]:min-w-0">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search materials…"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value)
            setPage(1)
          }}
          className={inputClass}
        >
          <option value="">All sections</option>
          {categoryOptions.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value)
            setPage(1)
          }}
          className={inputClass}
        >
          <option value="">All years</option>
          {yearLevels.map((y) => (
            <option key={y} value={y}>
              {y} Year
            </option>
          ))}
        </select>
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value)
            setPage(1)
          }}
          className={inputClass}
        >
          <option value="">All programs</option>
          {courses.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className={inputClass}
        >
          <option value="">Any status</option>
          <option value="true">Active</option>
          <option value="false">Hidden</option>
        </select>
      </div>

      {editing && (
        <Modal
          title={editing === 'new' ? 'Add material' : 'Edit material'}
          size="xl"
          onClose={() => setEditing(null)}
        >
          <BookForm
            key={editing === 'new' ? 'new' : editing.id}
            book={editing === 'new' ? null : editing}
            categoryOptions={categoryOptions}
            onCancel={() => setEditing(null)}
            onSubmit={(form) =>
              saveMutation.mutate({
                id: editing === 'new' ? undefined : editing.id,
                form,
              })
            }
            saving={saveMutation.isPending}
            error={saveMutation.isError ? apiErrorMessage(saveMutation.error) : ''}
          />
        </Modal>
      )}

      <div className={`mt-6 ${tableContainerClass}`}>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Title
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Author
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Category
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">Year</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Program
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Subject
              </th>
              <th className="px-4 py-3 text-left font-semibold text-slate-600">
                Status
              </th>
              <th className="px-4 py-3 text-right font-semibold text-slate-600">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.results.map((book) => (
              <tr key={book.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{book.title}</td>
                <td className="px-4 py-3 text-slate-600">{book.author || '—'}</td>
                <td className="px-4 py-3 text-slate-600">
                  {categoryLabel(book.category)}
                </td>
                <td className="px-4 py-3 text-slate-600">{book.year_level || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{book.course || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{book.subject || '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      book.is_active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {book.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      onClick={() => openEditor(book)}
                      className="rounded-md px-2 py-1 font-medium text-brand-600 hover:bg-brand-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${book.title}"?`))
                          removeMutation.mutate(book.id)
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
          <p className="p-6 text-center text-slate-500">No materials found.</p>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <span>
          {data.count} material{data.count === 1 ? '' : 's'}
        </span>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

function CategoryComboBox({
  value,
  options,
  onChange,
}: {
  value: string
  options: CategoryOption[]
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [filtering, setFiltering] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
        setFiltering(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        event.stopPropagation()
        setOpen(false)
        setFiltering(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [open])

  const query = value.trim().toLowerCase()
  const visibleOptions =
    filtering && query
      ? options.filter(
          (opt) =>
            opt.label.toLowerCase().includes(query) ||
            opt.value.toLowerCase().includes(query),
        )
      : options

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        required
        maxLength={80}
        placeholder="Category (type or select)"
        aria-label="Category"
        value={value}
        onFocus={() => {
          setOpen(true)
          setFiltering(false)
        }}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setFiltering(true)
        }}
        className={`${inputClass} w-full pr-9`}
      />
      <button
        type="button"
        aria-label="Toggle category dropdown"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev)
          setFiltering(false)
        }}
        className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-600"
      >
        <ChevronDown className="h-4 w-4" aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {visibleOptions.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                  setFiltering(false)
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left transition hover:bg-brand-50 hover:text-brand-700 ${
                  value === opt.value
                    ? 'bg-brand-50 font-medium text-brand-700'
                    : 'text-slate-700'
                }`}
              >
                <span>{opt.label}</span>
                {opt.label.toLowerCase() !== opt.value.toLowerCase() && (
                  <span className="text-xs text-slate-400">{opt.value}</span>
                )}
              </button>
            </li>
          ))}
          {visibleOptions.length === 0 && (
            <li className="px-3 py-2 text-xs text-slate-500">
              Custom category:{' '}
              <span className="font-medium text-slate-700">{value}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function BookForm({
  book,
  categoryOptions,
  onSubmit,
  onCancel,
  saving,
  error,
}: {
  book: Book | null
  categoryOptions: CategoryOption[]
  onSubmit: (form: FormData) => void
  onCancel: () => void
  saving: boolean
  error: string
}) {
  const toast = useToast()
  const [form, setForm] = useState({
    title: book?.title ?? '',
    author: book?.author ?? '',
    description: book?.description ?? '',
    category: book?.category ?? 'textbook',
    year_level: book?.year_level ?? '',
    course: book?.course ?? '',
    subject: book?.subject ?? '',
    pages: book?.pages?.toString() ?? '',
    order: book?.order?.toString() ?? '0',
    is_active: book?.is_active ?? true,
    url: book?.url ?? '',
  })
  const [cover, setCover] = useState<File | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [fetchingMeta, setFetchingMeta] = useState(false)
  const lastMetaUrl = useRef('')
  const [importSource, setImportSource] = useState<
    'youtube' | 'books' | 'lists' | null
  >(null)
  const [importQuery, setImportQuery] = useState('')
  const [importResults, setImportResults] = useState<
    (YoutubeSearchResult | BookSearchResult)[]
  >([])
  const [importLoading, setImportLoading] = useState(false)
  const [importError, setImportError] = useState('')
  const [importSearched, setImportSearched] = useState(false)

  const isYoutube = form.category.trim().toLowerCase() === 'youtube'
  const fileRequired = !book && !isYoutube && !form.url.trim()
  const embed = useMemo(() => getEmbedInfo(form.url), [form.url])

  useEffect(() => {
    const url = form.url.trim()
    if (!url || !embed || lastMetaUrl.current === url) return
    let cancelled = false
    const timer = setTimeout(async () => {
      lastMetaUrl.current = url
      setFetchingMeta(true)
      try {
        const meta = await fetchEmbedMetadata(url)
        if (cancelled || !meta) return
        setForm((prev) => ({
          ...prev,
          title: prev.title || meta.title || '',
          author: prev.author || meta.author || '',
        }))
        if (meta.thumbnailUrl) {
          void applyThumbnail(meta.thumbnailUrl)
        }
      } finally {
        if (!cancelled) setFetchingMeta(false)
      }
    }, 700)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.url, embed])

  const update = (key: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  async function applyThumbnail(thumbnailUrl: string) {
    if (cover || book?.cover) return
    try {
      const res = await fetch(thumbnailUrl)
      if (!res.ok) return
      const blob = await res.blob()
      setCover(new File([blob], 'cover.jpg', { type: blob.type || 'image/jpeg' }))
    } catch {
      // Thumbnail fetch is best-effort.
    }
  }

  const handleImportSearch = async () => {
    const q = importQuery.trim()
    if (!q || !importSource) return
    setImportLoading(true)
    setImportError('')
    setImportSearched(true)
    try {
      const results =
        importSource === 'youtube'
          ? await fetchYoutubeResults(q)
          : importSource === 'books'
            ? await fetchBooksResults(q)
            : await fetchCuratedListResults(q)
      setImportResults(results)
    } catch (err) {
      setImportResults([])
      setImportError(apiErrorMessage(err))
    } finally {
      setImportLoading(false)
    }
  }

  const resultMeta = (result: YoutubeSearchResult | BookSearchResult): string[] => {
    if (importSource === 'youtube') {
      const yt = result as YoutubeSearchResult
      return [
        yt.duration ? formatDuration(yt.duration) : '',
        yt.published_at ? formatDate(yt.published_at) : '',
        yt.view_count != null ? `${formatViewCount(yt.view_count)} views` : '',
      ].filter(Boolean)
    }
    if (importSource === 'lists') {
      const list = result as BookSearchResult
      return [list.section || '', list.publisher || ''].filter(Boolean)
    }
    const book = result as BookSearchResult
    return [
      book.publisher || '',
      book.published_date ? formatYear(book.published_date) : '',
      book.page_count ? `${book.page_count} pages` : '',
      book.average_rating != null ? `★ ${book.average_rating.toFixed(1)}` : '',
    ].filter(Boolean)
  }

  const applyImportResult = (result: YoutubeSearchResult | BookSearchResult) => {
    const isYoutubeResult = importSource === 'youtube'
    setForm((prev) => ({
      ...prev,
      title: result.title || prev.title,
      author: result.author || prev.author,
      url: result.url || prev.url,
      description:
        ('description' in result ? result.description : '') || prev.description,
      category: isYoutubeResult ? 'youtube' : prev.category,
    }))
    if (result.thumbnail) void applyThumbnail(result.thumbnail)
    toast.success(
      isYoutubeResult
        ? 'Video details imported — category set to Youtube Resource.'
        : 'Book details imported — review and save.',
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    const fd = new FormData()
    Object.entries(form).forEach(([key, value]) => {
      if (key === 'pages' && value === '') return
      fd.append(key, String(value))
    })
    if (cover) fd.append('cover', cover)
    if (file) fd.append('file', file)
    onSubmit(fd)
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <p className="mb-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          Could not save. {error}
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500">Quick import:</span>
        {(['youtube', 'books', 'lists'] as const).map((source) => (
          <button
            key={source}
            type="button"
            onClick={() => {
              setImportSource(importSource === source ? null : source)
              setImportResults([])
              setImportSearched(false)
              setImportError('')
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              importSource === source
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {source === 'youtube'
              ? 'YouTube'
              : source === 'books'
                ? 'Google Books'
                : 'Free lists'}
          </button>
        ))}
      </div>
      {importSource && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex gap-2">
            <input
              type="search"
              value={importQuery}
              onChange={(e) => setImportQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleImportSearch()
                }
              }}
              placeholder={
                importSource === 'youtube'
                  ? 'Search YouTube videos…'
                  : importSource === 'books'
                    ? 'Search books…'
                    : 'Search free book/course lists…'
              }
              className={`${inputClass} flex-1`}
            />
            <button
              type="button"
              onClick={() => void handleImportSearch()}
              disabled={importLoading || !importQuery.trim()}
              className={`${buttonPrimaryClass} disabled:cursor-not-allowed`}
            >
              {importLoading ? 'Searching…' : 'Search'}
            </button>
          </div>
          {importError && <p className="mt-2 text-xs text-brand-700">{importError}</p>}
          {importSearched && !importLoading && importResults.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">
              No results found. Try a different query.
            </p>
          )}
          {importResults.length > 0 && (
            <ul className="mt-3 max-h-64 divide-y divide-slate-200 overflow-y-auto rounded-md bg-white">
              {importResults.map((result) => (
                <li key={result.id} className="flex items-center gap-3 px-3 py-2">
                  {result.thumbnail ? (
                    <img
                      src={result.thumbnail}
                      alt=""
                      loading="lazy"
                      className="h-12 w-16 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <div className="h-12 w-16 shrink-0 rounded bg-slate-200" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {result.title}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {result.author || 'Unknown author'}
                    </p>
                    {resultMeta(result).length > 0 && (
                      <p className="truncate text-xs text-slate-400">
                        {resultMeta(result).join(' · ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => applyImportResult(result)}
                    className="shrink-0 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                  >
                    Use
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <input
          required
          placeholder="Title"
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
          className={inputClass}
        />
        <input
          placeholder="Author"
          value={form.author}
          onChange={(e) => update('author', e.target.value)}
          className={inputClass}
        />
        <CategoryComboBox
          value={form.category}
          options={categoryOptions}
          onChange={(nextCategory) => update('category', nextCategory)}
        />
        <select
          value={form.year_level}
          onChange={(e) => update('year_level', e.target.value)}
          className={inputClass}
        >
          <option value="">Year Level</option>
          {yearLevels.map((y) => (
            <option key={y} value={y}>
              {y} Year
            </option>
          ))}
        </select>
        <select
          value={form.course}
          onChange={(e) => update('course', e.target.value)}
          className={inputClass}
        >
          <option value="">Program</option>
          {courses.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          placeholder="Subject (optional)"
          value={form.subject}
          onChange={(e) => update('subject', e.target.value)}
          className={inputClass}
        />
        <input
          type="number"
          placeholder="Pages"
          value={form.pages}
          onChange={(e) => update('pages', e.target.value)}
          className={inputClass}
        />
        <input
          type="number"
          placeholder="Order"
          value={form.order}
          onChange={(e) => update('order', e.target.value)}
          className={inputClass}
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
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
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className={`${inputClass} w-full`}
          />
        </div>
        <div className="sm:col-span-3">
          <input
            type="url"
            placeholder={
              isYoutube
                ? 'YouTube / external URL (required)'
                : 'External URL — embeds: YouTube, Vimeo, TikTok, Facebook, Dailymotion, Google Drive/Docs'
            }
            required={isYoutube}
            value={form.url}
            onChange={(e) => update('url', e.target.value)}
            className={`${inputClass} w-full`}
          />
          {fetchingMeta ? (
            <p className="mt-1.5 flex items-center gap-2 text-xs text-brand-600">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-brand-500" />
              Fetching details from {embed?.providerLabel ?? 'the link'}…
            </p>
          ) : embed ? (
            <p className="mt-1.5 flex items-center gap-2 text-xs text-emerald-700">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Embeddable video detected: {embed.providerLabel} — a player preview will
              show on the material card and detail page.
            </p>
          ) : (
            form.url.trim() !== '' && (
              <p className="mt-1.5 text-xs text-slate-400">
                This link will open externally (no embedded player detected).
              </p>
            )
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Cover image
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              setCover(file ? await toUploadableImage(file) : null)
            }}
            className={`${inputClass} w-full`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-slate-700">
            PDF file{' '}
            {isYoutube
              ? '(optional for Youtube resources)'
              : book
                ? '(leave empty to keep current)'
                : ''}
          </label>
          <input
            type="file"
            accept="application/pdf"
            required={fileRequired}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className={`${inputClass} w-full`}
          />
        </div>
      </div>
      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className={`${buttonPrimaryClass} disabled:cursor-not-allowed`}
        >
          {saving ? (
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Saving…
            </span>
          ) : book ? (
            'Save changes'
          ) : (
            'Add material'
          )}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className={`${buttonSecondaryClass} disabled:opacity-60`}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
