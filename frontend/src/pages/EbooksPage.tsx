import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import BookCard from '../components/BookCard'
import { EmptyState, ErrorState, PageHeader } from '../components/Feedback'
import { EbooksPageSkeleton } from '../components/PublicSkeletons'
import { mergeCategoryOptions } from '../lib/format'
import { fetchBookCategories, fetchBooks } from '../lib/services'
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
  { value: '', label: 'All Courses' },
  { value: 'BSCpE', label: 'BSCpE' },
  { value: 'BSCE', label: 'BSCE' },
  { value: 'BSARCHI', label: 'BSARCHI' },
  { value: 'BSECE', label: 'BSECE' },
]

export default function EbooksPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') ?? ''
  const yearLevel = searchParams.get('year_level') ?? ''
  const course = searchParams.get('course') ?? ''
  const search = searchParams.get('search') ?? ''

  const { data: dynamicCategories } = useQuery({
    queryKey: ['book-categories'],
    queryFn: fetchBookCategories,
    staleTime: 10 * 60_000,
  })

  const categories = [
    { value: '', label: 'All' },
    ...mergeCategoryOptions(dynamicCategories),
  ]

  const { data, isLoading, isError } = useQuery({
    queryKey: ['library', category, yearLevel, course, search],
    queryFn: () =>
      fetchBooks({
        category: category || undefined,
        year_level: yearLevel || undefined,
        course: course || undefined,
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Digital Library"
        title="Library"
        subtitle="Free reference materials, modules, and syllabi for EA students."
      />

      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-card sm:grid-cols-2 sm:p-4 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            id="library-search"
            type="search"
            value={search}
            onChange={(e) => setParam('search', e.target.value)}
            placeholder="Search materials…"
            aria-label="Search materials"
            className={`${inputClass} py-2.5 pl-10`}
          />
        </div>
        <select
          id="library-category"
          value={category}
          onChange={(e) => setParam('category', e.target.value)}
          aria-label="Filter by book type"
          className={`${selectClass} py-2.5`}
        >
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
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
        <select
          id="library-course"
          value={course}
          onChange={(e) => setParam('course', e.target.value)}
          aria-label="Filter by course"
          className={`${selectClass} py-2.5`}
        >
          {courses.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <EbooksPageSkeleton />}
      {isError && <ErrorState message="Could not load the library catalog." />}
      {data && data.results.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="No materials found"
            description="Try adjusting your filters or search term."
          />
        </div>
      )}
      {data && data.results.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.results.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  )
}
