export function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function titleCase(value: string): string {
  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    id_card: 'ID Card',
    gadget: 'Gadget',
    clothing: 'Clothing',
    restroom: 'Restroom',
    classroom: 'Classroom',
    laboratory: 'Laboratory',
    service: 'Service',
    entrance: 'Entrance',
    other: 'Other',
    subject: 'Subject',
    archive: 'Archive',
    research: 'Research',
    youtube: 'Youtube Resource',
    textbook: 'Textbook',
    module: 'Module',
    reference: 'Reference',
    syllabus: 'Syllabus',
    ccf: 'CCF (Cea Confession File)',
    suggestion: 'Suggestion',
    compliment: 'Compliment',
    concern: 'Concern',
    shoutout: 'Shoutout',
  }
  return labels[category] ?? titleCase(category)
}

export function formatDuration(iso8601: string): string {
  const match = iso8601.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return ''
  const hours = Number(match[1] ?? 0)
  const minutes = Number(match[2] ?? 0)
  const seconds = Number(match[3] ?? 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`
}

export function formatViewCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`
  return String(count)
}

export function formatYear(date: string): string {
  const year = Number(date.slice(0, 4))
  return Number.isFinite(year) && year > 0 ? String(year) : ''
}

export interface CategoryOption {
  value: string
  label: string
}

export const EBOOK_CATEGORY_PRESETS: CategoryOption[] = [
  { value: 'subject', label: 'Subjects' },
  { value: 'archive', label: 'Archives' },
  { value: 'research', label: 'Research' },
  { value: 'youtube', label: 'Youtube Resources' },
  { value: 'textbook', label: 'Textbooks' },
  { value: 'module', label: 'Modules' },
  { value: 'reference', label: 'References' },
  { value: 'syllabus', label: 'Syllabi' },
]

export function mergeCategoryOptions(
  dynamicCategories: string[] = [],
): CategoryOption[] {
  const seen = new Set(EBOOK_CATEGORY_PRESETS.map((c) => c.value))
  const extras: CategoryOption[] = []
  for (const raw of dynamicCategories) {
    const value = raw.trim()
    if (!value || seen.has(value)) continue
    seen.add(value)
    extras.push({ value, label: categoryLabel(value) })
  }
  return [...EBOOK_CATEGORY_PRESETS, ...extras]
}
