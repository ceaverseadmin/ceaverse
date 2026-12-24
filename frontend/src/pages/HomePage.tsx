import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Download,
  Eye,
  FileDown,
  Info,
  LibraryBig,
  Map,
  MessageSquareText,
  PackageSearch,
  Send,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { LogoMarquee } from '../components/LogoMarquee'
import { OrgFeedbackModal } from '../components/OrgFeedbackModal'
import { ErrorState } from '../components/Feedback'
import { HomePageSkeleton } from '../components/PublicSkeletons'
import { iconTileClass } from '../lib/ui'
import { fetchLandingContent } from '../lib/services'
import { api, unwrap } from '../lib/api'

interface PublicStats {
  books: number
  rooms: number
  buildings: number
  items_returned: number
  open_reports: number
  voice_messages: number
}

interface HeroPortalItem {
  title: string
  subtitle: string
  to: string
  icon: LucideIcon
}

const HERO_PORTALS: HeroPortalItem[] = [
  {
    title: 'Engineering & Architecture Library',
    subtitle: 'Ebook Collection',
    to: '/library',
    icon: LibraryBig,
  },
  {
    title: 'Lost and Found Corner',
    subtitle: 'FindBack System',
    to: '/lost-found',
    icon: PackageSearch,
  },
  {
    title: 'Student Voice Portal',
    subtitle: 'Organization Review System',
    to: '/voice',
    icon: MessageSquareText,
  },
  {
    title: 'Wayfinding Maps',
    subtitle: 'CEA Floor Plans',
    to: '/navigate',
    icon: Map,
  },
]

function SectionHeading({
  eyebrow,
  title,
  align = 'left',
}: {
  eyebrow: string
  title: string
  align?: 'left' | 'center'
}) {
  return (
    <div className={align === 'center' ? 'text-center' : ''}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
        {title}
      </h2>
    </div>
  )
}

function FeatureColumn({
  icon: IconComponent,
  eyebrow,
  title,
  content,
}: {
  icon: LucideIcon
  eyebrow: string
  title: string
  content: string
}) {
  return (
    <div className="group h-full rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
      <span className={`${iconTileClass} h-11 w-11`}>
        <IconComponent className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
        {eyebrow}
      </p>
      <h2 className="mt-1 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mt-3 leading-relaxed text-slate-600">{content}</p>
    </div>
  )
}

