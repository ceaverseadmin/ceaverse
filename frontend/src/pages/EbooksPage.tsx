import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import BookCard from '../components/BookCard'
import { EmptyState, ErrorState, PageHeader } from '../components/Feedback'
import { EbooksPageSkeleton } from '../components/PublicSkeletons'
import { mergeCategoryOptions } from '../lib/format'
import { fetchBookCategories, fetchBookSubjects, fetchBooks } from '../lib/services'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { inputClass, selectClass } from '../lib/ui'

const yearLevels = [
  { value: '', label: 'All Years' },
  { value: '1st', label: '1st' },
  { value: '2nd', label: '2nd' },
  { value: '3rd', label: '3rd' },
  { value: '4th', label: '4th' },
  { value: '5th', label: '5th' },
]

const courses = [
  { value: '', label: 'All Programs' },
  { value: 'BSCpE', label: 'BSCpE' },
  { value: 'BSCE', label: 'BSCE' },
  { value: 'BSARCHI', label: 'BSARCHI' },
  { value: 'BSECE', label: 'BSECE' },
]

const fieldLabelClass =
  'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'

export default function EbooksPage() {
  useDocumentTitle('Library')
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') ?? ''
  const yearLevel = searchParams.get('year_level') ?? ''
  const course = searchParams.get('course') ?? ''
  const subject = searchParams.get('subject') ?? ''
  const search = searchParams.get('search') ?? ''

  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => setSearchInput(search), [search])

  // Debounce the search box into the URL param.
  useEffect(() => {
    if (searchInput === search) return
    const handle = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (searchInput) next.set('search', searchInput)
        else next.delete('search')
        return next
      })
    }, 300)
    return () => clearTimeout(handle)
  }, [searchInput, search, setSearchParams])

  // Ctrl/Cmd+K focuses the search field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.getElementById('library-search')?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const { data: dynamicCategories } = useQuery({
    queryKey: ['book-categories'],
    queryFn: fetchBookCategories,
    staleTime: 10 * 60_000,
  })

  const { data: dynamicSubjects } = useQuery({
    queryKey: ['book-subjects'],
    queryFn: fetchBookSubjects,
    staleTime: 10 * 60_000,
  })

  const categories = [
    { value: '', label: 'All' },
    ...mergeCategoryOptions(dynamicCategories),
  ]

  const subjects = [
    { value: '', label: 'All Subjects' },
    ...(dynamicSubjects ?? []).map((s) => ({ value: s, label: s })),
  ]

  const { data, isLoading, isError, isRefetching, refetch } = useQuery({
    queryKey: ['library', category, yearLevel, course, subject, search],
    queryFn: () =>
      fetchBooks({
        category: category || undefined,
        year_level: yearLevel || undefined,
        course: course || undefined,
        subject: subject || undefined,
        search: search || undefined,
      }),
    staleTime: 10 * 60_000,
  })

  const setParam = (key: string, value: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })

  const hasFilters = Boolean(category || yearLevel || course || subject || search)

  const clearFilters = () => {
    setSearchInput('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Digital Library"
        title="Library"
        subtitle="Free reference materials, modules, and syllabi for EA students."
      />

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr] [&>*]:min-w-0">
          <div>
            <label htmlFor="library-search" className={fieldLabelClass}>
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                id="library-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search materials…"
                aria-label="Search materials"
                className={`${inputClass} py-2.5 pl-10`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="library-category" className={fieldLabelClass}>
              Category
            </label>
            <select
              id="library-category"
              value={category}
              onChange={(e) => setParam('category', e.target.value)}
              aria-label="Filter by category"
              className={`${selectClass} py-2.5`}
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="library-year-level" className={fieldLabelClass}>
              Year level
            </label>
            <select
              id="library-year-level"
              value={yearLevel}
              onChange={(e) => setParam('year_level', e.target.value)}
              aria-label="Filter by year level"
              className={`${selectClass} py-2.5`}
            >
              {yearLevels.map((y) => (
                <option key={y.value} value={y.value}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="library-course" className={fieldLabelClass}>
              Program
            </label>
            <select
              id="library-course"
              value={course}
              onChange={(e) => setParam('course', e.target.value)}
              aria-label="Filter by program"
              className={`${selectClass} py-2.5`}
            >
              {courses.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="library-subject" className={fieldLabelClass}>
              Subject
            </label>
            <select
              id="library-subject"
              value={subject}
              onChange={(e) => setParam('subject', e.target.value)}
              aria-label="Filter by subject"
              className={`${selectClass} py-2.5`}
            >
              {subjects.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500" aria-live="polite">
            {data ? `${data.count} material${data.count === 1 ? '' : 's'}` : ' '}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {isLoading && <EbooksPageSkeleton />}
      {isError && (
        <div className="mt-8">
          <ErrorState
            message="Could not load the library catalog."
            action={
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isRefetching}
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
              >
                {isRefetching ? 'Retrying…' : 'Try again'}
              </button>
            }
          />
        </div>
      )}
      {data && data.results.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="No materials match your filters"
            description="Try a different search term or clear the filters to see everything."
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        </div>
      )}
      {data && data.results.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.results.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  )
}
