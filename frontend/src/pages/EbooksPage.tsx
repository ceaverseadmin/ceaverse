import { type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  Book,
  ChevronDown,
  GraduationCap,
  Layers,
  Search,
  type LucideIcon,
} from 'lucide-react'
import BookCard from '../components/BookCard'
import { EmptyState, ErrorState, PageHeader } from '../components/Feedback'
import { EbooksPageSkeleton } from '../components/PublicSkeletons'
import { mergeCategoryOptions } from '../lib/format'
import { fetchBookCategories, fetchBooks } from '../lib/services'

function FilterFolder({
  id,
  label,
  icon: Icon,
  active,
  hasChevron = true,
  children,
}: {
  id: string
  label: string
  icon: LucideIcon
  active: boolean
  hasChevron?: boolean
  children: ReactNode
}) {
  return (
    <div className="group">
      <label
        htmlFor={id}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-t-lg border border-b-0 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition ${
          active
            ? 'border-brand-600 bg-brand-600 text-white'
            : 'border-slate-200 bg-brand-50/80 text-brand-700 group-hover:border-brand-200'
        }`}
      >
        {label}
      </label>
      <div
        className={`relative flex items-center gap-2.5 rounded-xl rounded-tl-none border bg-white px-3 py-2 shadow-card transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 ${
          active ? 'border-brand-300' : 'border-slate-200 group-hover:border-brand-200'
        }`}
      >
        <span
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 transition ${
            active
              ? 'bg-brand-600 text-white ring-brand-600'
              : 'bg-brand-50 text-brand-700 ring-brand-100'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="relative min-w-0 flex-1">
          {children}
          {hasChevron && (
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-0.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
          )}
        </div>
      </div>
    </div>
  )
}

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
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageHeader
        eyebrow="Digital Library"
        title="Library"
        subtitle="Free reference materials, modules, and syllabi for EA students."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FilterFolder
          id="library-category"
          label="Book"
          icon={Book}
          active={Boolean(category)}
        >
          <select
            id="library-category"
            value={category}
            onChange={(e) => setParam('category', e.target.value)}
            className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium text-slate-800 outline-none"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FilterFolder>

        <FilterFolder
          id="library-year-level"
          label="Yr. Level"
          icon={Layers}
          active={Boolean(yearLevel)}
        >
          <select
            id="library-year-level"
            value={yearLevel}
            onChange={(e) => setParam('year_level', e.target.value)}
            className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium text-slate-800 outline-none"
          >
            {yearLevels.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
        </FilterFolder>

        <FilterFolder
          id="library-course"
          label="Courses"
          icon={GraduationCap}
          active={Boolean(course)}
        >
          <select
            id="library-course"
            value={course}
            onChange={(e) => setParam('course', e.target.value)}
            className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium text-slate-800 outline-none"
          >
            {courses.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FilterFolder>

        <FilterFolder
          id="library-search"
          label="Search"
          icon={Search}
          active={Boolean(search)}
          hasChevron={false}
        >
          <input
            id="library-search"
            type="search"
            value={search}
            onChange={(e) => setParam('search', e.target.value)}
            placeholder="Search materials…"
            className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:font-normal placeholder:text-slate-400 outline-none"
          />
        </FilterFolder>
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