export default function HomePage() {
  useDocumentTitle('Home')
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['landing'],
    queryFn: fetchLandingContent,
    staleTime: 15 * 60_000,
  })

  const { data: statsData } = useQuery<PublicStats>({
    queryKey: ['public-stats'],
    queryFn: async () => {
      const { data } = await api.get('/dashboard/public-stats/')
      return unwrap(data)
    },
    staleTime: 5 * 60_000,
  })

  if (isLoading) return <HomePageSkeleton />
  if (isError || !data)
    return <ErrorState message="Could not load the portal content." />

  const { hero, about, mission, vision, downloadable_links } = data

  const ctaLabel = hero.cta_label || 'Browse the library'
  const ctaHref =
    !hero.cta_url || hero.cta_url === '/ebooks' ? '/library' : hero.cta_url
  const ctaIsInternal = ctaHref.startsWith('/')

  const stats: PublicStats = statsData || {
    books: 0,
    rooms: 0,
    buildings: 0,
    items_returned: 0,
    open_reports: 0,
    voice_messages: 0,
  }

  const heroStats = [
    { value: stats.books, suffix: '+', label: 'Study Materials' },
    { value: stats.rooms, suffix: '+', label: 'Laboratory Rooms' },
    { value: stats.buildings, suffix: '', label: 'Buildings Mapped' },
    { value: stats.items_returned, suffix: '+', label: 'Items Returned' },
    { value: stats.open_reports, suffix: '', label: 'Open Reports' },
    { value: stats.voice_messages, suffix: '+', label: 'Messages Shared' },
  ].filter((stat) => stat.value > 0)

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <img
          src="/backgrounds/cea-bg.jpeg"
          alt=""
          aria-hidden
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-br from-brand-950/85 via-brand-900/60 to-brand-700/40"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08),transparent_55%)]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:py-28">
          <div className="text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-600/40 bg-brand-900/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-brand-200 fade-up animate-delay-100">
              <span className="relative flex h-2 w-2" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-400" />
              </span>
              College of Engineering and Architecture
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-white break-words sm:text-5xl lg:text-7xl fade-up animate-delay-200">
              {hero.title || 'Welcome to CEAVERSE Web Portal'}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-100/90 md:text-lg fade-up animate-delay-300">
              {hero.subtitle ||
                'Access study materials, report lost items, find rooms, and share your voice with the student council.'}
            </p>
            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center fade-up animate-delay-400">
              {ctaIsInternal ? (
                <Link
                  to={ctaHref}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-white to-brand-50 px-7 py-3.5 font-semibold text-brand-900 shadow-lg shadow-black/20 transition hover:brightness-105"
                >
                  {ctaLabel}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
              ) : (
                <a
                  href={ctaHref}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-white to-brand-50 px-7 py-3.5 font-semibold text-brand-900 shadow-lg shadow-black/20 transition hover:brightness-105"
                >
                  {ctaLabel}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </a>
              )}
              <Link
                to="/lost-found"
                className="inline-flex items-center justify-center rounded-xl border border-white/25 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                Report an item
              </Link>
            </div>

            {/* Stats */}
            {heroStats.length > 0 && (
              <div className="mt-10 flex max-w-xl flex-wrap gap-3 fade-up animate-delay-500">
                {heroStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm"
                  >
                    <p className="text-xl font-bold text-white">
                      {stat.value}
                      {stat.suffix}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-brand-100/80">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 fade-up animate-delay-300">
            {HERO_PORTALS.map((portal) => {
              const PortalIcon = portal.icon
              return (
                <Link
                  key={portal.to}
                  to={portal.to}
                  className="group flex items-center gap-4 rounded-2xl border border-white/15 bg-brand-950/60 p-4 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/30 hover:bg-brand-900/75 hover:shadow-lg hover:shadow-black/20"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15 transition group-hover:bg-gradient-to-br group-hover:from-brand-400 group-hover:to-brand-600 group-hover:text-white">
                    <PortalIcon className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug text-white">
                      {portal.title}
                    </p>
                    <p className="mt-0.5 text-sm text-brand-200/85">
                      {portal.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-white/40 transition-all group-hover:translate-x-1 group-hover:text-white"
                    aria-hidden
                  />
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Sub-organizations and partners */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <SectionHeading
          eyebrow="Community"
          title="Sub-organizations and Partners"
          align="center"
        />
        <LogoMarquee />
      </section>

      {/* About / Mission / Vision */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-3 md:py-20">
          <FeatureColumn
            icon={Info}
            eyebrow="Who we are"
            title={about.title || 'About'}
            content={about.content}
          />
          <FeatureColumn
            icon={Target}
            eyebrow="Our mission"
            title="Our Mission"
            content={mission.content}
          />
          <FeatureColumn
            icon={Eye}
            eyebrow="Our vision"
            title="Our Vision"
            content={vision.content}
          />
        </div>
      </section>

      {/* Downloadable links */}
      {downloadable_links.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 md:py-20">
          <SectionHeading eyebrow="Resources" title="Downloads" />
          <div className="mt-8 space-y-3">
            {downloadable_links.map((link) => (
              <a
                key={link.id}
                href={link.file ?? link.external_url}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition-colors duration-200 hover:border-brand-200 hover:shadow-card-hover sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
                    <FileDown className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium break-words text-slate-900">
                      {link.label}
                    </p>
                    {link.description && (
                      <p className="mt-0.5 text-sm break-words text-slate-500">
                        {link.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand-600 transition group-hover:gap-2">
                  Download <Download className="h-4 w-4" aria-hidden />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="relative overflow-hidden rounded-3xl px-8 py-12 text-white shadow-card-hover md:flex md:items-center md:justify-between">
            <img
              src="/backgrounds/labldg.png"
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-br from-brand-900/95 via-brand-800/90 to-brand-700/85"
            />
            <div className="relative flex items-start gap-4">
              <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent-300 ring-1 ring-white/15 sm:inline-flex">
                <Send className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                  Give feedback to our sub-organizations and partners
                </h2>
                <p className="mt-2 max-w-xl text-brand-100">
                  Share your thoughts, suggestions, or concerns — sent anonymously.
                </p>
              </div>
            </div>
            <div className="relative mt-6 flex flex-wrap gap-3 md:mt-0">
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="rounded-xl bg-white px-6 py-3 font-semibold text-brand-900 transition hover:bg-brand-50"
              >
                Send feedback
              </button>
            </div>
          </div>
        </div>
      </section>

      {feedbackOpen && <OrgFeedbackModal onClose={() => setFeedbackOpen(false)} />}
    </div>
  )
}
